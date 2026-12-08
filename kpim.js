/* NIMEX Fleet Hub — KPI Monthly (เฉพาะผู้ดูแล)
   คะแนน KPI แผนก Fleet Planning รายเดือน ตามโครงสร้าง window.HUB_KPIM (config.js) = Excel KPI v3
   ผลจากระบบ: เปิดหน้าระบบย่อยเบื้องหลังผ่านศูนย์รายงาน (HUB_FRAMES + HUB_REPORT._calc) ไม่มีสูตรใหม่
   ผลที่ไม่มีระบบ: ผู้ดูแลกรอกเอง · N/A = ไม่นับ และเกลี่ยน้ำหนักทีละชั้น ด้าน → หน่วยงาน → ส่วนงาน → แผนก
   คะแนนต่อเกรด A = 4 · B = 3 · C = 2 · D = 1 · F = 0 · ปิดงวด = เก็บผลทั้งเดือนเป็นภาพนิ่ง ตัวเลขไม่เปลี่ยนอีก
   เก็บใน Sheet ของ Hub แท็บ Private: kpim = { 'YYYY-MM': { man: {เลข KPI: ค่า | 'NA'}, snap: ภาพนิ่ง } } · kpimcfg = น้ำหนัก/เกณฑ์ที่ผู้ดูแลแก้ */
(function () {
  'use strict';
  if (!/(^|#)admin\b/.test(location.hash)) return;
  var APP = window.HUB_APP, DT = window.HUB_DATE, BASE = window.HUB_KPIM;
  if (!APP || !DT || !BASE) return;
  var esc = APP.esc;
  var $ = function (id) { return document.getElementById(id); };
  var GC = { A: '#123f8c', B: '#6e93d6', C: '#d4a72c', D: '#d9822b', F: '#b8334a' };
  var PTS = { A: 4, B: 3, C: 2, D: 1, F: 0 };
  var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var TH_ML = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var SRC_TXT = { a: 'ระบบ', e: 'ประมาณการ', m: 'กรอกมือ', n: 'N/A' };
  var SYS_NAME = {};
  (window.HUB_SYSTEMS || []).forEach(function (s) { SYS_NAME[s.id] = s.name; });

  /* ---------- เดือน ---------- */
  function mAdd(m, n) { var y = +m.slice(0, 4), k = +m.slice(5, 7) - 1 + n; y += Math.floor(k / 12); k = ((k % 12) + 12) % 12; return y + '-' + ('0' + (k + 1)).slice(-2); }
  function mNow() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function mLabel(m, long) { var i = +m.slice(5, 7) - 1, y = +m.slice(0, 4) + 543; return (long ? TH_ML[i] : TH_M[i]) + ' ' + y; }
  function mShort(m) { return TH_M[+m.slice(5, 7) - 1] + ' ' + String(+m.slice(0, 4) + 543).slice(2); }
  function mPeriod(m) { var a = m + '-01', e = new Date(+m.slice(0, 4), +m.slice(5, 7), 0); return { mode: 'M', a: a, b: DT.iso(e) }; }
  function todayIso() { return DT.iso(new Date()); }

  /* ---------- โครงสร้าง + ค่าที่ผู้ดูแลแก้ ---------- */
  var START = BASE.start || '0000-00';   /* เดือนแรกที่ใช้จริง */
  var PV = { kpim: {}, cfg: {}, loaded: false };
  var UI = { m: mAdd(mNow(), -1) < START ? START : mAdd(mNow(), -1), tab: 'ov', f: 'all', confirm: null, draft: null };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function cfg() {
    var c = clone(BASE), o = PV.cfg || {}, w = o.w || {}, th = o.th || {}, bs = o.base || {};
    if (Array.isArray(o.grade) && o.grade.length === 4) c.grade = o.grade.slice();
    if (typeof o.target === 'number') c.target = o.target;
    c.kpis = []; c.groups = [];
    c.tree.forEach(function (s) {
      if (w[s.id] != null) s.w = w[s.id]; c.groups.push(s);
      s.kids.forEach(function (u) {
        if (w[u.id] != null) u.w = w[u.id]; c.groups.push(u); u.sec = s;
        u.kids.forEach(function (d) {
          if (w[d.id] != null) d.w = w[d.id]; c.groups.push(d); d.unit = u; d.sec = s;
          d.kpis.forEach(function (k) {
            if (w['k' + k.no] != null) k.w = w['k' + k.no];
            if (Array.isArray(th[k.no]) && th[k.no].length === 4) k.th = th[k.no].slice();
            if (k.base) { k.baseVal = typeof bs[k.no] === 'number' ? bs[k.no] : typeof k.baseDef === 'number' ? k.baseDef : null; k.th = k.baseVal == null ? null : k.mult.map(function (x) { return +(k.baseVal * x).toFixed(4); }); }
            k.dim = d; k.unitG = u; k.sec = s; k.auto = k.src.length > 0;
            c.kpis.push(k);
          });
        });
      });
    });
    return c;
  }
  function systems(c) { var o = {}; c.kpis.forEach(function (k) { k.src.forEach(function (x) { o[x.sys] = 1; }); }); return Object.keys(o); }

  /* ---------- ผลจากระบบ ---------- */
  var LIVE = {}, SYS = {};   /* LIVE[m][no] = {v, est} | null · SYS[sys] = 'wait'|'ok'|'bad' */
  function calcOne(src, m) {
    var R = window.HUB_REPORT; if (!R || !R._calc) return Promise.resolve(null);
    return R._calc({ id: 'kpim-' + src.sys + '-' + src.key, sys: src.sys, key: src.key }, mPeriod(m)).then(function (r) { return r && r.v != null && isFinite(r.v) ? r.v * (src.x || 1) : null; }).catch(function () { return null; });
  }
  function liveMonth(m, c) {
    if (LIVE[m]) return Promise.resolve(LIVE[m]);
    var out = {}, settled = systems(c).every(function (s) { return SYS[s] === 'ok' || SYS[s] === 'bad'; });   /* ระบบยังโหลดไม่ครบ = ยังไม่จำผล */
    return c.kpis.filter(function (k) { return k.auto; }).reduce(function (ch, k) {
      return ch.then(function () {
        return k.src.reduce(function (c2, s) {
          return c2.then(function (got) { if (got) return got; return calcOne(s, m).then(function (v) { return v == null ? null : { v: v, est: !!s.est, sys: s.sys }; }); });
        }, Promise.resolve(null)).then(function (r) { out[k.no] = r; });
      });
    }, Promise.resolve()).then(function () { if (settled) LIVE[m] = out; return out; });
  }
  function loadSystems(c) {
    var F = window.HUB_FRAMES; if (!F) return Promise.resolve();
    return Promise.all(systems(c).map(function (s) {
      SYS[s] = SYS[s] === 'ok' ? 'ok' : 'wait';
      return Promise.resolve(F.load(s)).then(function (w) { SYS[s] = w ? 'ok' : 'bad'; renderStatus(); }).catch(function () { SYS[s] = 'bad'; renderStatus(); });
    }));
  }

  /* ---------- คะแนน ---------- */
  function r2(v) { return Math.round(v * 100) / 100; }
  function gradeOf(k, v) {
    if (v == null || !k.th) return null;
    var x = r2(v);
    for (var i = 0; i < 4; i++) if (k.dir > 0 ? x >= k.th[i] - 1e-9 : x <= k.th[i] + 1e-9) return 'ABCD'[i];
    return 'F';
  }
  function gradeTotal(c, s) { if (s == null) return null; for (var i = 0; i < 4; i++) if (s >= c.grade[i] - 1e-9) return 'ABCD'[i]; return 'F'; }
  /* ค่าของเดือน (ยังไม่ปิดงวด): man === 'NA' → N/A · ผลจากระบบ → ระบบ/ประมาณการ · ไม่มีผลจากระบบแต่กรอกไว้ → กรอกมือ */
  function valuesOf(m, c, lv) {
    var man = (PV.kpim[m] && PV.kpim[m].man) || {}, o = {}; lv = lv || LIVE[m] || {};
    c.kpis.forEach(function (k) {
      var mv = man[k.no], L = lv[k.no];
      if (mv === 'NA') o[k.no] = { v: null, s: 'n', set: true };
      else if (k.auto && L) o[k.no] = { v: L.v, s: L.est ? 'e' : 'a', sys: L.sys };
      else if (typeof mv === 'number') o[k.no] = { v: mv, s: 'm' };
      else o[k.no] = { v: null, s: 'n', empty: true };
    });
    return o;
  }
  function score(c, vals) {
    var K = {}, G = {};
    function avg(items) { var s = 0, w = 0; items.forEach(function (x) { if (x[0] != null) { s += x[0] * x[1]; w += x[1]; } }); return w ? { v: s / w, w: w } : null; }
    var secs = c.tree.map(function (s) {
      var us = s.kids.map(function (u) {
        var ds = u.kids.map(function (d) {
          var ks = d.kpis.map(function (k) { var x = vals[k.no] || { v: null, s: 'n' }, g = gradeOf(k, x.v); K[k.no] = { v: x.v, s: x.s, sys: x.sys, empty: x.empty, g: g, p: g ? PTS[g] : null, ew: 0 }; return [K[k.no].p, k.w]; });
          var a = avg(ks); G[d.id] = a ? a.v : null; d._aw = a ? a.w : 0; return [G[d.id], d.w];
        });
        var a = avg(ds); G[u.id] = a ? a.v : null; u._aw = a ? a.w : 0; return [G[u.id], u.w];
      });
      var a = avg(us); G[s.id] = a ? a.v : null; s._aw = a ? a.w : 0; return [G[s.id], s.w];
    });
    var t = avg(secs), tw = t ? t.w : 0;
    c.kpis.forEach(function (k) {
      var x = K[k.no]; if (x.p == null) return;
      x.ew = (k.w / k.dim._aw) * (k.dim.w / k.unitG._aw) * (k.unitG.w / k.sec._aw) * (k.sec.w / tw);
    });
    var tot = t ? t.v : null;
    return { k: K, g: G, t: tot, gd: gradeTotal(c, tot) };
  }
  function snapOf(res) {
    var v = {}; Object.keys(res.k).forEach(function (no) { var x = res.k[no]; v[no] = [x.v == null ? null : +x.v.toFixed(4), x.s, x.g || '', +x.ew.toFixed(5)]; });
    var g = {}; Object.keys(res.g).forEach(function (id) { g[id] = res.g[id] == null ? null : +res.g[id].toFixed(4); });
    return { at: todayIso(), v: v, g: g, t: res.t == null ? null : +res.t.toFixed(4), gd: res.gd || '' };
  }
  function fromSnap(sn) {
    var K = {}; Object.keys(sn.v || {}).forEach(function (no) { var x = sn.v[no]; K[no] = { v: x[0], s: x[1], g: x[2] || null, p: x[2] ? PTS[x[2]] : null, ew: x[3] || 0 }; });
    return { k: K, g: sn.g || {}, t: sn.t, gd: sn.gd || null, closed: sn.at };
  }
  function noneRes(c) { var K = {}; c.kpis.forEach(function (k) { K[k.no] = { v: null, s: 'n', g: null, p: null, ew: 0 }; }); return { k: K, g: {}, t: null, gd: null, none: true, live: {} }; }
  function resultOf(m, c) {
    if (m < START) return Promise.resolve(noneRes(c));   /* ก่อนเดือนเริ่มใช้จริง = ไม่มีผล */
    var e = PV.kpim[m];
    if (e && e.snap) return Promise.resolve(fromSnap(e.snap));
    return liveMonth(m, c).then(function (lv) { var r = score(c, valuesOf(m, c, lv)); r.live = lv; return r; });
  }

  /* ---------- รูปแบบตัวเลข ---------- */
  function fv(k, v) {
    if (v == null) return 'N/A';
    if (k.unit === '%') return v.toFixed(2) + '%';
    if (k.unit === 'mb') return (v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + ' ล้าน';
    if (k.unit === 'kml') return v.toFixed(2);
    return v.toFixed(0) + ' วัน';
  }
  function unitTxt(k) { return k.unit === '%' ? '%' : k.unit === 'mb' ? 'ล้านบาท' : k.unit === 'kml' ? 'กม./ลิตร' : 'วัน'; }
  function dTxt(k, a, b) {
    if (a == null || b == null) return { t: '–', c: '' };
    var d = a - b; if (Math.abs(d) < 1e-9) return { t: '0', c: '' };
    var good = d * k.dir > 0;
    return { t: (d > 0 ? '▲ ' : '▼ ') + (k.unit === '%' ? Math.abs(d).toFixed(2) + ' pt' : Math.abs(d).toFixed(2)), c: good ? 'up' : 'dn' };
  }
  function f2(x) { return x == null ? 'N/A' : x.toFixed(2); }
  function chip(g) { return '<span class="km-g" style="background:' + (GC[g] || 'var(--chip)') + ';color:' + (GC[g] ? '#fff' : 'var(--muted)') + '">' + esc(g || 'N/A') + '</span>'; }

  /* ---------- ข้อมูลผู้ดูแล ---------- */
  /* อ่านค่าล่าสุดจาก Sheet (ต้องใช้รหัสผู้ดูแล) · ไม่มี HUB_API = ทดสอบในเครื่อง ใช้ค่าในหน้า */
  function server() {
    if (!window.HUB_API) return Promise.resolve(null);
    return APP.getKey().then(function (k) { return APP.post({ a: 'private', key: k }); }).then(function (d) {
      if (d && d.ok && d.settings) return d.settings;
      throw new Error(d && d.error === 'denied' ? 'รหัสไม่ถูกต้อง' : 'อ่านข้อมูลไม่สำเร็จ');
    });
  }
  function loadPrivate() {
    return server().then(function (st) {
      if (st) { PV.kpim = st.kpim || {}; PV.cfg = st.kpimcfg || {}; }
      PV.loaded = true; PV.err = null;
    }).catch(function (e) { PV.loaded = true; PV.err = e === 'cancel' ? 'ยังไม่ได้ใส่รหัสผู้ดูแล' : (e && e.message) || 'อ่านข้อมูลไม่สำเร็จ'; });
  }
  /* บันทึกแบบอ่านค่าล่าสุดก่อนแล้วแก้เฉพาะส่วนที่เปลี่ยน (กันทับงานจากอีกเครื่อง) */
  function saveKpim(mut, msg) {
    return server().then(function (st) {
      var next = mut(clone(st ? st.kpim || {} : PV.kpim)), prev = PV.kpim; PV.kpim = next;
      return APP.save({ kpim: next }, msg).then(function (ok) { if (ok === false) PV.kpim = prev; return ok; });
    }).catch(function (e) { if (e !== 'cancel') APP.toast('บันทึกไม่สำเร็จ: ' + ((e && e.message) || 'เชื่อมต่อไม่ได้'), true); return false; });
  }
  function saveCfg(next, msg) {
    var prev = PV.cfg; PV.cfg = next;
    return APP.save({ kpimcfg: next }, msg).then(function (ok) { if (ok === false) PV.cfg = prev; return ok; });
  }

  /* ---------- หน้าต่าง ---------- */
  function build() {
    if ($('kpim')) return;
    var d = document.createElement('div'); d.id = 'kpim'; d.className = 'rep km'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'KPI Monthly Dashboard');
    d.innerHTML = '<div class="rep-in"><header class="rep-h"><h2>KPI Monthly <small>คะแนน KPI แผนก Fleet Planning รายเดือน</small></h2>' +
      '<div class="rep-tabs"><button type="button" data-t="ov" class="on">ภาพรวม</button><button type="button" data-t="in">กรอกผลเอง</button><button type="button" data-t="ex">ส่งออก</button><button type="button" data-t="set">ตั้งค่า</button></div>' +
      '<button type="button" class="rep-x" aria-label="ปิด">✕</button></header>' +
      '<div class="km-bar" id="kmBar"></div><div class="rep-b" id="kmBody"></div></div>';
    document.body.appendChild(d);
    d.querySelector('.rep-x').onclick = close;
    [].forEach.call(d.querySelectorAll('[data-t]'), function (b) { b.onclick = function () { setTab(b.dataset.t); }; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('kpim') && !$('kpim').hidden) close(); });
  }
  function setTab(t) { UI.tab = t; UI.confirm = null; [].forEach.call(document.querySelectorAll('#kpim [data-t]'), function (x) { x.classList.toggle('on', x.dataset.t === t); }); render(); }
  function open() {
    build(); $('kpim').hidden = false; document.body.style.overflow = 'hidden';
    var c = cfg(); renderBar(); $('kmBody').innerHTML = '<p class="rep-note">กำลังโหลดข้อมูล…</p>';
    Promise.all([loadPrivate(), loadSystems(c)]).then(render);
    render();
  }
  function close() { $('kpim').hidden = true; document.body.style.overflow = ''; }
  function refresh() {
    var F = window.HUB_FRAMES, c = cfg(); LIVE = {};
    if (F && F.drop) systems(c).forEach(function (s) { F.drop(s); SYS[s] = 'wait'; });
    renderStatus(); loadSystems(c).then(render); render();
  }
  function closedOf(m) { return !!(PV.kpim[m] && PV.kpim[m].snap); }

  function renderBar() {
    var m = UI.m, closed = closedOf(m), e = PV.kpim[m];
    $('kmBar').innerHTML = '<div class="km-mon"><button type="button" data-mv="-1" aria-label="เดือนก่อน"' + (m <= START ? ' disabled' : '') + '>‹</button><label class="km-ml"><span aria-hidden="true">' + esc(mLabel(m)) + '</span><input type="month" id="kmMonth" value="' + m + '" min="' + START + '" max="' + mNow() + '" aria-label="เลือกเดือน ' + esc(mLabel(m)) + '"></label><button type="button" data-mv="1" aria-label="เดือนถัดไป">›</button></div>' +
      '<span class="km-cmp">' + (mAdd(m, -1) < START ? 'เดือนแรก · ไม่มีเดือนก่อนให้เทียบ' : 'เทียบ ' + esc(mLabel(mAdd(m, -1)))) + '</span>' +
      (closed ? '<span class="km-lock">ปิดงวดแล้ว ' + esc(e.snap.at) + '</span>' : '<span class="km-open">ยังไม่ปิดงวด</span>') +
      '<span class="km-st" id="kmStatus"></span><span class="grow"></span>' +
      (!closed ? '<button type="button" class="btn sec" id="kmRefresh">ดึงผลจากระบบใหม่</button>' : '') +
      (closed ? '<button type="button" class="btn sec" id="kmReopen">เปิดงวดเพื่อแก้ไข</button>' : '<button type="button" class="btn pri" id="kmClose">ปิดงวด ' + esc(mShort(m)) + '</button>');
    [].forEach.call($('kmBar').querySelectorAll('[data-mv]'), function (b) { b.onclick = function () { setMonth(mAdd(UI.m, +b.dataset.mv)); }; });
    $('kmMonth').onchange = function () { if (/^\d{4}-\d{2}$/.test(this.value)) setMonth(this.value); };
    $('kmMonth').onclick = function () { try { this.showPicker(); } catch (e) {} };
    if ($('kmRefresh')) $('kmRefresh').onclick = refresh;
    if ($('kmClose')) $('kmClose').onclick = function () { setTab('ov'); UI.confirm = 'close'; render(); };
    if ($('kmReopen')) $('kmReopen').onclick = function () { setTab('ov'); UI.confirm = 'reopen'; render(); };
    renderStatus();
  }
  function setMonth(m) { if (m > mNow() || m < START) return; UI.m = m; UI.confirm = null; UI.draft = null; render(); }
  function renderStatus() {
    var el = $('kmStatus'); if (!el) return;
    var ss = systems(cfg()), ok = ss.filter(function (s) { return SYS[s] === 'ok'; }).length, bad = ss.filter(function (s) { return SYS[s] === 'bad'; });
    el.innerHTML = ok === ss.length ? 'ระบบพร้อม ' + ok + '/' + ss.length : ok + '/' + ss.length + ' ระบบพร้อม' + (bad.length ? ' · โหลดไม่สำเร็จ: ' + esc(bad.map(function (s) { return SYS_NAME[s] || s; }).join(', ')) : ' · กำลังโหลด…');
    el.className = 'km-st' + (bad.length ? ' bad' : ok < ss.length ? ' wait' : '');
  }

  var SEQ = 0;
  function render() {
    if (!$('kpim') || $('kpim').hidden) return;
    renderBar();
    var my = ++SEQ, c = cfg(), m = UI.m;
    if (!PV.loaded) { $('kmBody').innerHTML = '<p class="rep-note">กำลังโหลดข้อมูลผู้ดูแล…</p>'; return; }
    if (PV.err) { $('kmBody').innerHTML = '<div class="km-confirm"><div><b>อ่านข้อมูล KPI Monthly ไม่ได้</b><p>' + esc(PV.err) + ' · ค่าที่กรอกและงวดที่ปิดแล้วเก็บใน Sheet ของ Hub ต้องใช้รหัสผู้ดูแล</p></div><button type="button" class="btn pri" id="kmRetry">ลองอีกครั้ง</button></div>'; $('kmRetry').onclick = function () { PV.loaded = false; render(); loadPrivate().then(render); }; return; }
    if (UI.tab === 'set') { renderSet(c); return; }
    Promise.all([resultOf(m, c), resultOf(mAdd(m, -1), c)]).then(function (rs) {
      if (my !== SEQ) return;
      if (UI.tab === 'in') { renderIn(c, m, rs[0], rs[1]); return; }
      if (UI.tab === 'ex') { $('kmBody').innerHTML = '<p class="rep-note">กำลังเตรียมภาพ…</p>'; return trendOf(c, m).then(function (tr) { if (my === SEQ && UI.tab === 'ex') renderEx(c, m, rs[0], rs[1], tr); }); }
      renderOv(c, m, rs[0], rs[1], null);
      return trendOf(c, m).then(function (tr) { if (my === SEQ && UI.tab === 'ov') renderOv(c, m, rs[0], rs[1], tr); });
    });
  }

  function trendOf(c, m) {
    var months = []; for (var i = 5; i >= 0; i--) if (mAdd(m, -i) >= START) months.push(mAdd(m, -i));
    return months.reduce(function (ch, x) { return ch.then(function (a) { return resultOf(x, c).then(function (r) { a.push({ m: x, t: r.t, gd: r.gd, g: r.g, closed: !!r.closed }); return a; }); }); }, Promise.resolve([]));
  }

  /* ---------- ภาพรวม ---------- */
  function renderOv(c, m, R, P, trend) {
    var closed = !!R.closed, n = { a: 0, e: 0, m: 0, n: 0 }, cnt = { A: 0, B: 0, C: 0, D: 0, F: 0 }, wait = 0;
    c.kpis.forEach(function (k) { var x = R.k[k.no]; if (!x) return; n[x.s] = (n[x.s] || 0) + 1; if (x.g) cnt[x.g]++; else if (x.v != null && !k.th) wait++; });
    var have = cnt.A + cnt.B + cnt.C + cnt.D + cnt.F, C2 = 2 * Math.PI * 50, t = R.t, pt = P.t;
    var dd = t != null && pt != null ? t - pt : null;
    var h = '';
    if (UI.confirm === 'close') h += '<div class="km-confirm"><div><b>ปิดงวด ' + esc(mLabel(m, 1)) + '?</b><p>เก็บผลทั้ง ' + c.kpis.length + ' KPI เกรด น้ำหนักจริง และแหล่งข้อมูลเป็นภาพนิ่ง ตัวเลขจะไม่เปลี่ยนแม้อัปโหลดข้อมูลย้อนหลัง' +
      (n.e ? ' · มีค่าประมาณการจาก Car Performance ' + n.e + ' ตัว' : '') + (c.kpis.filter(function (k) { return R.k[k.no].empty; }).length ? ' · ยังว่าง ' + c.kpis.filter(function (k) { return R.k[k.no].empty; }).length + ' ตัว จะนับเป็น N/A' : '') + '</p></div><button type="button" class="btn pri" id="kmDoClose">ยืนยันปิดงวด</button><button type="button" class="btn sec" id="kmNo">ยกเลิก</button></div>';
    if (UI.confirm === 'reopen') h += '<div class="km-confirm"><div><b>เปิดงวด ' + esc(mLabel(m, 1)) + ' เพื่อแก้ไข?</b><p>ภาพนิ่งของเดือนนี้จะถูกลบ ตัวเลขจะคำนวณจากระบบใหม่ตามข้อมูลปัจจุบัน ค่าที่กรอกเองยังอยู่</p></div><button type="button" class="btn pri" id="kmDoReopen">ยืนยันเปิดงวด</button><button type="button" class="btn sec" id="kmNo">ยกเลิก</button></div>';
    h += '<section class="km-top"><div class="km-hero"><svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="คะแนนแผนก ' + f2(t) + ' จาก 4"><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="12"/>' +
      (t != null ? '<circle cx="60" cy="60" r="50" fill="none" stroke="#d4af37" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (t / 4 * C2).toFixed(1) + ' ' + C2.toFixed(1) + '" transform="rotate(-90 60 60)"/>' : '') +
      '<text x="60" y="60" text-anchor="middle" fill="#fff" font-size="26" font-weight="600">' + f2(t) + '</text><text x="60" y="82" text-anchor="middle" fill="#b9c9e6" font-size="13">เต็ม 4</text></svg>' +
      '<div class="km-hv"><span class="l">คะแนนรวมแผนก Fleet Planning · ' + esc(mLabel(m, 1)) + '</span><span class="v">' + (R.gd ? '<span class="km-gd" style="background:' + GC[R.gd] + '">' + R.gd + '</span>' : '') + (t != null ? (t / 4 * 100).toFixed(2) + '%' : 'N/A') + '</span>' +
      '<span class="d">' + (dd == null ? 'ไม่มีผลเดือนก่อนให้เทียบ' : (dd >= 0 ? '▲ ' : '▼ ') + Math.abs(dd).toFixed(2) + ' จาก ' + esc(mShort(mAdd(m, -1))) + ' (' + f2(pt) + ')') + '</span>' +
      '<span class="n">เป้าหมาย ' + c.target.toFixed(2) + ' · เกรดรวม A ≥ ' + c.grade[0] + ' · B ≥ ' + c.grade[1] + ' · C ≥ ' + c.grade[2] + ' · D ≥ ' + c.grade[3] + '</span></div></div>' +
      '<div class="km-card"><span class="l">KPI ที่มีผลเดือนนี้</span><b>' + have + ' <small>/ ' + c.kpis.length + '</small></b>' +
      '<div class="km-bar2"><i style="width:' + ((n.a + n.e) / c.kpis.length * 100) + '%;background:var(--navy2)"></i><i style="width:' + (n.m / c.kpis.length * 100) + '%;background:#6e93d6"></i></div>' +
      '<span class="s">ระบบ ' + (n.a + n.e) + (n.e ? ' (ประมาณการ ' + n.e + ')' : '') + ' · กรอกมือ ' + n.m + ' · N/A ' + n.n + (wait ? ' · รอเกณฑ์ ' + wait : '') + '</span></div>' +
      '<div class="km-card"><span class="l">เกรดของ KPI ที่มีผล</span><div class="km-gbar">' + 'ABCDF'.split('').filter(function (g) { return cnt[g]; }).map(function (g) { return '<i style="width:' + (cnt[g] / Math.max(1, have) * 100) + '%;background:' + GC[g] + '" title="' + g + ' ' + cnt[g] + ' ตัว">' + g + ' ' + cnt[g] + '</i>'; }).join('') + '</div>' +
      '<span class="s">ไม่ผ่านเกณฑ์ D (F) <b class="bad">' + cnt.F + ' ตัว</b></span></div></section>';
    /* หน่วยงาน */
    h += '<section class="km-units">' + c.tree.map(function (s) { return s.kids.map(function (u) {
      var v = R.g[u.id], pv = P.g[u.id], d = v != null && pv != null ? v - pv : null, ks = c.kpis.filter(function (k) { return k.unitG === u; }), hv = ks.filter(function (k) { return R.k[k.no] && R.k[k.no].g; }).length;
      return '<div class="km-u"><span class="sec">' + esc(s.name) + '</span><b class="nm">' + esc(u.name) + '</b><div class="sc"><b>' + f2(v) + '</b><span>/ 4' + (v != null ? ' · ' + (v / 4 * 100).toFixed(2) + '%' : '') + '</span>' +
        (d != null ? '<em class="' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(2) + '</em>' : '') + '</div><div class="km-bar2"><i style="width:' + (v == null ? 0 : v / 4 * 100) + '%;background:var(--navy2)"></i></div>' +
        '<span class="s">มีผล ' + hv + ' / ' + ks.length + ' KPI · น้ำหนักในแผนก ' + (s.w * u.w * 100).toFixed(2) + '%</span></div>';
    }).join(''); }).join('') + '</section>';
    /* ด้าน */
    h += '<section class="km-sec"><h3>' + c.groups.filter(function (g) { return g.kpis; }).length + ' ด้าน</h3><div class="km-dims">' + c.groups.filter(function (g) { return g.kpis; }).map(function (d) {
      var v = R.g[d.id], cls = v == null ? 'na' : v >= 3.5 ? 'a' : v >= 2.5 ? 'b' : v >= 1.5 ? 'c' : 'f';
      return '<div class="km-dim ' + cls + '"><span>' + esc(d.name) + '</span><b>' + f2(v) + '</b></div>';
    }).join('') + '</div></section>';
    /* ตาราง */
    var FL = [['all', 'ทั้งหมด'], ['F', 'ไม่ผ่าน (F)'], ['m', 'กรอกมือ'], ['n', 'N/A']];
    h += '<section class="km-sec"><div class="km-th"><h3>KPI ทั้งหมด ' + c.kpis.length + ' ตัว</h3><div class="seg" role="group" aria-label="กรอง">' + FL.map(function (f) { return '<button type="button" data-f="' + f[0] + '"' + (UI.f === f[0] ? ' class="on"' : '') + '>' + f[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="rep-tw"><table class="rep-t km-t"><thead><tr><th>#</th><th>KPI</th><th class="r">ผล</th><th class="r">เกณฑ์ A</th><th>เกรด</th><th class="r">เทียบ ' + esc(mShort(mAdd(m, -1))) + '</th><th>แหล่งข้อมูล</th><th class="r">น้ำหนักจริง</th></tr></thead><tbody>';
    c.groups.filter(function (g) { return g.kpis; }).forEach(function (d) {
      var rows = d.kpis.filter(function (k) { var x = R.k[k.no]; return UI.f === 'all' || (UI.f === 'F' && x.g === 'F') || (UI.f === 'm' && x.s === 'm') || (UI.f === 'n' && x.s === 'n'); });
      if (!rows.length) return;
      h += '<tr class="km-dh"><td colspan="8">' + esc(d.name) + ' <span>· ' + esc(d.unit.name) + ' · คะแนนด้าน ' + f2(R.g[d.id]) + '</span></td></tr>';
      rows.forEach(function (k) {
        var x = R.k[k.no], p = P.k[k.no] || {}, dt = dTxt(k, x.v, p.v), src = x.s === 'a' || x.s === 'e' ? (SYS_NAME[x.sys] || SYS_NAME[(k.src[0] || {}).sys] || 'ระบบ') + (x.s === 'e' ? ' · ประมาณการ' : '') : x.s === 'm' ? 'กรอกมือ' : x.empty ? 'ยังว่าง' : 'N/A';
        h += '<tr class="' + (x.g ? '' : 'km-na') + '"><td class="mu">' + k.no + '</td><td>' + esc(k.name) + '</td><td class="r"><b>' + fv(k, x.v) + '</b></td><td class="r mu">' + (k.th ? fv(k, k.th[0]) : 'รอ Baseline') + '</td><td>' + chip(x.g || (x.v != null && !k.th ? 'รอ' : null)) + '</td>' +
          '<td class="r ' + dt.c + '">' + dt.t + '</td><td><span class="km-src ' + x.s + (x.empty ? ' em' : '') + '">' + esc(src) + '</span></td><td class="r mu">' + (x.g ? (x.ew * 100).toFixed(2) + '%' : '–') + '</td></tr>';
      });
    });
    h += '</tbody></table></div></section>';
    /* แนวโน้ม + ความพร้อมข้อมูล */
    h += '<section class="km-two"><div class="km-sec"><h3>คะแนน 11 ด้านรายเดือน</h3><p class="rep-note">เต็ม 4 · ตั้งแต่ ' + esc(mLabel(START)) + ' · เรียงตามคะแนน ' + esc(mShort(m)) + ' ดี → แย่ (N/A ล่างสุด) · * = ยังไม่ปิดงวด · สี: น้ำเงินเข้ม ≥ 3.5 · ฟ้า ≥ 2.5 · เหลือง ≥ 1.5 · แดง &lt; 1.5</p>' + (trend ? heatHtml(c, trend) : '<p class="rep-note">กำลังคำนวณ…</p>') + '</div>' +
      '<div class="km-sec"><h3>แหล่งข้อมูล ' + esc(mShort(m)) + '</h3>' + srcList(c, R) + '</div></section>';
    h += '<p class="rep-note">คะแนนต่อเกรด A = 4 · B = 3 · C = 2 · D = 1 · F = 0 · N/A ไม่นับ เกลี่ยน้ำหนักภายในด้าน → หน่วยงาน → ส่วนงาน · ค่าที่ใช้ตัดเกรดปัดทศนิยม 2 ตำแหน่ง · #1–3 ใช้ Vehicle P&amp;L ก่อน ถ้ายังไม่มีผลใช้ Car Performance (ประมาณการ)</p>';
    $('kmBody').innerHTML = h;
    [].forEach.call($('kmBody').querySelectorAll('[data-f]'), function (b) { b.onclick = function () { UI.f = b.dataset.f; render(); }; });
    if ($('kmNo')) $('kmNo').onclick = function () { UI.confirm = null; render(); };
    if ($('kmDoClose')) $('kmDoClose').onclick = function () {
      saveKpim(function (x) { x[m] = x[m] || {}; x[m].snap = snapOf(R); return x; }, 'ปิดงวด ' + mLabel(m) + ' แล้ว').then(function (ok) { if (ok !== false) UI.confirm = null; render(); });
    };
    if ($('kmDoReopen')) $('kmDoReopen').onclick = function () {
      delete LIVE[m];
      saveKpim(function (x) { if (x[m]) delete x[m].snap; return x; }, 'เปิดงวด ' + mLabel(m) + ' แล้ว').then(function (ok) { if (ok !== false) UI.confirm = null; render(); });
    };
  }
  function hcls(v) { return v == null ? 'na' : v >= 3.5 ? 'a' : v >= 2.5 ? 'b' : v >= 1.5 ? 'c' : 'f'; }
  /* เรียงด้านตามคะแนนเดือนล่าสุดในตาราง (ดี → แย่) · N/A อยู่ล่างสุด · เท่ากันใช้ลำดับเดิม */
  function dimsSorted(c, tr) {
    var last = tr.length ? tr[tr.length - 1].g || {} : {};
    return dimsOf(c).map(function (d, i) { return { d: d, i: i, v: last[d.id] }; }).sort(function (a, b) {
      if (a.v == null && b.v == null) return a.i - b.i; if (a.v == null) return 1; if (b.v == null) return -1;
      return b.v - a.v || a.i - b.i;
    }).map(function (x) { return x.d; });
  }
  function heatHtml(c, tr) {
    var h = '<div class="rep-tw"><table class="km-heat"><thead><tr><th>ด้าน</th>' + tr.map(function (p) { return '<th>' + esc(mShort(p.m)) + (p.closed ? '' : '*') + '</th>'; }).join('') + '</tr></thead><tbody>';
    dimsSorted(c, tr).forEach(function (d) { h += '<tr><td>' + esc(d.name.replace(/^ด้าน/, '')) + '</td>' + tr.map(function (p) { var v = (p.g || {})[d.id]; return '<td class="' + hcls(v) + '">' + f2(v) + '</td>'; }).join('') + '</tr>'; });
    return h + '<tr class="tot"><td>รวมแผนก</td>' + tr.map(function (p) { return '<td class="' + hcls(p.t) + '">' + f2(p.t) + (p.gd ? ' ' + p.gd : '') + '</td>'; }).join('') + '</tr></tbody></table></div>';
  }
  function trendSvg(c, tr) {
    var W = 460, H = 210, x0 = 40, x1 = W - 20, y = function (v) { return 175 - (Math.max(0, Math.min(4, v)) / 4) * 150; };
    var pts = tr.map(function (p, i) { return { x: x0 + i * (x1 - x0) / Math.max(1, tr.length - 1), p: p }; });
    var line = pts.filter(function (q) { return q.p.t != null; }).map(function (q) { return q.x.toFixed(1) + ',' + y(q.p.t).toFixed(1); }).join(' ');
    var s = '<svg class="km-tr" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="แนวโน้มคะแนนแผนก 6 เดือน">';
    [0, 1, 2, 3, 4].forEach(function (g) { s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="var(--line)"/><text x="' + (x0 - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end" font-size="11" fill="var(--muted)">' + g + '</text>'; });
    s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y(c.target) + '" y2="' + y(c.target) + '" stroke="#b8860b" stroke-dasharray="5 5"/>';
    if (line) s += '<polyline points="' + line + '" fill="none" stroke="var(--navy2)" stroke-width="3"/>';
    pts.forEach(function (q) {
      s += '<text x="' + q.x + '" y="200" text-anchor="middle" font-size="12" fill="var(--muted)">' + esc(mShort(q.p.m)) + '</text>';
      if (q.p.t == null) return;
      s += '<circle cx="' + q.x + '" cy="' + y(q.p.t) + '" r="5" fill="' + (q.p.closed ? 'var(--navy2)' : 'var(--panel)') + '" stroke="var(--navy2)" stroke-width="2.5"/><text x="' + q.x + '" y="' + (y(q.p.t) - 11) + '" text-anchor="middle" font-size="12" fill="var(--ink)">' + q.p.t.toFixed(2) + '</text>';
    });
    return s + '</svg>';
  }
  function srcList(c, R) {
    var by = {};
    c.kpis.forEach(function (k) { if (!k.auto) return; var sys = k.src[0].sys; (by[sys] = by[sys] || []).push(k); });
    var h = '<ul class="km-srcl">' + Object.keys(by).map(function (s) {
      var ks = by[s], got = ks.filter(function (k) { var x = R.k[k.no]; return x && (x.s === 'a' || x.s === 'e'); }).length, est = ks.filter(function (k) { return R.k[k.no] && R.k[k.no].s === 'e'; }).length;
      var cls = R.closed ? 'ok' : SYS[s] === 'bad' ? 'bad' : SYS[s] !== 'ok' ? 'wait' : got === ks.length ? (est ? 'warn' : 'ok') : got ? 'warn' : 'bad';
      var txt = R.closed ? 'ปิดงวดแล้ว' : SYS[s] === 'bad' ? 'โหลดไม่สำเร็จ' : SYS[s] !== 'ok' ? 'กำลังโหลด…' : est ? 'ยังไม่มีผล · ใช้ Car Performance' : got === ks.length ? 'มีผลครบ' : 'มีผล ' + got + '/' + ks.length;
      return '<li class="' + cls + '"><i></i><span>' + esc(SYS_NAME[s] || s) + '</span><small>#' + ks.map(function (k) { return k.no; }).join(', ') + '</small><em>' + txt + '</em></li>';
    }).join('');
    var man = c.kpis.filter(function (k) { return !k.auto; }), mg = man.filter(function (k) { return R.k[k.no] && R.k[k.no].s === 'm'; }).length;
    return h + '<li class="' + (mg === man.length ? 'ok' : 'warn') + '"><i></i><span>กรอกมือ</span><small>#' + man[0].no + '–' + man[man.length - 1].no + '</small><em>กรอกแล้ว ' + mg + '/' + man.length + '</em></li></ul>';
  }

  /* ---------- กรอกผลเอง (เดือนที่เลือก + เดือนก่อนสำหรับเทียบ) ---------- */
  function parseIn(t) { t = String(t).replace(/[,%\s]/g, ''); if (t === '') return { e: 1 }; if (/^n\/?a$/i.test(t)) return { v: 'NA' }; if (/^-?\d*\.?\d+$/.test(t) && isFinite(+t)) return { v: +t }; return { bad: 1 }; }
  function renderIn(c, m, R, P) {
    var pm = mAdd(m, -1), closed = !!R.closed, pNone = pm < START, pClosed = !!P.closed || pNone;
    var man = (PV.kpim[m] && PV.kpim[m].man) || {}, pman = (PV.kpim[pm] && PV.kpim[pm].man) || {};
    if (!UI.draft || UI.draft.m !== m) UI.draft = { m: m, v: clone(man), p: clone(pman) };
    var D = UI.draft.v, Dp = UI.draft.p, lv = R.live || {}, plv = P.live || {};
    var manual = c.kpis.filter(function (k) { return !k.auto; });
    var autoMiss = c.kpis.filter(function (k) { return k.auto && ((!closed && (!lv[k.no] || man[k.no] !== undefined)) || (!pClosed && (!plv[k.no] || pman[k.no] !== undefined))); });
    function prevCell(k) {
      if (pNone) return '<span class="r mu">–</span>';
      if (pClosed || (k.auto && plv[k.no] && Dp[k.no] === undefined)) { var pv = P.k[k.no]; return '<span class="r mu" title="' + (pClosed ? 'ปิดงวดแล้ว' : 'ผลจากระบบ') + '">' + (pv && pv.v != null ? fv(k, pv.v) : 'N/A') + '</span>'; }
      var d = Dp[k.no];
      return '<input class="km-pv" inputmode="decimal" data-pv="' + k.no + '" value="' + esc(d === 'NA' ? 'N/A' : typeof d === 'number' ? String(d) : '') + '" placeholder="ว่าง" aria-label="ผล ' + esc(mShort(pm)) + ' ' + esc(k.name) + '">';
    }
    function row(k) {
      var d = D[k.no], na = d === 'NA', val = typeof d === 'number' ? String(d) : '', g = na ? null : gradeOf(k, typeof d === 'number' ? d : null);
      var sysNow = k.auto && lv[k.no] && d === undefined;
      return '<div class="km-ir"><span class="mu">' + k.no + '</span><label for="kmv' + k.no + '"><span>' + esc(k.name) + '</span><small>เกณฑ์ A ' + (k.th ? fv(k, k.th[0]) : 'รอ Baseline') + ' · ' + (k.dir > 0 ? 'สูง = ดี' : 'ต่ำ = ดี') + ' · หน่วย ' + unitTxt(k) + (sysNow ? ' · ระบบมีผล ' + fv(k, lv[k.no].v) : '') + '</small></label>' +
        '<input id="kmv' + k.no + '" inputmode="decimal" data-no="' + k.no + '" value="' + esc(na ? '' : val) + '" placeholder="' + (na ? 'N/A' : sysNow ? 'ใช้ผลจากระบบ' : k.unit === '%' ? 'เช่น 95.5' : 'ตัวเลข') + '"' + (na || closed ? ' disabled' : '') + '>' +
        '<label class="km-na"><input type="checkbox" data-na="' + k.no + '"' + (na ? ' checked' : '') + (closed ? ' disabled' : '') + '> N/A</label>' + chip(g || (na ? null : typeof d === 'number' && !k.th ? 'รอ' : null)).replace('N/A', na ? 'N/A' : '–') +
        prevCell(k) + '</div>';
    }
    var empty = manual.filter(function (k) { return D[k.no] === undefined; }).length;
    var h = closed ? '<div class="km-confirm"><div><b>' + esc(mLabel(m, 1)) + ' ปิดงวดแล้ว</b><p>แก้ผลเดือนนี้ไม่ได้ ต้องเปิดงวดก่อน (ปุ่ม "เปิดงวดเพื่อแก้ไข" ด้านบน)' + (pClosed ? '' : ' · ยังกรอกผล ' + esc(mShort(pm)) + ' ย้อนหลังได้') + '</p></div></div>' : '';
    h += '<div class="km-th"><p class="rep-note">พิมพ์ตัวเลขตามหน่วยของ KPI (% พิมพ์ 95.5) · ติ๊ก N/A = ไม่นับ เกลี่ยน้ำหนักให้ · เว้นว่างนับเป็น N/A · ยังว่าง <b class="bad">' + empty + '</b> ตัว<br>' +
      (pNone ? 'เดือนนี้เป็นเดือนแรกที่ใช้จริง ไม่มีเดือนก่อนให้เทียบ' : 'คอลัมน์ <b>' + esc(mShort(pm)) + '</b> กรอกย้อนหลังเพื่อใช้เทียบเดือนได้ (พิมพ์ N/A ได้)' + (pClosed ? ' · ' + esc(mShort(pm)) + ' ปิดงวดแล้ว แก้ไม่ได้' : '')) + '</p>' +
      (!closed && !pNone ? '<button type="button" class="btn sec" id="kmCopy">คัดลอกจาก ' + esc(mShort(pm)) + '</button>' : '') + '</div>';
    var grp = null;
    var hd = '<div class="km-ir km-ih"><span>#</span><span>KPI</span><span>' + esc(mShort(m)) + '</span><span>N/A</span><span>เกรด</span><span class="r">' + esc(mShort(pm)) + '</span></div>';
    h += '<div class="km-in">' + hd;
    manual.forEach(function (k) { if (grp !== k.dim) { grp = k.dim; h += '<div class="km-ig">' + esc(k.dim.name) + '</div>'; } h += row(k); });
    h += '</div>';
    if (autoMiss.length) {
      h += '<h3 class="km-h3">KPI จากระบบที่ยังไม่มีผล (' + esc(mShort(m)) + ' หรือ ' + esc(mShort(pm)) + ')</h3><p class="rep-note">ค่าที่กรอกใช้เฉพาะเมื่อระบบไม่มีผลของเดือนนั้น · ติ๊ก N/A เพื่อไม่นับ KPI นี้แม้ระบบจะมีผล</p><div class="km-in">' + hd;
      autoMiss.forEach(function (k) { h += row(k); });
      h += '</div>';
    }
    if (!closed || !pClosed) h += '<div class="km-save"><span class="rep-note">บันทึกลง Sheet ของ Hub (เฉพาะผู้ดูแล) · บันทึกทั้ง ' + esc([!closed ? mShort(m) : null, !pClosed ? mShort(pm) : null].filter(Boolean).join(' และ ')) + '</span><button type="button" class="btn pri" id="kmSave">บันทึกผล</button></div>';
    $('kmBody').innerHTML = h;
    var body = $('kmBody');
    [].forEach.call(body.querySelectorAll('input[data-no]'), function (inp) {
      inp.oninput = function () {
        var r = parseIn(this.value), no = +this.dataset.no;
        if (r.e) delete D[no]; else if (r.v !== undefined && r.v !== 'NA') D[no] = r.v;
        this.classList.toggle('bad', !!r.bad || r.v === 'NA');
        var k = c.kpis.filter(function (x) { return x.no === no; })[0], g = typeof D[no] === 'number' ? gradeOf(k, D[no]) : null, el = this.parentNode.querySelector('.km-g');
        if (el) el.outerHTML = chip(g).replace('N/A', '–');
      };
    });
    [].forEach.call(body.querySelectorAll('input[data-pv]'), function (inp) {
      inp.oninput = function () { var r = parseIn(this.value), no = +this.dataset.pv; if (r.e) delete Dp[no]; else if (r.v !== undefined) Dp[no] = r.v; this.classList.toggle('bad', !!r.bad); };
    });
    [].forEach.call(body.querySelectorAll('input[data-na]'), function (cb) { cb.onchange = function () { var no = +this.dataset.na; if (this.checked) D[no] = 'NA'; else delete D[no]; renderIn(c, m, R, P); }; });
    if ($('kmCopy')) $('kmCopy').onclick = function () { manual.concat(autoMiss).forEach(function (k) { if (Dp[k.no] !== undefined) D[k.no] = Dp[k.no]; }); renderIn(c, m, R, P); };
    if ($('kmSave')) $('kmSave').onclick = function () {
      var bad = body.querySelector('input.bad'); if (bad) { APP.toast('มีช่องที่ไม่ใช่ตัวเลข: KPI #' + (bad.dataset.no || bad.dataset.pv), true); bad.focus(); return; }
      function cl(o) { var x = {}; Object.keys(o).forEach(function (no) { if (o[no] === 'NA' || typeof o[no] === 'number') x[no] = o[no]; }); return x; }
      var cur = cl(D), prv = cl(Dp);
      saveKpim(function (x) {
        if (!closed) { if (x[m] && x[m].snap) throw new Error(mLabel(m) + ' ปิดงวดไปแล้วจากอีกเครื่อง'); x[m] = x[m] || {}; x[m].man = cur; }
        if (!pClosed) { if (x[pm] && x[pm].snap) throw new Error(mLabel(pm) + ' ปิดงวดไปแล้วจากอีกเครื่อง'); if (Object.keys(prv).length || x[pm]) { x[pm] = x[pm] || {}; x[pm].man = prv; } }
        return x;
      }, 'บันทึกผลแล้ว').then(function (ok) { if (ok !== false) { UI.draft = null; delete LIVE[pm]; setTab('ov'); } });
    };
  }

  /* ---------- ส่งออก: 3 แบบภาพ (Neon / A · Clean Light / B · Navy Flat) + อินโฟกราฟิก 16:9 + PowerPoint + LINE ----------
     ใช้ฟอนต์/โลโก้/ตัวแปลงภาพของศูนย์รายงาน (HUB_REPORT._x) · ภาพเป็น SVG 1920×1080 ฝังฟอนต์ Prompt (ไม่ใช้ html2canvas) */
  var EXL = (function () { try { return JSON.parse(localStorage.getItem('nimex-kpim-ex')) || {}; } catch (e) { return {}; } })();
  EXL.theme = EXL.theme || 'light'; EXL.pick = EXL.pick || { sum: 1, t1: 1, t2: 1, tr: 1, ig: 1 };
  function exSave() { try { localStorage.setItem('nimex-kpim-ex', JSON.stringify(EXL)); } catch (e) {} }
  var EX_LIST = [['sum', 'สรุปภาพรวม'], ['t1', 'ตาราง KPI · ส่วนงานบริหารจัดการรถกระจาย'], ['t2', 'ตาราง KPI · ส่วนงานสนับสนุนยานยนต์'], ['tr', 'แนวโน้ม + KPI ไม่ผ่าน'], ['ig', 'อินโฟกราฟิก 16:9']];
  var TH_NAME = { neon: 'Neon', light: 'A · Clean Light', navy: 'B · Navy Flat' };
  function X() { return (window.HUB_REPORT || {})._x; }
  function pal(th) {
    var o = (X() && X().themes[th]) || {};
    return { th: th, bg: o.BGC || '#fff', panel: th === 'neon' ? 'rgba(8,24,64,.82)' : o.PANEL, stroke: th === 'neon' ? '#38c8ff' : th === 'light' ? '#d9e0eb' : '#1d3a6e', sop: th === 'neon' ? 0.55 : 1,
      ink: o.INK || (th === 'light' ? '#0d1626' : '#ffffff'), mut: o.MUT, gold: o.YEL, title: th === 'neon' ? '#ffc20e' : o.TITLEC, bar: o.BAR0, bar1: o.BAR1, good: o.GREEN, bad: o.RED, trk: o.TRK10 || 'rgba(255,255,255,.12)', soft: o.SOFT2, cy: o.CY };
  }
  function xe(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function tx(x, y, s, size, w, fill, anchor, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + (w || 400) + '" fill="' + fill + '" text-anchor="' + (anchor || 'start') + '"' + (extra ? ' ' + extra : '') + '>' + xe(s) + '</text>'; }
  function fitS(s, size, w) { s = String(s); var max = Math.floor(w / (size * 0.56)); return vlen(s) > max ? s.slice(0, cut(s, Math.max(1, max - 1))) + '…' : s; }
  var THC = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  function vlen(s) { return String(s).replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length; }   /* ความยาวที่เห็น (ไม่นับสระบน/ล่าง วรรณยุกต์) */
  function cut(s, max) { var i = 0, v = 0; while (i < s.length && (v < max || THC.test(s[i]))) { if (!THC.test(s[i])) v++; i++; } while (i < s.length && THC.test(s[i])) i++; return i; }
  function wrapT(s, size, w, n) {
    var max = Math.max(1, Math.floor(w / (size * 0.56))), out = [], rest = String(s);
    while (rest.length && out.length < n) {
      if (vlen(rest) <= max) { out.push(rest); rest = ''; break; }
      var i = cut(rest, max), sp = rest.lastIndexOf(' ', i); if (sp > 0) i = sp;
      out.push(rest.slice(0, i).trim()); rest = rest.slice(i).trim();
    }
    if (rest.length && out.length) out[out.length - 1] = out[out.length - 1].slice(0, cut(out[out.length - 1], Math.max(1, max - 1))) + '…';
    return out;
  }
  function wrapS(s, size, w, n) { return wrapT(s, size, w, n); }
  function wrapS_old(s, size, w, n) { var max = Math.floor(w / (size * 0.56)), out = [], words = String(s).split(' '), line = ''; words.forEach(function (wd) { var t = line ? line + ' ' + wd : wd; if (t.length > max && line) { out.push(line); line = wd; } else line = t; }); if (line) out.push(line); out = out.reduce(function (a, l) { while (l.length > max) { a.push(l.slice(0, max)); l = l.slice(max); } a.push(l); return a; }, []); if (out.length > n) { out = out.slice(0, n); out[n - 1] = fitS(out[n - 1] + '…', size, w); } return out; }
  function pnl(P, x, y, w, h, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 18) + '" fill="' + P.panel + '" stroke="' + P.stroke + '" stroke-opacity="' + P.sop + '" stroke-width="1.5"/>'; }
  function svgHead(P, A, W, H) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><style>' + A.css + ' text{font-family:Prompt,sans-serif}</style></defs>';
    s += '<rect width="' + W + '" height="' + H + '" fill="' + P.bg + '"/>';
    if (P.th === 'neon') s += '<image href="' + A.bg + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice" opacity=".45"/><rect width="' + W + '" height="' + H + '" fill="#040b22" opacity=".62"/>';
    return s;
  }
  function svgTop(P, A, W, title, sub, m, R) {
    var s = (P.th === 'light' ? '<rect x="0" y="0" width="' + W + '" height="120" fill="#f5f7fb"/>' : '') +
      '<rect x="40" y="20" width="128" height="80" rx="12" fill="#fff"/><image href="' + A.logo + '" x="48" y="24" width="112" height="72" preserveAspectRatio="xMidYMid meet"/>' +
      '<rect x="196" y="28" width="6" height="64" rx="3" fill="' + P.gold + '"/>' + tx(220, 66, fitS(title, 40, W - 220 - 620), 40, 800, P.title) + tx(220, 98, fitS(sub, 20, W - 220 - 620), 20, 500, P.mut);
    var bx = W - 40 - 560;
    s += '<rect x="' + bx + '" y="18" width="560" height="86" rx="14" fill="' + (P.th === 'light' ? '#fff' : P.panel) + '" stroke="' + (P.th === 'light' ? '#0b2a5b' : P.gold) + '" stroke-opacity="' + (P.th === 'navy' ? 0 : 0.8) + '" stroke-width="2"/>' +
      '<rect x="' + (bx + 14) + '" y="30" width="118" height="30" rx="15" fill="' + (P.th === 'light' ? '#0b2a5b' : P.gold) + '"/>' + tx(bx + 73, 51, 'MONTHLY', 16, 800, P.th === 'light' ? '#fff' : '#040b22', 'middle') +
      tx(bx + 546, 56, mLabel(m, 1), 28, 800, P.ink, 'end') + tx(bx + 14, 92, mAdd(m, -1) < START ? 'เดือนแรกที่ใช้จริง' : 'เทียบ ' + mLabel(mAdd(m, -1), 1), 18, 500, P.mut) + tx(bx + 546, 92, R.closed ? 'ปิดงวดแล้ว ' + R.closed : 'ยังไม่ปิดงวด', 18, 600, R.closed ? P.gold : P.mut, 'end');
    return s + '<rect x="0" y="120" width="' + W + '" height="4" fill="' + P.gold + '"/>';
  }
  function svgFoot(P, W, H, note) { return tx(40, H - 22, fitS(note, 16, W - 420), 16, 400, P.mut) + tx(W - 40, H - 22, 'Fleet Planning', 28, 800, P.gold, 'end', 'font-style="italic"'); }
  function gchip(x, y, g, size) { size = size || 30; var c = GC[g] || '#8a96a8'; return '<rect x="' + x + '" y="' + (y - size * 0.8) + '" width="' + size * 1.15 + '" height="' + size + '" rx="' + size * 0.22 + '" fill="' + c + '"/>' + tx(x + size * 0.575, y - size * 0.1, g || '–', size * 0.62, 800, '#fff', 'middle'); }
  function dlt(P, d, dec, unit) { if (d == null) return { t: 'ไม่มีเดือนก่อน', c: P.mut }; if (Math.abs(d) < 1e-9) return { t: 'ทรงตัว', c: P.mut }; return { t: (d > 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(dec == null ? 2 : dec) + (unit || ''), c: d > 0 ? P.good : P.bad }; }
  function ring(P, cx, cy, r, v, sw) { var C = 2 * Math.PI * r; return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + P.trk + '" stroke-width="' + sw + '"/>' + (v != null ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + P.gold + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + (v / 4 * C).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' : ''); }
  function dimsOf(c) { return c.groups.filter(function (g) { return g.kpis; }); }
  function unitsOf(c) { var o = []; c.tree.forEach(function (s) { s.kids.forEach(function (u) { o.push(u); }); }); return o; }
  function cnts(c, R) { var n = { A: 0, B: 0, C: 0, D: 0, F: 0 }, a = 0, m = 0, na = 0, e = 0; c.kpis.forEach(function (k) { var x = R.k[k.no]; if (!x) return; if (x.g) n[x.g]++; if (x.s === 'a') a++; else if (x.s === 'e') { a++; e++; } else if (x.s === 'm') m++; else na++; }); n.have = n.A + n.B + n.C + n.D + n.F; n.auto = a; n.man = m; n.na = na; n.est = e; return n; }
  function worst(c, R, n) { return c.kpis.filter(function (k) { var x = R.k[k.no]; return x && x.g && (x.g === 'F' || x.g === 'D'); }).sort(function (a, b) { var ga = R.k[a.no].p, gb = R.k[b.no].p; return ga - gb || R.k[b.no].ew - R.k[a.no].ew; }).slice(0, n); }
  var NOTE = 'คะแนน A=4 B=3 C=2 D=1 F=0 · N/A ไม่นับ เกลี่ยน้ำหนักทีละชั้น ด้าน → หน่วยงาน → ส่วนงาน · KPI Fleet Planning v3';

  function svgSum(P, A, c, m, R, Pp) {
    var W = 1920, H = 1080, s = svgHead(P, A, W, H) + svgTop(P, A, W, 'KPI Monthly · แผนก Fleet Planning', 'สรุปภาพรวม', m, R), n = cnts(c, R);
    var t = R.t, d = dlt(P, t != null && Pp.t != null ? t - Pp.t : null);
    s += pnl(P, 40, 150, 700, 470) + ring(P, 210, 330, 120, t, 26) + tx(210, 335, t == null ? 'N/A' : t.toFixed(2), 64, 800, P.ink, 'middle') + tx(210, 375, 'เต็ม 4', 22, 500, P.mut, 'middle');
    s += tx(370, 215, 'คะแนนรวมแผนก', 24, 600, P.mut) + (R.gd ? gchip(370, 300, R.gd, 70) : '') + tx(R.gd ? 470 : 370, 290, t == null ? 'N/A' : (t / 4 * 100).toFixed(2) + '%', 64, 800, P.ink) +
      tx(370, 350, d.t + ' จาก ' + mShort(mAdd(m, -1)), 26, 700, d.c) + tx(370, 392, 'เป้าหมาย ' + c.target.toFixed(2) + (t != null ? (t >= c.target ? ' · ถึงเป้า' : ' · ต่ำกว่าเป้า ' + (c.target - t).toFixed(2)) : ''), 22, 500, t != null && t < c.target ? P.bad : P.mut) +
      tx(80, 520, 'KPI ที่มีผล ' + n.have + '/' + c.kpis.length + ' · N/A (ไม่นับ) ' + (c.kpis.length - n.have), 22, 500, P.ink);
    var gx = 80, gw = 620; 'ABCDF'.split('').forEach(function (g) { if (!n[g]) return; var w = n[g] / Math.max(1, n.have) * gw; s += '<rect x="' + gx + '" y="548" width="' + w + '" height="40" fill="' + GC[g] + '"/>' + (w > 50 ? tx(gx + w / 2, 576, g + ' ' + n[g], 20, 700, '#fff', 'middle') : ''); gx += w; });
    unitsOf(c).forEach(function (u, i) {
      var x = 770 + (i % 2) * 565, y = 150 + Math.floor(i / 2) * 240, v = R.g[u.id], pv = Pp.g[u.id], dd = dlt(P, v != null && pv != null ? v - pv : null), ks = c.kpis.filter(function (k) { return k.unitG === u; }), hv = ks.filter(function (k) { return R.k[k.no] && R.k[k.no].g; }).length;
      s += pnl(P, x, y, 545, 220) + tx(x + 28, y + 42, u.sec.name, 18, 600, P.gold) + tx(x + 28, y + 80, fitS(u.name, 26, 490), 26, 700, P.ink) +
        tx(x + 28, y + 150, v == null ? 'N/A' : v.toFixed(2), 56, 800, P.ink) + tx(x + 175, y + 150, '/ 4' + (v != null ? ' · ' + (v / 4 * 100).toFixed(2) + '%' : ''), 22, 500, P.mut) + tx(x + 517, y + 150, dd.t, 22, 700, dd.c, 'end') +
        '<rect x="' + (x + 28) + '" y="' + (y + 168) + '" width="489" height="10" rx="5" fill="' + P.trk + '"/>' + (v != null ? '<rect x="' + (x + 28) + '" y="' + (y + 168) + '" width="' + (489 * v / 4) + '" height="10" rx="5" fill="' + P.bar + '"/>' : '') +
        tx(x + 28, y + 205, 'มีผล ' + hv + '/' + ks.length + ' KPI · น้ำหนักในแผนก ' + (u.sec.w * u.w * 100).toFixed(2) + '%', 18, 400, P.mut);
    });
    s += tx(40, 668, c.groups.filter(function (g) { return g.kpis; }).length + ' ด้าน', 26, 700, P.ink);
    dimsOf(c).forEach(function (dm, i) {
      var cols = 6, w = (W - 80 - (cols - 1) * 14) / cols, x = 40 + (i % cols) * (w + 14), y = 690 + Math.floor(i / cols) * 156, v = R.g[dm.id];
      var bg = v == null ? P.trk : v >= 3.5 ? '#123f8c' : v >= 2.5 ? '#6e93d6' : v >= 1.5 ? '#d4a72c' : '#b8334a', fg = v == null ? P.mut : '#fff';
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="142" rx="16" fill="' + bg + '"/>';
      var nm = dm.name.replace(/^ด้าน/, ''), fz = vlen(nm) * 22 * 0.56 > w - 36 ? 19 : 22;
      wrapS(nm, fz, w - 36, 2).forEach(function (l, j) { s += tx(x + 18, y + 38 + j * 28, l, fz, 600, fg); });
      s += tx(x + 18, y + 124, v == null ? 'N/A' : v.toFixed(2), 40, 800, fg) + tx(x + w - 18, y + 124, fitS(dm.unit.name.replace('หน่วยงาน', ''), 15, w - 130), 15, 500, fg, 'end', 'opacity=".85"');
    });
    return s + svgFoot(P, W, H, NOTE) + '</svg>';
  }
  function svgTable(P, A, c, m, R, Pp, sec) {
    var W = 1920, H = 1080, s = svgHead(P, A, W, H) + svgTop(P, A, W, 'KPI Monthly · ' + sec.name, 'ตาราง KPI · คะแนนส่วนงาน ' + f2(R.g[sec.id]) + ' / 4', m, R);
    var rows = []; sec.kids.forEach(function (u) { u.kids.forEach(function (d) { rows.push({ d: d }); d.kpis.forEach(function (k) { rows.push({ k: k }); }); }); });
    var y0 = 150, rh = Math.min(40, (H - 70 - y0 - 46) / rows.length), cols = [[56, '#', 'start'], [110, 'KPI', 'start'], [1200, 'ผล', 'end'], [1400, 'เกณฑ์ A', 'end'], [1470, 'เกรด', 'start'], [1720, 'เทียบ ' + mShort(mAdd(m, -1)), 'end'], [1864, 'น้ำหนัก', 'end']];
    if (P.th === 'neon') s += '<rect x="40" y="' + y0 + '" width="' + (W - 80) + '" height="' + (H - 70 - y0) + '" rx="12" fill="#040b22" fill-opacity=".72"/>';
    s += '<rect x="40" y="' + y0 + '" width="' + (W - 80) + '" height="46" rx="10" fill="' + (P.th === 'light' ? '#0b2a5b' : P.gold) + '"/>';
    cols.forEach(function (cl) { s += tx(cl[0], y0 + 31, cl[1], 19, 700, P.th === 'light' ? '#fff' : '#040b22', cl[2]); });
    var fs = Math.min(20, rh * 0.56), y = y0 + 46;
    rows.forEach(function (r, i) {
      if (r.d) { s += '<rect x="40" y="' + y + '" width="' + (W - 80) + '" height="' + rh + '" fill="' + P.trk + '"/>' + tx(56, y + rh * 0.68, r.d.name + ' · ' + r.d.unit.name + ' · คะแนนด้าน ' + f2(R.g[r.d.id]), fs, 700, P.ink); y += rh; return; }
      var k = r.k, x = R.k[k.no], pv = Pp.k[k.no] || {}, dt = dTxt(k, x.v, pv.v);
      var yy = y + rh * 0.68, col = x.g ? P.ink : P.mut;
      s += '<line x1="40" x2="' + (W - 40) + '" y1="' + (y + rh) + '" y2="' + (y + rh) + '" stroke="' + P.trk + '"/>' +
        tx(56, yy, k.no, fs, 500, P.mut) + tx(110, yy, fitS(k.name, fs, 960), fs, 500, col) + tx(1200, yy, fv(k, x.v), fs, 700, col, 'end') + tx(1400, yy, k.th ? fv(k, k.th[0]) : 'รอ', fs, 400, P.mut, 'end') +
        (x.g ? '<rect x="1470" y="' + (y + rh * 0.14) + '" width="' + rh * 1.1 + '" height="' + rh * 0.72 + '" rx="6" fill="' + GC[x.g] + '"/>' + tx(1470 + rh * 0.55, yy, x.g, fs, 800, '#fff', 'middle') : tx(1470, yy, 'N/A', fs, 500, P.mut)) +
        tx(1720, yy, dt.t, fs, 600, dt.c === 'up' ? P.good : dt.c === 'dn' ? P.bad : P.mut, 'end') + tx(1864, yy, x.g ? (x.ew * 100).toFixed(2) + '%' : '–', fs, 400, P.mut, 'end');
      y += rh;
    });
    return s + svgFoot(P, W, H, NOTE + ' · น้ำหนัก = น้ำหนักจริงในแผนกหลังตัด N/A') + '</svg>';
  }
  function hcol(P, v) { return v == null ? P.trk : v >= 3.5 ? '#123f8c' : v >= 2.5 ? '#6e93d6' : v >= 1.5 ? '#d4a72c' : '#b8334a'; }
  /* ตารางสี 11 ด้าน × เดือน (+ แถวรวมแผนก) แทนกราฟคะแนนแผนกรายเดือน */
  function heatSvg(P, x, y, w, h, c, tr, fs) {
    var ds = dimsSorted(c, tr), rows = ds.length + 1, lw = Math.min(300, w * 0.36), hh = fs * 1.9, rh = (h - hh) / rows, cw = (w - lw) / Math.max(1, tr.length), s = '';
    tr.forEach(function (p, j) { s += tx(x + lw + cw * j + cw / 2, y + hh * 0.7, mShort(p.m) + (p.closed ? '' : '*'), fs, 700, P.mut, 'middle'); });
    ds.concat([null]).forEach(function (d, i) {
      var yy = y + hh + i * rh, tot = !d;
      s += tx(x + 6, yy + rh * 0.64, fitS(tot ? 'รวมแผนก' : d.name.replace(/^ด้าน/, ''), fs, lw - 14), fs, tot ? 800 : 500, P.ink);
      tr.forEach(function (p, j) {
        var v = tot ? p.t : (p.g || {})[d.id], cx = x + lw + cw * j;
        s += '<rect x="' + (cx + 3) + '" y="' + (yy + 3) + '" width="' + (cw - 6) + '" height="' + (rh - 6) + '" rx="6" fill="' + hcol(P, v) + '"/>' +
          tx(cx + cw / 2, yy + rh * 0.64, v == null ? 'N/A' : v.toFixed(2) + (tot && p.gd ? ' ' + p.gd : ''), fs, tot ? 800 : 700, v == null ? P.mut : '#fff', 'middle');
      });
      if (tot) s += '<line x1="' + x + '" x2="' + (x + w) + '" y1="' + (yy + 1) + '" y2="' + (yy + 1) + '" stroke="' + P.gold + '" stroke-width="2"/>';
    });
    return s;
  }
  function trendChart(P, x, y, w, h, c, tr, fs) {
    fs = fs || 20; var x0 = x + 60, x1 = x + w - 30, yb = y + h - 50, yt = y + 20, Y = function (v) { return yb - Math.max(0, Math.min(4, v)) / 4 * (yb - yt); }, s = '';
    [0, 1, 2, 3, 4].forEach(function (g) { s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="' + P.trk + '"/>' + tx(x0 - 14, Y(g) + 6, g, fs * 0.8, 500, P.mut, 'end'); });
    s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(c.target) + '" y2="' + Y(c.target) + '" stroke="' + P.gold + '" stroke-width="2.5" stroke-dasharray="10 8"/>' + tx(x0 + 8, Y(c.target) - 10, 'เป้าหมาย ' + c.target.toFixed(2), fs * 0.8, 600, P.gold);
    var pts = tr.map(function (p, i) { return { x: x0 + 30 + i * (x1 - x0 - 60) / Math.max(1, tr.length - 1), p: p }; });
    var line = pts.filter(function (q) { return q.p.t != null; }).map(function (q) { return q.x.toFixed(1) + ',' + Y(q.p.t).toFixed(1); }).join(' ');
    if (line) s += '<polyline points="' + line + '" fill="none" stroke="' + P.bar + '" stroke-width="5"/>';
    pts.forEach(function (q) {
      s += tx(q.x, yb + 36, mShort(q.p.m), fs * 0.85, 500, P.mut, 'middle');
      if (q.p.t == null) return;
      s += '<circle cx="' + q.x + '" cy="' + Y(q.p.t) + '" r="9" fill="' + (q.p.closed ? P.bar : P.bg) + '" stroke="' + P.bar + '" stroke-width="4"/>' + tx(q.x, Y(q.p.t) - 20, q.p.t.toFixed(2), fs, 700, P.ink, 'middle');
    });
    return s;
  }
  function svgTrend(P, A, c, m, R, Pp, tr) {
    var W = 1920, H = 1080, s = svgHead(P, A, W, H) + svgTop(P, A, W, 'KPI Monthly · 11 ด้านรายเดือนและ KPI ที่ไม่ผ่าน', 'คะแนน 11 ด้านรายเดือน · KPI เกรด F และ D', m, R);
    s += pnl(P, 40, 150, 900, 830) + tx(72, 200, 'คะแนน 11 ด้านรายเดือน (เต็ม 4)', 28, 700, P.ink) + tx(72, 234, 'ตั้งแต่ ' + mLabel(START) + ' · เรียงตามคะแนน ' + mShort(m) + ' ดี → แย่ · N/A ล่างสุด · * = ยังไม่ปิดงวด', 18, 400, P.mut) + heatSvg(P, 64, 252, 852, 704, c, tr, 20);
    var bad = c.kpis.filter(function (k) { var x = R.k[k.no]; return x && (x.g === 'F' || x.g === 'D'); }).sort(function (a, b) { return R.k[a.no].p - R.k[b.no].p || a.no - b.no; });
    s += pnl(P, 970, 150, 910, 830) + tx(1002, 200, 'KPI ที่ไม่ผ่าน (F) และเกือบไม่ผ่าน (D) · ' + bad.length + ' ตัว', 28, 700, P.ink);
    var rh = Math.min(64, 740 / Math.max(1, bad.length)), y = 230;
    if (!bad.length) s += tx(1002, 280, 'ไม่มี KPI เกรด D หรือ F ในเดือนนี้', 24, 500, P.mut);
    bad.forEach(function (k) {
      var x = R.k[k.no], pv = Pp.k[k.no] || {}, dt = dTxt(k, x.v, pv.v), fz = Math.min(22, rh * 0.36);
      s += gchip(1002, y + rh * 0.62, x.g, Math.min(40, rh * 0.62)) + tx(1062, y + rh * 0.45, fitS(k.no + '  ' + k.name, fz, 560), fz, 600, P.ink) + tx(1062, y + rh * 0.45 + fz * 1.2, fitS(k.dim.name, fz * 0.8, 560), fz * 0.8, 400, P.mut) +
        tx(1740, y + rh * 0.5, fv(k, x.v), fz * 1.1, 800, P.ink, 'end') + tx(1740, y + rh * 0.5 + fz * 1.2, 'เกณฑ์ A ' + (k.th ? fv(k, k.th[0]) : 'รอ'), fz * 0.75, 400, P.mut, 'end') +
        tx(1860, y + rh * 0.5, dt.t, fz * 0.85, 700, dt.c === 'up' ? P.good : dt.c === 'dn' ? P.bad : P.mut, 'end') + '<line x1="1002" x2="1860" y1="' + (y + rh) + '" y2="' + (y + rh) + '" stroke="' + P.trk + '"/>';
      y += rh;
    });
    return s + svgFoot(P, W, H, NOTE) + '</svg>';
  }
  /* อินโฟกราฟิก 16:9 ตามสกิล: แถบหัว 120 → การ์ด KPI → กราฟ 2×2 → หมายเหตุสูตร */
  function svgInfo(P, A, c, m, R, Pp, tr) {
    var W = 1920, H = 1080, s = svgHead(P, A, W, H) + svgTop(P, A, W, 'KPI แผนก Fleet Planning', 'อินโฟกราฟิกประจำเดือน', m, R), n = cnts(c, R);
    var cards = [
      { l: 'คะแนนรวมแผนก', v: f2(R.t), u: '/ 4', g: R.gd, d: dlt(P, R.t != null && Pp.t != null ? R.t - Pp.t : null) },
      { l: c.tree[0].name, v: f2(R.g[c.tree[0].id]), u: '/ 4', d: dlt(P, R.g[c.tree[0].id] != null && Pp.g[c.tree[0].id] != null ? R.g[c.tree[0].id] - Pp.g[c.tree[0].id] : null) },
      { l: c.tree[1].name, v: f2(R.g[c.tree[1].id]), u: '/ 4', d: dlt(P, R.g[c.tree[1].id] != null && Pp.g[c.tree[1].id] != null ? R.g[c.tree[1].id] - Pp.g[c.tree[1].id] : null) },
      { l: 'KPI ที่มีผล', v: String(n.have), u: '/ ' + c.kpis.length, sub: 'N/A ' + (c.kpis.length - n.have) + ' ตัว ไม่นับในคะแนน' },
      { l: 'ไม่ผ่านเกณฑ์ (F)', v: String(n.F), u: 'ตัว', sub: 'เกือบไม่ผ่าน (D) ' + n.D + ' ตัว', bad: n.F > 0 }];
    var cw = (W - 80 - 4 * 16) / 5;
    cards.forEach(function (cd, i) {
      var x = 40 + i * (cw + 16), y = 144;
      s += pnl(P, x, y, cw, 150) + '<rect x="' + x + '" y="' + y + '" width="' + cw + '" height="6" rx="3" fill="' + P.gold + '"/>' + tx(x + 22, y + 42, fitS(cd.l, 19, cw - 44), 19, 600, P.mut) +
        tx(x + 22, y + 98, cd.v, 50, 800, cd.bad ? P.bad : P.ink) + tx(x + 30 + cd.v.length * 30, y + 98, cd.u, 22, 500, P.mut) + (cd.g ? gchip(x + cw - 74, y + 98, cd.g, 50) : '') +
        (cd.d ? tx(x + 22, y + 134, (mAdd(m, -1) < START ? 'เดือนแรกที่ใช้จริง' : cd.d.t + ' จาก ' + mShort(mAdd(m, -1))), 19, 700, mAdd(m, -1) < START ? P.mut : cd.d.c) : tx(x + 22, y + 134, fitS(cd.sub, 18, cw - 44), 18, 500, P.mut));
    });
    var gx = [40, 972], gy = [310, 626], gw = 908, gh = 300, gh2 = 404;
    /* (1) คะแนนรายหน่วยงาน */
    s += pnl(P, gx[0], gy[0], gw, gh) + tx(gx[0] + 26, gy[0] + 40, 'คะแนนรายหน่วยงาน (เต็ม 4)', 24, 700, P.ink);
    unitsOf(c).forEach(function (u, i) {
      var y = gy[0] + 80 + i * 56, v = R.g[u.id], pv = Pp.g[u.id], bw = 400, dd = dlt(P, v != null && pv != null ? v - pv : null);
      s += tx(gx[0] + 26, y + 22, fitS(u.name.replace('หน่วยงาน', ''), 19, 300), 19, 500, P.ink) + '<rect x="' + (gx[0] + 330) + '" y="' + (y + 2) + '" width="' + bw + '" height="28" rx="6" fill="' + P.trk + '"/>' +
        (v != null ? '<rect x="' + (gx[0] + 330) + '" y="' + (y + 2) + '" width="' + bw * v / 4 + '" height="28" rx="6" fill="' + P.bar + '"/>' : '') + tx(gx[0] + 330 + bw + 14, y + 24, v == null ? 'N/A' : v.toFixed(2), 20, 800, P.ink) +
        tx(gx[0] + gw - 22, y + 24, dd.t === 'ไม่มีเดือนก่อน' ? '' : dd.t, 17, 700, dd.c, 'end');
    });
    s += '<line x1="' + (gx[0] + 330 + 400 * c.target / 4) + '" x2="' + (gx[0] + 330 + 400 * c.target / 4) + '" y1="' + (gy[0] + 72) + '" y2="' + (gy[0] + 300) + '" stroke="' + P.gold + '" stroke-width="2" stroke-dasharray="6 5"/>';
    /* (2) 11 ด้าน */
    s += pnl(P, gx[1], gy[0], gw, gh) + tx(gx[1] + 26, gy[0] + 40, '11 ด้าน (เต็ม 4) · เส้นประ = เป้าหมาย ' + c.target.toFixed(2), 24, 700, P.ink);
    var ds = dimsOf(c), bw2 = (gw - 60) / ds.length;
    ds.forEach(function (dm, i) {
      var v = R.g[dm.id], x = gx[1] + 30 + i * bw2, hb = 170, yb = gy[0] + 250, bh = v == null ? 0 : hb * v / 4, col = v == null ? P.trk : v >= 3.5 ? '#123f8c' : v >= 2.5 ? '#6e93d6' : v >= 1.5 ? '#d4a72c' : '#b8334a';
      s += '<rect x="' + (x + 8) + '" y="' + (yb - hb) + '" width="' + (bw2 - 16) + '" height="' + hb + '" rx="6" fill="' + P.trk + '"/>' + (bh ? '<rect x="' + (x + 8) + '" y="' + (yb - bh) + '" width="' + (bw2 - 16) + '" height="' + bh + '" rx="6" fill="' + col + '"/>' : '') +
        tx(x + bw2 / 2, yb - bh - 8, v == null ? 'N/A' : v.toFixed(2), 15, 700, P.ink, 'middle');
      wrapS(dm.name.replace(/^ด้าน/, ''), 13, bw2 - 4, 2).forEach(function (l, j) { s += tx(x + bw2 / 2, yb + 22 + j * 16, l, 13, 500, P.mut, 'middle'); });
    });
    s += '<line x1="' + (gx[1] + 30) + '" x2="' + (gx[1] + gw - 30) + '" y1="' + (gy[0] + 250 - 170 * c.target / 4) + '" y2="' + (gy[0] + 250 - 170 * c.target / 4) + '" stroke="' + P.gold + '" stroke-width="2" stroke-dasharray="6 5"/>';
    /* (3) สัดส่วนเกรด + แย่สุด 3 */
    s += pnl(P, gx[0], gy[1], gw, gh2) + tx(gx[0] + 26, gy[1] + 40, 'สัดส่วนเกรด KPI ที่มีผล · แย่สุด 3 อันดับ', 24, 700, P.ink);
    var cx = gx[0] + 170, cy = gy[1] + 200, rr = 100, a0 = -Math.PI / 2;
    'ABCDF'.split('').forEach(function (g) {
      if (!n[g]) return; var a1 = a0 + n[g] / Math.max(1, n.have) * 2 * Math.PI, big = a1 - a0 > Math.PI ? 1 : 0;
      if (n[g] === n.have) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + rr + '" fill="none" stroke="' + GC[g] + '" stroke-width="36"/>';
      else s += '<path d="M' + (cx + rr * Math.cos(a0)).toFixed(1) + ' ' + (cy + rr * Math.sin(a0)).toFixed(1) + ' A' + rr + ' ' + rr + ' 0 ' + big + ' 1 ' + (cx + rr * Math.cos(a1)).toFixed(1) + ' ' + (cy + rr * Math.sin(a1)).toFixed(1) + '" fill="none" stroke="' + GC[g] + '" stroke-width="36"/>';
      a0 = a1;
    });
    s += tx(cx, cy + 4, n.have, 40, 800, P.ink, 'middle') + tx(cx, cy + 32, 'KPI', 18, 500, P.mut, 'middle');
    'ABCDF'.split('').forEach(function (g, i) { s += '<rect x="' + (gx[0] + 30 + i * 58) + '" y="' + (gy[1] + 358) + '" width="14" height="14" rx="3" fill="' + GC[g] + '"/>' + tx(gx[0] + 50 + i * 58, gy[1] + 371, g + ' ' + n[g], 15, 600, P.ink); });
    var wk = worst(c, R, 3);
    if (!wk.length) s += tx(gx[0] + 330, gy[1] + 120, 'ไม่มี KPI เกรด D หรือ F', 22, 500, P.mut);
    wk.forEach(function (k, i) {
      var x = R.k[k.no], y = gy[1] + 90 + i * 100;
      s += gchip(gx[0] + 330, y + 40, x.g, 44) + tx(gx[0] + 392, y + 22, fitS(k.no + '  ' + k.name, 19, 480), 19, 600, P.ink) + tx(gx[0] + 392, y + 50, fv(k, x.v) + ' · เกณฑ์ A ' + (k.th ? fv(k, k.th[0]) : 'รอ'), 17, 500, P.mut);
    });
    /* (4) แนวโน้ม */
    s += pnl(P, gx[1], gy[1], gw, gh2) + tx(gx[1] + 26, gy[1] + 40, 'คะแนน 11 ด้านรายเดือน (เต็ม 4) · * = ยังไม่ปิดงวด', 24, 700, P.ink) + heatSvg(P, gx[1] + 20, gy[1] + 52, gw - 40, gh2 - 66, c, tr, 15);
    return s + svgFoot(P, W, H, NOTE + ' · ผลต่าง: น้ำเงิน = ดีขึ้น แดง = แย่ลง') + '</svg>';
  }
  function slidesOf(th, A, c, m, R, Pp, tr, pick) {
    var P = pal(th), o = [];
    if (pick.sum) o.push({ id: 'sum', t: 'สรุปภาพรวม', svg: svgSum(P, A, c, m, R, Pp) });
    if (pick.t1) o.push({ id: 't1', t: 'ตาราง KPI 1', svg: svgTable(P, A, c, m, R, Pp, c.tree[0]), sec: c.tree[0] });
    if (pick.t2) o.push({ id: 't2', t: 'ตาราง KPI 2', svg: svgTable(P, A, c, m, R, Pp, c.tree[1]), sec: c.tree[1] });
    if (pick.tr) o.push({ id: 'tr', t: 'แนวโน้ม', svg: svgTrend(P, A, c, m, R, Pp, tr) });
    if (pick.ig) o.push({ id: 'ig', t: 'อินโฟกราฟิก', svg: svgInfo(P, A, c, m, R, Pp, tr) });
    return o;
  }
  function lineText(c, m, R, Pp) {
    var n = cnts(c, R), d = R.t != null && Pp.t != null ? R.t - Pp.t : null, L = [];
    L.push('📊 KPI แผนก Fleet Planning · ' + mLabel(m, 1) + (R.closed ? ' (ปิดงวดแล้ว)' : ' (ยังไม่ปิดงวด)'));
    L.push('🏁 คะแนนรวม ' + f2(R.t) + '/4' + (R.gd ? ' เกรด ' + R.gd : '') + (d == null ? '' : ' ' + (d >= 0 ? '🟢▲' : '🔴▼') + Math.abs(d).toFixed(2) + ' จาก ' + mShort(mAdd(m, -1))) + ' · เป้า ' + c.target.toFixed(2));
    unitsOf(c).forEach(function (u) { L.push('▸ ' + u.name + ' ' + f2(R.g[u.id])); });
    L.push('✅ มีผล ' + n.have + '/' + c.kpis.length + ' · A ' + n.A + ' · B ' + n.B + ' · C ' + n.C + ' · D ' + n.D + ' · F ' + n.F);
    var wk = worst(c, R, 5); if (wk.length) { L.push('⚠️ ต้องเร่งแก้'); wk.forEach(function (k) { var x = R.k[k.no]; L.push((x.g === 'F' ? '🔴 ' : '🟠 ') + k.no + ' ' + k.name + ' ' + fv(k, x.v) + ' (เกณฑ์ A ' + (k.th ? fv(k, k.th[0]) : 'รอ') + ')'); }); }
    return L.join('\n');
  }
  function tagOf(m) { return m.replace('-', ''); }
  function renderEx(c, m, R, Pp, tr) {
    var h = '<div class="km-th"><div><h3 class="km-h3">ส่งออก ' + esc(mLabel(m, 1)) + '</h3><p class="rep-note">ภาพ 1920×1080 ฝังฟอนต์ Prompt · ' + (R.closed ? 'ใช้ตัวเลขที่ปิดงวดแล้ว' : 'ยังไม่ปิดงวด ตัวเลขอาจเปลี่ยนถ้ามีข้อมูลเพิ่ม') + '</p></div>' +
      '<div class="seg" role="group" aria-label="แบบภาพ">' + ['neon', 'light', 'navy'].map(function (t) { return '<button type="button" data-th="' + t + '"' + (EXL.theme === t ? ' class="on"' : '') + '>' + TH_NAME[t] + '</button>'; }).join('') + '</div></div>' +
      '<div class="km-exl">' + EX_LIST.map(function (x) { return '<label><input type="checkbox" data-pk="' + x[0] + '"' + (EXL.pick[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div>' +
      '<div class="km-save" style="justify-content:flex-start"><button type="button" class="btn pri" id="kmPng">ดาวน์โหลดภาพ PNG</button><button type="button" class="btn pri" id="kmPptx">PowerPoint</button><button type="button" class="btn sec" id="kmIg">อินโฟกราฟิก 16:9 (3840×2160)</button><button type="button" class="btn sec" id="kmLine">คัดลอกข้อความ LINE</button></div>' +
      '<div class="km-prev" id="kmPrev"><p class="rep-note">กำลังสร้างภาพตัวอย่าง…</p></div>';
    $('kmBody').innerHTML = h;
    var body = $('kmBody');
    [].forEach.call(body.querySelectorAll('[data-th]'), function (b) { b.onclick = function () { EXL.theme = b.dataset.th; exSave(); renderEx(c, m, R, Pp, tr); }; });
    [].forEach.call(body.querySelectorAll('[data-pk]'), function (b) { b.onchange = function () { EXL.pick[b.dataset.pk] = b.checked ? 1 : 0; exSave(); preview(); }; });
    if (!X()) { $('kmPrev').innerHTML = '<p class="rep-note bad">ยังโหลดศูนย์รายงานไม่เสร็จ ลองเปิดแท็บนี้ใหม่</p>'; return; }
    var urls = [];
    function slides() { return X().assets().then(function (A) { return { A: A, S: slidesOf(EXL.theme, A, c, m, R, Pp, tr, EXL.pick) }; }); }
    function preview() {
      urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = [];
      slides().then(function (o) {
        if (!o.S.length) { $('kmPrev').innerHTML = '<p class="rep-note">เลือกอย่างน้อย 1 หัวข้อ</p>'; return; }
        $('kmPrev').innerHTML = o.S.map(function (x) { var u = URL.createObjectURL(new Blob([x.svg], { type: 'image/svg+xml' })); urls.push(u); return '<figure><img src="' + u + '" alt="' + esc(x.t) + '" loading="lazy"><figcaption>' + esc(x.t) + '</figcaption></figure>'; }).join('');
      }).catch(function (e) { $('kmPrev').innerHTML = '<p class="rep-note bad">สร้างภาพไม่สำเร็จ: ' + esc(e.message) + '</p>'; });
    }
    preview();
    function busy(b, on) { b.disabled = on; b.classList.toggle('busy', on); }
    var base = 'NIMEX_KPI_Monthly_' + tagOf(m) + '_' + (EXL.theme === 'neon' ? 'Neon' : EXL.theme === 'light' ? 'Light' : 'Navy');
    $('kmPng').onclick = function () {
      var b = this; busy(b, true);
      slides().then(function (o) {
        if (!o.S.length) throw new Error('เลือกอย่างน้อย 1 หัวข้อ');
        return Promise.all(o.S.map(function (x) { return X().svgToPng(x.svg, 2); })).then(function (bl) {
          if (bl.length === 1) { X().saveBlob(bl[0], base + '_' + o.S[0].id + '.png'); return; }
          return (window.JSZip ? Promise.resolve() : X().loadLib(X().CDN.zip)).then(function () { var z = new window.JSZip(); bl.forEach(function (b2, i) { z.file((i + 1) + '_' + o.S[i].id + '.png', b2); }); return z.generateAsync({ type: 'blob' }); }).then(function (zb) { X().saveBlob(zb, base + '.zip'); });
        });
      }).then(function () { APP.toast('ดาวน์โหลดภาพแล้ว'); }).catch(function (e) { APP.toast(e.message || 'สร้างภาพไม่สำเร็จ', true); }).then(function () { busy(b, false); });
    };
    $('kmIg').onclick = function () {
      var b = this; busy(b, true);
      X().assets().then(function (A) { return X().svgToPng(svgInfo(pal(EXL.theme), A, c, m, R, Pp, tr), 2); }).then(function (bl) { X().saveBlob(bl, base + '_infographic.png'); APP.toast('ดาวน์โหลดอินโฟกราฟิกแล้ว'); })
        .catch(function (e) { APP.toast(e.message || 'สร้างภาพไม่สำเร็จ', true); }).then(function () { busy(b, false); });
    };
    $('kmPptx').onclick = function () {
      var b = this; busy(b, true);
      (window.PptxGenJS ? Promise.resolve() : X().loadLib(X().CDN.pptx)).then(slides).then(function (o) { return X().smallLogo(o.A).then(function () { return o; }); }).then(function (o) {
        if (!o.S.length) throw new Error('เลือกอย่างน้อย 1 หัวข้อ');
        return Promise.all(o.S.map(function (x) { return x.sec && EXL.theme !== 'neon' ? null : X().svgToPng(x.svg, 1.5).then(blobUrl); })).then(function (imgs) {
          var Pp2 = new window.PptxGenJS(); Pp2.layout = 'LAYOUT_WIDE'; Pp2.title = 'KPI Monthly ' + mLabel(m, 1);
          o.S.forEach(function (x, i) { var sl = Pp2.addSlide(); if (imgs[i]) sl.addImage({ data: imgs[i], x: 0, y: 0, w: 13.333, h: 7.5 }); else pptTable(sl, pal(EXL.theme), o.A, c, m, R, Pp, x.sec); });
          return Pp2.write({ outputType: 'blob', compression: true });
        });
      }).then(function (bl) { X().saveBlob(bl, base + '.pptx'); APP.toast('ดาวน์โหลด PowerPoint แล้ว'); }).catch(function (e) { APP.toast(e.message || 'สร้าง PowerPoint ไม่สำเร็จ', true); }).then(function () { busy(b, false); });
    };
    $('kmLine').onclick = function () {
      var t = lineText(c, m, R, Pp);
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { APP.toast('คัดลอกข้อความแล้ว'); }).catch(function () { window.prompt('คัดลอกข้อความนี้', t); });
    };
  }
  function blobUrl(b) { return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(b); }); }
  /* ตาราง KPI ใน PowerPoint แบบ A/B = ตารางจริง แก้ไขได้ (ฟอนต์ DB Heavent เหมือนศูนย์รายงาน) */
  function pptTable(sl, P, A, c, m, R, Pp, sec) {
    var hex = function (x) { return String(x).replace('#', '').slice(0, 6); }, F = 'DB Heavent', bg = P.th === 'light' ? 'FFFFFF' : '0A1A3A', ink = P.th === 'light' ? '0D1626' : 'FFFFFF', mut = P.th === 'light' ? '6B7A90' : '9FB0CC';
    sl.background = { color: bg };
    sl.addImage({ data: A.logoS || A.logo, x: 0.3, y: 0.15, w: 0.95, h: 0.6 });
    sl.addText('KPI Monthly · ' + sec.name, { x: 1.45, y: 0.12, w: 7.6, h: 0.5, fontFace: F, fontSize: 26, bold: true, color: hex(P.title) });
    sl.addText('คะแนนส่วนงาน ' + f2(R.g[sec.id]) + ' / 4 · ' + mLabel(m, 1) + (R.closed ? ' · ปิดงวดแล้ว' : ' · ยังไม่ปิดงวด'), { x: 1.45, y: 0.55, w: 9, h: 0.35, fontFace: F, fontSize: 15, color: mut });
    sl.addShape('rect', { x: 0, y: 0.98, w: 13.333, h: 0.04, fill: { color: hex(P.gold) }, line: { color: hex(P.gold) } });
    var hdc = P.th === 'light' ? '0B2A5B' : hex(P.gold), hdt = P.th === 'light' ? 'FFFFFF' : '040B22';
    var head = ['#', 'KPI', 'ผล', 'เกณฑ์ A', 'เกรด', 'เทียบ ' + mShort(mAdd(m, -1)), 'น้ำหนัก'].map(function (t) { return { text: t, options: { bold: true, color: hdt, fill: { color: hdc } } }; });
    var rows = [head];
    sec.kids.forEach(function (u) { u.kids.forEach(function (d) {
      rows.push([{ text: d.name + ' · คะแนนด้าน ' + f2(R.g[d.id]), options: { colspan: 7, bold: true, color: ink, fill: { color: P.th === 'light' ? 'EEF2F9' : '132A55' } } }]);
      d.kpis.forEach(function (k) {
        var x = R.k[k.no], pv = Pp.k[k.no] || {}, dt = dTxt(k, x.v, pv.v);
        rows.push([{ text: String(k.no), options: { color: mut } }, { text: k.name, options: { color: x.g ? ink : mut } }, { text: fv(k, x.v), options: { bold: true, align: 'right', color: ink } }, { text: k.th ? fv(k, k.th[0]) : 'รอ', options: { align: 'right', color: mut } },
          { text: x.g || 'N/A', options: { bold: true, align: 'center', color: x.g ? 'FFFFFF' : mut, fill: x.g ? { color: hex(GC[x.g]) } : undefined } },
          { text: dt.t, options: { align: 'right', color: dt.c === 'up' ? hex(P.good) : dt.c === 'dn' ? hex(P.bad) : mut } }, { text: x.g ? (x.ew * 100).toFixed(2) + '%' : '–', options: { align: 'right', color: mut } }]);
      });
    }); });
    /* ความสูงแถวจริง ≈ ขนาดตัวอักษร × 1.35 + ขอบบน/ล่าง → เลือกขนาดตัวอักษรให้ทั้งตารางอยู่ในพื้นที่ 1.12–6.95 นิ้ว (กันตกขอบล่าง) */
    var avail = 5.75, rh = Math.min(0.3, avail / rows.length), fz = Math.max(7, Math.min(13, Math.floor(((rh - 0.04) * 72 / 1.35) * 2) / 2));
    sl.addTable(rows, { x: 0.3, y: 1.12, w: 12.73, colW: [0.45, 7.2, 1.3, 1.15, 0.7, 1.13, 0.8], rowH: rh, fontFace: F, fontSize: fz, border: { type: 'solid', pt: 0.5, color: P.th === 'light' ? 'D9E0EB' : '1D3A6E' }, valign: 'middle', margin: [0.01, 0.05, 0.01, 0.05], autoPage: false });
    sl.addText(NOTE + ' · น้ำหนัก = น้ำหนักจริงในแผนกหลังตัด N/A', { x: 0.3, y: 7.08, w: 10.5, h: 0.3, fontFace: F, fontSize: 10, color: mut });
  }

  /* ---------- ตั้งค่า ---------- */
  function renderSet(c) {
    var o = PV.cfg || {};
    function sumTxt(list) { var s = list.reduce(function (a, x) { return a + x.w; }, 0); return Math.abs(s - 1) < 1e-4 ? '<span class="km-ok">✓ 100.00%</span>' : '<span class="km-warn">⚠ รวม ' + Math.round(s * 1000) / 10 + '%</span>'; }
    function wIn(id, w) { return '<input class="km-w" data-w="' + id + '" inputmode="decimal" value="' + (w * 100).toFixed(2) + '" aria-label="น้ำหนัก %">'; }
    var h = '<p class="rep-note">แก้น้ำหนัก (%) และเกณฑ์ A–D ได้ทุกระดับ · น้ำหนักในกลุ่มเดียวกันต้องรวม 100% · ค่าเริ่มต้นตาม KPI Fleet Planning v3 · เดือนที่ปิดงวดแล้วไม่เปลี่ยนตาม</p>';
    h += '<div class="km-setg"><label>เกรดรวมแผนก A ≥ <input class="km-w" data-gr="0" value="' + c.grade[0] + '"></label><label>B ≥ <input class="km-w" data-gr="1" value="' + c.grade[1] + '"></label><label>C ≥ <input class="km-w" data-gr="2" value="' + c.grade[2] + '"></label><label>D ≥ <input class="km-w" data-gr="3" value="' + c.grade[3] + '"></label><label>เป้าหมาย (เส้นประ) <input class="km-w" data-tg="1" value="' + c.target + '"></label></div>';
    h += '<div class="rep-tw"><table class="rep-t km-t km-set"><thead><tr><th>ระดับ / KPI</th><th class="r">น้ำหนัก %</th><th>A</th><th>B</th><th>C</th><th>D</th><th>ทิศทาง</th><th>ตรวจ</th></tr></thead><tbody>';
    h += '<tr class="km-l0"><td>แผนก Fleet Planning</td><td></td><td colspan="5"></td><td>' + sumTxt(c.tree) + '</td></tr>';
    c.tree.forEach(function (s) {
      h += '<tr class="km-l1"><td>' + esc(s.name) + '</td><td class="r">' + wIn(s.id, s.w) + '</td><td colspan="5"></td><td>' + sumTxt(s.kids) + '</td></tr>';
      s.kids.forEach(function (u) {
        h += '<tr class="km-l2"><td>' + esc(u.name) + '</td><td class="r">' + wIn(u.id, u.w) + '</td><td colspan="5"></td><td>' + sumTxt(u.kids) + '</td></tr>';
        u.kids.forEach(function (d) {
          h += '<tr class="km-l3"><td>' + esc(d.name) + '</td><td class="r">' + wIn(d.id, d.w) + '</td><td colspan="5"></td><td>' + sumTxt(d.kpis) + '</td></tr>';
          d.kpis.forEach(function (k) {
            h += '<tr><td><span class="mu">' + k.no + '</span> ' + esc(k.name) + ' <small class="mu">(' + unitTxt(k) + ')</small></td><td class="r">' + wIn('k' + k.no, k.w) + '</td>' +
              (k.base ? '<td colspan="4">Baseline <input class="km-w" data-base="' + k.no + '" value="' + (k.baseVal == null ? '' : k.baseVal) + '" placeholder="รอ"> × ' + k.mult.map(function (x) { return (x * 100).toFixed(2) + '%'; }).join(' / ') + (k.th ? ' = ' + k.th.map(function (x) { return fv(k, x); }).join(' / ') : '') + '</td>'
                : [0, 1, 2, 3].map(function (i) { return '<td><input class="km-thi" data-th="' + k.no + '" data-i="' + i + '" value="' + (k.th ? k.th[i] : '') + '" aria-label="เกณฑ์ ' + 'ABCD'[i] + '"></td>'; }).join('')) +
              '<td>' + (k.dir > 0 ? 'สูง = ดี' : 'ต่ำ = ดี') + '</td><td></td></tr>';
          });
        });
      });
    });
    h += '</tbody></table></div><div class="km-save"><button type="button" class="btn sec" id="kmReset">คืนค่าเริ่มต้น (v3)</button><span class="grow"></span><button type="button" class="btn pri" id="kmSaveCfg">บันทึกการตั้งค่า</button></div>';
    $('kmBody').innerHTML = h;
    $('kmReset').onclick = function () { saveCfg({}, 'คืนค่าเริ่มต้นแล้ว').then(render); };
    $('kmSaveCfg').onclick = function () {
      var body = $('kmBody'), next = { w: {}, th: {}, base: {}, grade: [], target: c.target }, bad = null;
      function num(el) { var t = el.value.replace(/[,%\s]/g, ''); if (t === '' || !/^-?\d*\.?\d+$/.test(t)) { bad = bad || el; return null; } return +t; }
      [].forEach.call(body.querySelectorAll('[data-w]'), function (el) { var v = num(el); if (v != null) next.w[el.dataset.w] = Math.round(v * 100) / 10000; });
      [].forEach.call(body.querySelectorAll('[data-th]'), function (el) { var v = num(el), no = el.dataset.th; (next.th[no] = next.th[no] || [])[+el.dataset.i] = v; });
      [].forEach.call(body.querySelectorAll('[data-base]'), function (el) { if (el.value.trim() === '') return; var v = num(el); if (v != null) next.base[el.dataset.base] = v; });
      [].forEach.call(body.querySelectorAll('[data-gr]'), function (el) { next.grade[+el.dataset.gr] = num(el); });
      var tg = body.querySelector('[data-tg]'); next.target = num(tg);
      if (bad) { APP.toast('มีช่องที่ไม่ใช่ตัวเลข', true); bad.focus(); return; }
      /* เก็บเฉพาะค่าที่ต่างจาก config.js */
      var def = clone(BASE), dw = {}, dth = {}, dbs = {};
      (function walk(list) { list.forEach(function (x) { if (x.kids) { dw[x.id] = x.w; walk(x.kids); } if (x.kpis) { dw[x.id] = x.w; x.kpis.forEach(function (k) { dw['k' + k.no] = k.w; dth[k.no] = k.th; if (typeof k.baseDef === 'number') dbs[k.no] = k.baseDef; }); } }); })(def.tree);
      Object.keys(next.base).forEach(function (no) { if (dbs[no] != null && Math.abs(next.base[no] - dbs[no]) < 1e-9) delete next.base[no]; });
      Object.keys(next.w).forEach(function (id) { if (Math.abs(next.w[id] - dw[id]) < 1e-9) delete next.w[id]; });
      Object.keys(next.th).forEach(function (no) { if (dth[no] && JSON.stringify(next.th[no]) === JSON.stringify(dth[no])) delete next.th[no]; });
      if (JSON.stringify(next.grade) === JSON.stringify(def.grade)) delete next.grade;
      if (next.target === def.target) delete next.target;
      if (!Object.keys(next.w).length) delete next.w; if (!Object.keys(next.th).length) delete next.th; if (!Object.keys(next.base).length) delete next.base;
      saveCfg(next, 'บันทึกการตั้งค่า KPI Monthly แล้ว').then(render);
    };
  }

  window.HUB_KPIM_UI = { open: open,
    /* ใช้ทดสอบเท่านั้น */
    _t: { ex: { pptTable: pptTable, svgSum: svgSum, svgTable: svgTable, svgTrend: svgTrend, svgInfo: svgInfo, pal: pal, lineText: lineText, slidesOf: slidesOf }, trendOf: trendOf, resultOf: resultOf, cfg: cfg, score: score, valuesOf: valuesOf, gradeOf: gradeOf, live: function (m, o) { LIVE[m] = o; }, pv: PV, ui: UI, snapOf: snapOf, render: render, sys: SYS } };
})();
