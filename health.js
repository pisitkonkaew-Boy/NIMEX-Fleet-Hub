/* NIMEX Fleet Hub — สุขภาพข้อมูล (เฉพาะผู้ดูแล)
   ตรวจว่าแต่ละระบบมีข้อมูลถึงวันไหน อัปโหลดล่าสุดเมื่อไร และข้อมูลค้างหรือไม่
   วิธีตรวจ: เปิดหน้าระบบย่อยไว้เบื้องหลัง (iframe โดเมนเดียวกัน แบบเดียวกับศูนย์รายงาน) แล้วอ่านวันที่ล่าสุดจากข้อมูลของหน้านั้น
   ไม่แก้ข้อมูลและไม่คำนวณ KPI ใหม่ · ผลล่าสุดจำไว้ในเบราว์เซอร์ (localStorage nimex-hub-health)
   เกณฑ์ (ปรับได้ที่ window.HUB_FRESH ใน config.js):
     รายวัน   = ข้อมูลล่าสุดห่างจากวันนี้ ≤ ok วัน → ปกติ · ≤ warn วัน → เฝ้าดู · มากกว่านั้น → ค้าง
     รายเดือน = มีข้อมูลถึงสิ้นเดือนก่อน → ปกติ · ยังไม่ถึง แต่ยังไม่เกินวันที่ grace ของเดือน → รออัปโหลด · เกิน → ค้าง */
(function () {
  'use strict';
  var APP = window.HUB_APP, AD = window.HUB_ADAPTERS || {}, DT = window.HUB_DATE;
  if (!APP || !DT) return;
  var esc = APP.esc, ic = APP.ic;
  var LS = 'nimex-hub-health-v2';   /* v2: Check-in Daily / Planning Catalog ตรวจได้แล้ว (ล้างผลเก่าที่เป็น "ตรวจไม่ได้") */
  var RULE = Object.assign({ D: { ok: 2, warn: 4 }, M: { grace: 10 }, auto: 12 }, window.HUB_FRESH || {});
  var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var ST_TXT = { ok: 'ปกติ', warn: 'เฝ้าดู', wait: 'รออัปโหลด', stale: 'ค้าง', na: 'ตรวจไม่ได้', load: 'กำลังตรวจ…' };

  /* ระบบที่ศูนย์รายงานยังไม่มีตัวเชื่อม: อ่านแค่วันที่ล่าสุด */
  function bkk(s) { var p = String(s || '').split('/'); if (p.length !== 3) return null; var y = +p[2]; if (y > 2400) y -= 543; return y + '-' + ('0' + +p[1]).slice(-2) + '-' + ('0' + +p[0]).slice(-2); }
  var EXTRA = {
    vehicle: {
      repo: 'NIMEX-Fleet-vehicle-dashboard',
      ready: function (w) { return Array.isArray(w.FV_ROWS); },
      latest: function (w) { var mx = ''; w.FV_ROWS.forEach(function (r) { if (r.departDate && r.departDate > mx) mx = r.departDate; }); return mx || null; }
    },
    card: {
      repo: 'NIMEX-Fleet-Card-Dashboard',
      ready: function (w) { try { return w.eval('typeof STORE!=="undefined"&&!!STORE.__sheet__'); } catch (e) { return false; } },
      latest: function (w) { var ds = w.eval('STORE.__sheet__.dates') || [], mx = null; ds.forEach(function (d) { var x = bkk(d); if (x && (!mx || x > mx)) mx = x; }); return mx; },
      updated: function (w) { try { return w.eval('SHEET_INFO&&SHEET_INFO.updated') || null; } catch (e) { return null; } }
    },
    /* Check-in Daily: ข้อมูลอยู่ใน Google Sheet ของระบบ (CID_API) หน้าเว็บโหลดมาไว้ที่ S.results (dateISO) */
    'checkin-daily': {
      repo: 'NIMEX-Check-In-Daily-Dashboard',
      ready: function (w) { try { return !!(w.CID && w.CID.sheetInfo && w.CID.sheetInfo().count > 0); } catch (e) { return false; } },
      latest: function (w) { var rs = w.eval('S.results') || [], mx = ''; rs.forEach(function (r) { if (r.dateISO && r.dateISO > mx) mx = r.dateISO; }); return mx || null; },
      updated: function (w) { try { return w.CID.sheetInfo().updated || null; } catch (e) { return null; } }
    },
    /* Planning Catalog: รถและรูปมาจากระบบตรวจรถรายเดือน (FPC_API) · เดือนที่ตรวจ (ins.m) ส่งให้เฉพาะผู้ดูแล จึงเปิดหน้าด้วย #admin (ใช้รหัสที่ใส่ไว้ใน Hub) */
    planning: {
      repo: 'NIMEX-Fleet_Planning_Catalog', hash: '#admin',
      ready: function (w) { try { return w.document.body.classList.contains('fpc-view') || w.eval('vehicles.length') > 0; } catch (e) { return false; } },
      latest: function (w) {
        var ms = {}, mx = '';
        (w.eval('vehicles') || []).forEach(function (v) { var m = v._c && v._c.ins && v._c.ins.m; if (/^\d{4}-\d{2}$/.test(m || '')) { ms[m] = (ms[m] || 0) + 1; if (m > mx) mx = m; } });
        if (!mx) return null;
        var p = mx.split('-'), end = monthEnd(+p[0], +p[1] - 1), t = today();
        this._note = 'ตรวจรถเดือน ' + TH_M[+p[1] - 1] + ' แล้ว ' + ms[mx] + ' คัน';
        return end > t ? t : end;   /* เดือนที่ยังตรวจไม่จบ นับถึงวันนี้ */
      },
      note: function () { return this._note || ''; },
      noData: function (w) { try { return w.document.body.classList.contains('fpc-view') ? 'ต้องเข้าสู่ระบบผู้ดูแลใน Hub จึงเห็นเดือนที่ตรวจรถ' : ''; } catch (e) { return ''; } }
    }
  };

  function systems() { return (window.HUB_SYSTEMS || []).slice(); }
  function cadence(s) { var o = (window.HUB_FRESH || {})[s.id]; return (o && o.cad) || (s.group === 'monthly' ? 'M' : 'D'); }
  function today() { return DT.iso(new Date()); }
  function dTh(s) { if (!s) return '—'; var d = DT.pd(s); return d.getDate() + ' ' + TH_M[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(2); }
  function monthEnd(y, m) { return DT.iso(new Date(y, m + 1, 0)); }

  function judge(s, latest) {
    if (!latest) return { st: 'na', why: 'อ่านวันที่ของข้อมูลไม่ได้' };
    var t = today(), lag = DT.diffD(latest, t), cad = cadence(s);
    if (cad === 'D') {
      var r = Object.assign({}, RULE.D, ((window.HUB_FRESH || {})[s.id]) || {});
      var st = lag <= r.ok ? 'ok' : lag <= r.warn ? 'warn' : 'stale';
      return { st: st, lag: lag, why: lag <= 0 ? 'มีข้อมูลถึงวันนี้' : lag === 1 ? 'มีข้อมูลถึงเมื่อวาน' : 'ข้อมูลช้า ' + lag + ' วัน' };
    }
    var g = (((window.HUB_FRESH || {})[s.id]) || {}).grace || RULE.M.grace, n = new Date(), pe = monthEnd(n.getFullYear(), n.getMonth() - 1), ppe = monthEnd(n.getFullYear(), n.getMonth() - 2);
    var pm = DT.pd(pe);
    if (latest >= pe) return { st: 'ok', lag: lag, why: 'มีข้อมูลเดือน ' + TH_M[pm.getMonth()] + ' ครบแล้ว' };
    if (n.getDate() <= g && latest >= ppe) return { st: 'wait', lag: lag, why: 'รอข้อมูลเดือน ' + TH_M[pm.getMonth()] + ' (ภายในวันที่ ' + g + ')' };
    return { st: 'stale', lag: lag, why: 'ยังไม่มีข้อมูลเดือน ' + TH_M[pm.getMonth()] };
  }

  /* ---------- อ่านจากหน้าระบบย่อย ---------- */
  var OWN = {};
  function ownFrame(sys, ad) {
    if (OWN[sys]) return OWN[sys];
    var host = document.getElementById('hhFrames');
    if (!host) { host = document.createElement('div'); host.id = 'hhFrames'; host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;left:-4000px;top:0;width:1400px;height:900px;overflow:hidden;visibility:hidden'; document.body.appendChild(host); }
    var f = document.createElement('iframe'); f.title = ad.repo; f.style.cssText = 'width:1400px;height:900px;border:0'; f.src = '/' + ad.repo + '/' + (ad.hash || '');
    host.appendChild(f);
    OWN[sys] = new Promise(function (res) {
      var t0 = Date.now();
      (function poll() {
        var w = f.contentWindow, ok = false;
        try { ok = w && ad.ready(w); } catch (e) {}
        if (ok) return res({ w: w, f: f });
        if (Date.now() - t0 > 90000) return res(null);
        setTimeout(poll, 400);
      })();
    });
    return OWN[sys];
  }
  function stampOf(w, ad) {
    var u = null;
    try { if (ad && ad.updated) u = ad.updated(w); } catch (e) {}
    if (u) { var d = new Date(u); if (!isNaN(d)) return d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }); }
    try { var el = w.document.getElementById('nx-status'), t = el && el.textContent.trim(); if (t && /อัปเดต/.test(t)) return t.replace(/^.*?อัปเดตล่าสุด\s*/, ''); } catch (e) {}
    return '';
  }
  function checkOne(s) {
    var ad = AD[s.id], ex = EXTRA[s.id];
    if (ad && window.HUB_FRAMES) {
      return window.HUB_FRAMES.load(s.id).then(function (w) {
        if (!w) return { err: 'โหลดหน้าระบบไม่สำเร็จ (เกิน 90 วินาที)' };
        var lt = null; try { lt = ad.latest(w); } catch (e) {}
        return { latest: lt, up: stampOf(w, ad) };
      });
    }
    var a = ex || null; if (!a) return Promise.resolve({ err: 'ยังไม่มีตัวอ่านวันที่สำหรับระบบนี้' });
    return ownFrame(s.id, a).then(function (x) {
      if (!x) return { err: 'โหลดหน้าระบบไม่สำเร็จ (เกิน 90 วินาที)' };
      var lt = null, note = '', err = null; try { lt = a.latest(x.w); } catch (e) {}
      try { if (a.note) note = a.note(x.w) || ''; if (!lt && a.noData) err = a.noData(x.w) || null; } catch (e) {}
      var up = stampOf(x.w, a);
      try { x.f.remove(); } catch (e) {} delete OWN[s.id];   /* ระบบที่ศูนย์รายงานไม่ใช้ ปิดหน้าทิ้งเพื่อคืนหน่วยความจำ */
      return err ? { err: err, up: up } : { latest: lt, up: up, note: note };
    });
  }

  /* ---------- ผลล่าสุด ---------- */
  var RES = null, RUNNING = false;
  function loadRes() { try { RES = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { RES = null; } }
  function saveRes() { try { localStorage.setItem(LS, JSON.stringify(RES)); } catch (e) {} }
  function rowFor(s) {
    var r = RES && RES.r && RES.r[s.id];
    if (!r) return { st: RUNNING ? 'load' : 'none' };
    if (r.st === 'load') return r;
    var j = r.err ? { st: 'na', why: r.err } : judge(s, r.latest);   /* ตัดสินใหม่ตามวันนี้ทุกครั้ง */
    return Object.assign({}, r, j);
  }
  function counts() {
    var c = { ok: 0, warn: 0, wait: 0, stale: 0, na: 0 };
    systems().forEach(function (s) { var x = rowFor(s); if (c[x.st] != null) c[x.st]++; });
    return c;
  }

  function run() {
    if (RUNNING) return;
    RUNNING = true; RES = { at: Date.now(), r: {} };
    /* โหลดหน้าระบบใหม่ทุกครั้งที่ตรวจ: หน้าที่ศูนย์รายงานเปิดค้างไว้นานอาจยังเป็นข้อมูลเก่า (ยกเว้นตอนศูนย์รายงานเปิดอยู่) */
    var rep = document.getElementById('rep');
    if (window.HUB_FRAMES && window.HUB_FRAMES.drop && !(rep && !rep.hidden)) Object.keys(AD).forEach(function (id) { window.HUB_FRAMES.drop(id); });
    var list = systems(), q = list.slice();
    list.forEach(function (s) { RES.r[s.id] = { st: 'load' }; });
    paint();
    function next() {
      var s = q.shift(); if (!s) return Promise.resolve();
      return checkOne(s).then(function (x) { RES.r[s.id] = { latest: x.latest || null, up: x.up || '', err: x.err || null, note: x.note || '' }; paint(); }, function () { RES.r[s.id] = { err: 'ตรวจไม่สำเร็จ' }; paint(); }).then(next);
    }
    /* เปิดพร้อมกันครั้งละ 3 หน้า ไม่ให้เครื่องหนักเกินไป */
    Promise.all([next(), next(), next()]).then(function () { RUNNING = false; RES.at = Date.now(); saveRes(); paint(); });
  }

  /* ---------- หน้าจอ ---------- */
  function badge(id) {
    if (!RES) return '';
    var s = systems().filter(function (x) { return x.id === id; })[0]; if (!s) return '';
    var x = rowFor(s);
    if (x.st === 'ok' || x.st === 'none' || x.st === 'load') return '';
    var t = x.st === 'stale' ? (cadence(s) === 'D' && x.lag != null ? 'ข้อมูลค้าง ' + x.lag + ' วัน' : 'ข้อมูลค้าง') : ST_TXT[x.st];
    return '<span class="hb st-' + x.st + '" title="' + esc(x.why || '') + '">' + esc(t) + '</span>';
  }
  function heroLabel() {
    if (!RES) return 'สุขภาพข้อมูล';
    var c = counts();
    if (RUNNING) return 'สุขภาพข้อมูล · กำลังตรวจ';
    return 'สุขภาพข้อมูล' + (c.stale ? ' · ค้าง ' + c.stale : c.warn + c.wait ? ' · เฝ้าดู ' + (c.warn + c.wait) : ' · ปกติ');
  }
  function build() {
    if (document.getElementById('hh')) return;
    var d = document.createElement('div'); d.id = 'hh'; d.className = 'hh'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'hhT');
    d.innerHTML = '<div class="hh-in"><header class="hh-h"><div><h2 id="hhT">สุขภาพข้อมูล</h2><p id="hhSub"></p></div>' +
      '<button type="button" class="btn pri" id="hhRun" aria-label="ตรวจใหม่">' + ic('pulse') + '<span>ตรวจตอนนี้</span></button><button type="button" class="hh-x" aria-label="ปิด">✕</button></header>' +
      '<div class="hh-sum" id="hhSum"></div><div class="hh-b" id="hhBody"></div>' +
      '<p class="hh-note">เกณฑ์: <b>รายวัน</b> ข้อมูลล่าสุดห่างจากวันนี้ไม่เกิน ' + RULE.D.ok + ' วัน = ปกติ · ' + (RULE.D.ok + 1) + '–' + RULE.D.warn + ' วัน = เฝ้าดู · เกิน ' + RULE.D.warn + ' วัน = ค้าง ' +
      '&nbsp;|&nbsp; <b>รายเดือน</b> มีข้อมูลถึงสิ้นเดือนก่อน = ปกติ · ยังไม่มีแต่ยังไม่เกินวันที่ ' + RULE.M.grace + ' = รออัปโหลด · เกินวันที่ ' + RULE.M.grace + ' = ค้าง<br>' +
      'ตรวจโดยเปิดหน้าระบบไว้เบื้องหลังในเบราว์เซอร์นี้ ผลจำไว้ในเครื่องนี้ · Planning Catalog ใช้เดือนที่ตรวจรถล่าสุดจากระบบตรวจรถรายเดือน</p></div>';
    document.body.appendChild(d);
    d.querySelector('.hh-x').onclick = close;
    d.addEventListener('click', function (e) { if (e.target === d) close(); });
    document.getElementById('hhRun').onclick = run;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !d.hidden) close(); });
  }
  function open() { build(); document.getElementById('hh').hidden = false; document.body.style.overflow = 'hidden'; if (!RES && !RUNNING) run(); paint(); document.getElementById('hhRun').focus(); }
  function close() { var d = document.getElementById('hh'); if (d) d.hidden = true; document.body.style.overflow = ''; }

  function paint() {
    var hb = document.getElementById('openHealth'); if (hb) { hb.querySelector('span').textContent = heroLabel(); var c0 = RES && !RUNNING ? counts() : null; hb.classList.toggle('bad', !!(c0 && c0.stale)); }
    if (APP.refreshCards) APP.refreshCards();
    var d = document.getElementById('hh'); if (!d || d.hidden) return;
    var sub = document.getElementById('hhSub'), run1 = document.getElementById('hhRun');
    sub.textContent = RUNNING ? 'กำลังเปิดหน้าระบบเบื้องหลังเพื่ออ่านวันที่ (ครั้งละ 3 ระบบ อาจใช้ 1–2 นาที)' : RES ? 'ตรวจล่าสุด ' + new Date(RES.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) + ' · วันนี้ ' + dTh(today()) : 'ยังไม่เคยตรวจ';
    run1.disabled = RUNNING; run1.querySelector('span').textContent = RUNNING ? 'กำลังตรวจ…' : 'ตรวจใหม่';
    var c = counts();
    document.getElementById('hhSum').innerHTML = ['stale', 'warn', 'wait', 'ok', 'na'].map(function (k) { return '<span class="hs st-' + k + '"><b>' + c[k] + '</b>' + ST_TXT[k] + '</span>'; }).join('');
    var order = { stale: 0, warn: 1, wait: 2, na: 3, load: 4, ok: 5, none: 6 };
    var rows = systems().map(function (s) { return { s: s, x: rowFor(s) }; }).sort(function (a, b) { return order[a.x.st] - order[b.x.st]; });
    document.getElementById('hhBody').innerHTML = '<table class="hh-t"><thead><tr><th>ระบบ</th><th>รอบข้อมูล</th><th>ข้อมูลถึง</th><th>อัปโหลดล่าสุด</th><th>สถานะ</th><th><span class="sr">เปิด</span></th></tr></thead><tbody>' +
      rows.map(function (o) {
        var s = o.s, x = o.x, href = APP.href ? APP.href(s) : '#';
        return '<tr class="st-' + x.st + '"><td data-l="ระบบ"><b>' + esc(s.name) + '</b><small>' + esc(s.th || '') + '</small></td>' +
          '<td data-l="รอบข้อมูล">' + (cadence(s) === 'D' ? 'รายวัน' : 'รายเดือน') + '</td>' +
          '<td data-l="ข้อมูลถึง">' + (x.latest ? dTh(x.latest) : '—') + '</td>' +
          '<td data-l="อัปโหลดล่าสุด">' + esc(x.up || '—') + '</td>' +
          '<td data-l="สถานะ"><span class="hb st-' + x.st + '">' + esc(ST_TXT[x.st] || 'ยังไม่ตรวจ') + '</span>' + (x.why ? '<small>' + esc(x.why) + '</small>' : '') + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</td>' +
          '<td><a class="hh-go" href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="เปิด ' + esc(s.name) + '">' + ic('ext') + '</a></td></tr>';
      }).join('') + '</tbody></table>';
  }

  loadRes();
  window.HUB_HEALTH = { open: open, run: run, badge: badge, label: heroLabel, judge: judge, _rows: function () { return systems().map(function (s) { return [s.id, rowFor(s)]; }); } };
  paint();
  /* ตรวจอัตโนมัติเบื้องหลังเมื่อผู้ดูแลเปิด Hub และผลเก่ากว่า RULE.auto ชั่วโมง (0 = ปิด) */
  function due() { return RULE.auto > 0 && !RUNNING && (!RES || Date.now() - RES.at > RULE.auto * 36e5); }
  if (due()) setTimeout(function () { if (due()) run(); }, 4000);   /* ตรวจซ้ำตอนถึงเวลา เผื่อผู้ดูแลกดตรวจไปแล้ว */
})();
