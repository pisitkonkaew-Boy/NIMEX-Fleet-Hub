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
  var PV = { kpim: {}, cfg: {}, loaded: false };
  var UI = { m: mAdd(mNow(), -1), tab: 'ov', f: 'all', confirm: null, draft: null };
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
            if (k.base) { k.baseVal = typeof bs[k.no] === 'number' ? bs[k.no] : null; k.th = k.baseVal == null ? null : k.mult.map(function (x) { return +(k.baseVal * x).toFixed(4); }); }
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
  function resultOf(m, c) {
    var e = PV.kpim[m];
    if (e && e.snap) return Promise.resolve(fromSnap(e.snap));
    return liveMonth(m, c).then(function (lv) { var r = score(c, valuesOf(m, c, lv)); r.live = lv; return r; });
  }

  /* ---------- รูปแบบตัวเลข ---------- */
  function fv(k, v) {
    if (v == null) return 'N/A';
    if (k.unit === '%') return v.toFixed(1) + '%';
    if (k.unit === 'mb') return (v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + ' ล้าน';
    if (k.unit === 'kml') return v.toFixed(2);
    return v.toFixed(0) + ' วัน';
  }
  function unitTxt(k) { return k.unit === '%' ? '%' : k.unit === 'mb' ? 'ล้านบาท' : k.unit === 'kml' ? 'กม./ลิตร' : 'วัน'; }
  function dTxt(k, a, b) {
    if (a == null || b == null) return { t: '–', c: '' };
    var d = a - b; if (Math.abs(d) < 1e-9) return { t: '0', c: '' };
    var good = d * k.dir > 0;
    return { t: (d > 0 ? '▲ ' : '▼ ') + (k.unit === '%' ? Math.abs(d).toFixed(1) + ' pt' : Math.abs(d).toFixed(2)), c: good ? 'up' : 'dn' };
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
      '<div class="rep-tabs"><button type="button" data-t="ov" class="on">ภาพรวม</button><button type="button" data-t="in">กรอกผลเอง</button><button type="button" data-t="set">ตั้งค่า</button></div>' +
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
    $('kmBar').innerHTML = '<div class="km-mon"><button type="button" data-mv="-1" aria-label="เดือนก่อน">‹</button><label class="km-ml"><span aria-hidden="true">' + esc(mLabel(m)) + '</span><input type="month" id="kmMonth" value="' + m + '" max="' + mNow() + '" aria-label="เลือกเดือน ' + esc(mLabel(m)) + '"></label><button type="button" data-mv="1" aria-label="เดือนถัดไป">›</button></div>' +
      '<span class="km-cmp">เทียบ ' + esc(mLabel(mAdd(m, -1))) + '</span>' +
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
  function setMonth(m) { if (m > mNow()) return; UI.m = m; UI.confirm = null; UI.draft = null; render(); }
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
    var months = []; for (var i = 5; i >= 0; i--) months.push(mAdd(m, -i));
    Promise.all([resultOf(m, c), resultOf(mAdd(m, -1), c)]).then(function (rs) {
      if (my !== SEQ) return;
      if (UI.tab === 'in') { renderIn(c, m, rs[0], rs[1]); return; }
      renderOv(c, m, rs[0], rs[1], null);
      return months.reduce(function (ch, x) { return ch.then(function (a) { return resultOf(x, c).then(function (r) { a.push({ m: x, t: r.t, closed: !!r.closed }); return a; }); }); }, Promise.resolve([])).then(function (tr) { if (my === SEQ && UI.tab === 'ov') renderOv(c, m, rs[0], rs[1], tr); });
    });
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
      '<div class="km-hv"><span class="l">คะแนนรวมแผนก Fleet Planning · ' + esc(mLabel(m, 1)) + '</span><span class="v">' + (R.gd ? '<span class="km-gd" style="background:' + GC[R.gd] + '">' + R.gd + '</span>' : '') + (t != null ? Math.round(t / 4 * 100) + '%' : 'N/A') + '</span>' +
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
      return '<div class="km-u"><span class="sec">' + esc(s.name) + '</span><b class="nm">' + esc(u.name) + '</b><div class="sc"><b>' + f2(v) + '</b><span>/ 4' + (v != null ? ' · ' + Math.round(v / 4 * 100) + '%' : '') + '</span>' +
        (d != null ? '<em class="' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(2) + '</em>' : '') + '</div><div class="km-bar2"><i style="width:' + (v == null ? 0 : v / 4 * 100) + '%;background:var(--navy2)"></i></div>' +
        '<span class="s">มีผล ' + hv + ' / ' + ks.length + ' KPI · น้ำหนักในแผนก ' + Math.round(s.w * u.w * 100) + '%</span></div>';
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
          '<td class="r ' + dt.c + '">' + dt.t + '</td><td><span class="km-src ' + x.s + (x.empty ? ' em' : '') + '">' + esc(src) + '</span></td><td class="r mu">' + (x.g ? (x.ew * 100).toFixed(1) + '%' : '–') + '</td></tr>';
      });
    });
    h += '</tbody></table></div></section>';
    /* แนวโน้ม + ความพร้อมข้อมูล */
    h += '<section class="km-two"><div class="km-sec"><h3>คะแนนแผนกรายเดือน</h3><p class="rep-note">เส้นประ = เป้าหมาย ' + c.target.toFixed(2) + ' · จุดทึบ = ปิดงวดแล้ว · จุดโปร่ง = ยังไม่ปิดงวด (คิดจาก KPI ที่มีผล)</p>' + (trend ? trendSvg(c, trend) : '<p class="rep-note">กำลังคำนวณ…</p>') + '</div>' +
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

  /* ---------- กรอกผลเอง ---------- */
  function renderIn(c, m, R, P) {
    var closed = !!R.closed, man = (PV.kpim[m] && PV.kpim[m].man) || {}, prevMan = (PV.kpim[mAdd(m, -1)] && PV.kpim[mAdd(m, -1)].man) || {};
    if (!UI.draft || UI.draft.m !== m) UI.draft = { m: m, v: clone(man) };
    var D = UI.draft.v;
    var manual = c.kpis.filter(function (k) { return !k.auto; });
    var lv = R.live || {}, autoMiss = closed ? [] : c.kpis.filter(function (k) { return k.auto && (!lv[k.no] || man[k.no] === 'NA' || typeof man[k.no] === 'number'); });
    function row(k) {
      var d = D[k.no], na = d === 'NA', val = typeof d === 'number' ? String(d) : '', g = na ? null : gradeOf(k, typeof d === 'number' ? d : null), pv = P.k[k.no];
      return '<div class="km-ir"><span class="mu">' + k.no + '</span><label for="kmv' + k.no + '"><span>' + esc(k.name) + '</span><small>เกณฑ์ A ' + (k.th ? fv(k, k.th[0]) : 'รอ Baseline') + ' · ' + (k.dir > 0 ? 'สูง = ดี' : 'ต่ำ = ดี') + ' · หน่วย ' + unitTxt(k) + '</small></label>' +
        '<input id="kmv' + k.no + '" inputmode="decimal" data-no="' + k.no + '" value="' + esc(na ? '' : val) + '" placeholder="' + (na ? 'N/A' : k.unit === '%' ? 'เช่น 95.5' : 'ตัวเลข') + '"' + (na || closed ? ' disabled' : '') + '>' +
        '<label class="km-na"><input type="checkbox" data-na="' + k.no + '"' + (na ? ' checked' : '') + (closed ? ' disabled' : '') + '> N/A</label>' + chip(g || (na ? null : typeof d === 'number' && !k.th ? 'รอ' : null)).replace('N/A', na ? 'N/A' : '–') +
        '<span class="r mu">' + (pv && pv.v != null ? fv(k, pv.v) : 'N/A') + '</span></div>';
    }
    var empty = manual.filter(function (k) { return D[k.no] === undefined || D[k.no] === ''; }).length;
    var h = closed ? '<div class="km-confirm"><div><b>' + esc(mLabel(m, 1)) + ' ปิดงวดแล้ว</b><p>ต้องเปิดงวดก่อนจึงจะแก้ค่าได้ (ปุ่ม "เปิดงวดเพื่อแก้ไข" ด้านบน)</p></div></div>' : '';
    h += '<div class="km-th"><p class="rep-note">พิมพ์ตัวเลขตามหน่วยของ KPI (% พิมพ์ 95.5 ไม่ต้องพิมพ์ %) · ยังไม่มีผลให้ติ๊ก N/A ระบบจะไม่นับและเกลี่ยน้ำหนักให้ · ช่องที่เว้นว่างนับเป็น N/A · ยังว่าง <b class="bad">' + empty + '</b> ตัว</p>' +
      (!closed ? '<button type="button" class="btn sec" id="kmCopy">คัดลอกจาก ' + esc(mShort(mAdd(m, -1))) + '</button>' : '') + '</div>';
    var grp = null;
    h += '<div class="km-in"><div class="km-ir km-ih"><span>#</span><span>KPI</span><span>ผลจริง</span><span>N/A</span><span>เกรด</span><span class="r">' + esc(mShort(mAdd(m, -1))) + '</span></div>';
    manual.forEach(function (k) { if (grp !== k.dim) { grp = k.dim; h += '<div class="km-ig">' + esc(k.dim.name) + '</div>'; } h += row(k); });
    h += '</div>';
    if (autoMiss.length) {
      h += '<h3 class="km-h3">KPI จากระบบที่ ' + esc(mShort(m)) + ' ยังไม่มีผล</h3><p class="rep-note">ค่าที่กรอกตรงนี้ใช้เฉพาะเมื่อระบบไม่มีผลของเดือนนั้น · ติ๊ก N/A เพื่อไม่นับ KPI นี้แม้ระบบจะมีผล</p><div class="km-in">';
      autoMiss.forEach(function (k) { h += row(k); });
      h += '</div>';
    }
    if (!closed) h += '<div class="km-save"><span class="rep-note">บันทึกลง Sheet ของ Hub (เฉพาะผู้ดูแล) · แก้ได้จนกว่าจะปิดงวด</span><button type="button" class="btn pri" id="kmSave">บันทึกผล ' + esc(mShort(m)) + '</button></div>';
    $('kmBody').innerHTML = h;
    var body = $('kmBody');
    [].forEach.call(body.querySelectorAll('input[data-no]'), function (inp) {
      inp.oninput = function () {
        var t = this.value.replace(/[,%\s]/g, ''), no = +this.dataset.no;
        if (t === '') delete D[no]; else if (/^-?\d*\.?\d+$/.test(t) && isFinite(+t)) D[no] = +t;
        this.classList.toggle('bad', t !== '' && !(/^-?\d*\.?\d+$/.test(t)));
        var k = c.kpis.filter(function (x) { return x.no === no; })[0], g = typeof D[no] === 'number' ? gradeOf(k, D[no]) : null, el = this.parentNode.querySelector('.km-g');
        if (el) el.outerHTML = chip(g).replace('N/A', '–');
      };
    });
    [].forEach.call(body.querySelectorAll('input[data-na]'), function (cb) { cb.onchange = function () { var no = +this.dataset.na; if (this.checked) D[no] = 'NA'; else delete D[no]; renderIn(c, m, R, P); }; });
    if ($('kmCopy')) $('kmCopy').onclick = function () { manual.concat(autoMiss).forEach(function (k) { if (prevMan[k.no] !== undefined) D[k.no] = prevMan[k.no]; }); renderIn(c, m, R, P); };
    if ($('kmSave')) $('kmSave').onclick = function () {
      var bad = body.querySelector('input.bad'); if (bad) { APP.toast('มีช่องที่ไม่ใช่ตัวเลข: KPI #' + bad.dataset.no, true); bad.focus(); return; }
      var clean = {};
      Object.keys(D).forEach(function (no) { if (D[no] === 'NA' || typeof D[no] === 'number') clean[no] = D[no]; });
      saveKpim(function (x) { if (x[m] && x[m].snap) throw new Error('เดือนนี้ปิดงวดไปแล้วจากอีกเครื่อง'); x[m] = x[m] || {}; x[m].man = clean; return x; }, 'บันทึกผล ' + mLabel(m) + ' แล้ว').then(function (ok) { if (ok !== false) { UI.draft = null; setTab('ov'); } });
    };
  }

  /* ---------- ตั้งค่า ---------- */
  function renderSet(c) {
    var o = PV.cfg || {};
    function sumTxt(list) { var s = list.reduce(function (a, x) { return a + x.w; }, 0); return Math.abs(s - 1) < 1e-4 ? '<span class="km-ok">✓ 100%</span>' : '<span class="km-warn">⚠ รวม ' + Math.round(s * 1000) / 10 + '%</span>'; }
    function wIn(id, w) { return '<input class="km-w" data-w="' + id + '" inputmode="decimal" value="' + Math.round(w * 1000) / 10 + '" aria-label="น้ำหนัก %">'; }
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
              (k.base ? '<td colspan="4">Baseline <input class="km-w" data-base="' + k.no + '" value="' + (k.baseVal == null ? '' : k.baseVal) + '" placeholder="รอ"> × 0.90 / 0.95 / 1.00 / 1.05</td>'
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
      [].forEach.call(body.querySelectorAll('[data-w]'), function (el) { var v = num(el); if (v != null) next.w[el.dataset.w] = Math.round(v * 10) / 1000; });
      [].forEach.call(body.querySelectorAll('[data-th]'), function (el) { var v = num(el), no = el.dataset.th; (next.th[no] = next.th[no] || [])[+el.dataset.i] = v; });
      [].forEach.call(body.querySelectorAll('[data-base]'), function (el) { if (el.value.trim() === '') return; var v = num(el); if (v != null) next.base[el.dataset.base] = v; });
      [].forEach.call(body.querySelectorAll('[data-gr]'), function (el) { next.grade[+el.dataset.gr] = num(el); });
      var tg = body.querySelector('[data-tg]'); next.target = num(tg);
      if (bad) { APP.toast('มีช่องที่ไม่ใช่ตัวเลข', true); bad.focus(); return; }
      /* เก็บเฉพาะค่าที่ต่างจาก config.js */
      var def = clone(BASE), dw = {}, dth = {};
      (function walk(list) { list.forEach(function (x) { if (x.kids) { dw[x.id] = x.w; walk(x.kids); } if (x.kpis) { dw[x.id] = x.w; x.kpis.forEach(function (k) { dw['k' + k.no] = k.w; dth[k.no] = k.th; }); } }); })(def.tree);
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
    _t: { cfg: cfg, score: score, valuesOf: valuesOf, gradeOf: gradeOf, live: function (m, o) { LIVE[m] = o; }, pv: PV, ui: UI, snapOf: snapOf, render: render, sys: SYS } };
})();
