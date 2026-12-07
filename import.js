/* NIMEX Fleet Hub — ศูนย์เติมไฟล์ (เฉพาะผู้ดูแล)
   วางไฟล์รายงานครั้งเดียวที่ Hub → ระบุรหัสรายงานจากเนื้อไฟล์ (เช่น NIMEX06006) → ส่งให้ทุกระบบที่ใช้รายงานนั้น
   วิธีส่ง: เปิดหน้าระบบย่อยแบบผู้ดูแลไว้เบื้องหลัง (iframe โดเมนเดียวกัน เข้าสู่ระบบด้วยรหัสที่ใส่ไว้ใน Hub)
   แล้วเรียก window.NX_IMPORT ของหน้านั้น: plan(files) = อ่านไฟล์ด้วยตัวอ่านเดิมของระบบ, commit() = บันทึกแบบเดียวกับปุ่ม "บันทึกลงระบบ"
   Hub ไม่อ่านตัวเลขและไม่คำนวณเอง · เส้นทางรายงาน → ระบบ อยู่ที่ window.HUB_IMPORT ใน config.js */
(function () {
  'use strict';
  var APP = window.HUB_APP; if (!APP) return;
  var esc = APP.esc, ic = APP.ic;
  var ROUTE = window.HUB_IMPORT || {};
  var XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
  var CODE_RE = /NIMEX0\d{4,6}/;
  var ST = null;
  var PAIRS = window.HUB_IMPORT_PAIRS || {};

  /* ---------- ไฟล์ที่จำไว้: เก็บไฟล์ล่าสุดของแต่ละรายงาน/เดือน ไว้ใน IndexedDB ของเบราว์เซอร์นี้เท่านั้น
     ใช้เป็น "รายงานคู่" เมื่อวางไฟล์เดียวเพื่อแก้ไข (เช่น Car ต้องมี 06006 คู่กับ 026084) ---------- */
  var MEM = [];   /* [{k, code, name, from, to, savedAt, size}] */
  var KEEP_DAYS = 75;
  function idb() { return new Promise(function (res, rej) { try { var r = indexedDB.open('nimex-hub-files', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; } catch (e) { rej(e); } }); }
  function tx(mode, fn) { return idb().then(function (db) { return new Promise(function (res, rej) { var t = db.transaction('f', mode), st = t.objectStore('f'), out = fn(st); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { rej(t.error); }; }); }); }
  function memLoad() {
    return tx('readonly', function (st) { return st.getAll(); }).then(function (all) {
      var now = Date.now(), old = [];
      MEM = (all || []).filter(function (v) { if (now - v.savedAt > KEEP_DAYS * 864e5) { old.push(v.k); return false; } return true; })
        .map(function (v) { return { k: v.k, code: v.code, name: v.name, from: v.from, to: v.to, savedAt: v.savedAt, size: v.size }; });
      if (old.length) tx('readwrite', function (st) { old.forEach(function (k) { st.delete(k); }); }).catch(function () {});
    }).catch(function () { MEM = []; });
  }
  function memFile(m) { return tx('readonly', function (st) { return st.get(m.k); }).then(function (v) { return new File([v.buf], v.name, { type: v.type || '' }); }); }
  function memSave(list) {
    return Promise.all(list.map(function (x) { return x.f.arrayBuffer().then(function (b) { return { x: x, b: b }; }); })).then(function (bs) {
      return tx('readwrite', function (st) { bs.forEach(function (o) { var x = o.x, k = x.code + '|' + monthOf(x); st.put({ k: k, code: x.code, name: x.f.name, type: x.f.type, from: x.from, to: x.to, savedAt: Date.now(), size: x.f.size, buf: o.b }, k); }); });
    }).then(memLoad).catch(function () {});
  }
  function memClear() { return tx('readwrite', function (st) { st.clear(); }).then(memLoad).catch(function () { MEM = []; }); }
  function monthOf(x) { return String(x.to || x.from || '').slice(0, 7); }
  function rng(x) { return x.from ? dTh(x.from) + ' – ' + dTh(x.to) : 'ไม่ทราบช่วงวันที่'; }
  function shortCode(c) { return String(c || '').replace('NIMEX', ''); }
  /* ระบบที่ต้องใช้รายงานคู่กัน: ขาดตัวไหน → หาไฟล์ที่จำไว้ที่ใช้แทนได้ (range = ช่วงวันที่ตรงกัน, month = เดือนเดียวกัน) */
  function pairPlan(id, files) {
    var c = PAIRS[id]; if (!c) return { files: files, add: [] };
    var have = files.map(function (x) { return x.code; }), anchor = files.filter(function (x) { return c.need.indexOf(x.code) >= 0; })[0];
    if (!anchor) return { files: files, add: [] };
    var add = [], why = [];
    c.need.filter(function (code) { return have.indexOf(code) < 0; }).forEach(function (code) {
      var cand = MEM.filter(function (m) { return m.code === code; });
      var hit = cand.filter(function (m) { return c.match === 'range' ? (anchor.from && m.from === anchor.from && m.to === anchor.to) : (monthOf(anchor) && monthOf(m) === monthOf(anchor)); })[0];
      if (hit) add.push(hit);
      else if (c.match === 'range') why.push('ต้องวาง ' + shortCode(code) + ' ช่วงเดียวกัน (' + rng(anchor) + ') คู่กับ ' + shortCode(anchor.code) + (cand.length ? ' · ไฟล์ ' + shortCode(code) + ' ที่ Hub จำไว้ (' + cand.map(rng).join(', ') + ') ใช้แทนไม่ได้ เพราะช่วงวันที่ไม่ตรง ข้อมูลบางวันจะซ้ำ' : ''));
      else why.push('ต้องมี ' + shortCode(code) + ' ของเดือนเดียวกัน (' + (monthOf(anchor) || 'ไม่ทราบเดือน') + ') วางคู่กัน' + (cand.length ? ' · ไฟล์ที่ Hub จำไว้เป็นเดือนอื่น' : ' · Hub ยังไม่มีไฟล์นี้จำไว้'));
    });
    return why.length ? { skip: why.join(' · ') } : { files: files, add: add };
  }   /* { files:[{f, code}], sys:{id:{state, files, res, frame, w}} , phase } */

  function $(id) { return document.getElementById(id); }
  function sysById(id) { return (window.HUB_SYSTEMS || []).filter(function (s) { return s.id === id; })[0] || (APP.byId && APP.byId(id)); }
  function nameOf(id) { var s = sysById(id); return s ? s.name : id; }
  function loadLib(src) { return new Promise(function (res, rej) { if (window.XLSX) return res(); var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('lib')); }; document.head.appendChild(s); }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- ระบุรายงานจากเนื้อไฟล์ (15 แถวแรกของทุกชีต) แล้วค่อยดูชื่อไฟล์ ---------- */
  /* ช่วงวันที่ในหัวรายงาน เช่น "ตั้งแต่ 22/11/2569 ถึง 27/11/2569" → ['2026-11-22','2026-11-27'] */
  var RANGE_RE = /(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(?:ถึง|-|–)\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/;
  function isoOf(d, m, y) { y = +y; if (y > 2400) y -= 543; return y + '-' + ('0' + +m).slice(-2) + '-' + ('0' + +d).slice(-2); }
  function dTh(iso) { if (!iso) return ''; var p = iso.split('-'); return +p[2] + '/' + +p[1] + '/' + String(+p[0] + 543).slice(2); }
  function sniff(f) {
    var byName = (f.name.match(CODE_RE) || [])[0] || null;
    if (/\.json$/i.test(f.name)) return Promise.resolve({ code: byName });
    return f.arrayBuffer().then(function (b) {
      var wb = window.XLSX.read(b, { type: 'array', sheetRows: 15 }), code = null, range = null;
      wb.SheetNames.some(function (n) {
        var rows = window.XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: null });
        rows.forEach(function (r) { (r || []).forEach(function (c) { if (c == null) return; var t = String(c), m;
          if (!code && (m = t.match(CODE_RE))) code = m[0];
          if (!range && (m = t.match(RANGE_RE))) range = [isoOf(m[1], m[2], m[3]), isoOf(m[4], m[5], m[6])]; }); });
        return !!code;
      });
      return { code: code || byName, from: range && range[0], to: range && range[1] };
    }).catch(function () { return { code: byName }; });
  }

  /* ---------- หน้าระบบย่อยแบบผู้ดูแล ---------- */
  function openAdmin(id) {
    var s = sysById(id); if (!s || !s.repo) return Promise.resolve({ err: 'ไม่พบระบบนี้ใน Hub' });
    var host = $('impFrames');
    if (!host) { host = document.createElement('div'); host.id = 'impFrames'; host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;left:-4000px;top:0;width:1400px;height:900px;overflow:hidden;visibility:hidden'; document.body.appendChild(host); }
    var f = document.createElement('iframe'); f.title = s.repo; f.style.cssText = 'width:1400px;height:900px;border:0'; f.src = '/' + s.repo + '/#admin';
    host.appendChild(f);
    return new Promise(function (res) {
      var t0 = Date.now(), loaded = 0, ready0 = 0;
      f.addEventListener('load', function () { loaded = Date.now(); });
      (function poll() {
        var w = f.contentWindow, X = null;
        try { X = w && w.NX_IMPORT; if (X && X.ready()) return res({ w: w, f: f, X: X }); } catch (e) {}
        /* ตัดสินว่า "ยังไม่รองรับ" เมื่อหน้าโหลดเสร็จจริงแล้วเท่านั้น (หน้าจอ "กำลังโหลด…" ของระบบหายไปแล้ว 20 วินาที)
           บางระบบโหลดข้อมูลเพิ่มก่อนเปิดหน้า เช่น Car Performance โหลดราคาน้ำมันจาก Fleet Card ก่อนจะมี NX_IMPORT */
        var busyPage = false;
        try { var bt = w && w.document.getElementById('boot'); busyPage = !!(bt && !bt.hidden && w.getComputedStyle(bt).display !== 'none'); } catch (e) {}
        if (loaded && busyPage) ready0 = 0; else if (loaded && !ready0) ready0 = Date.now();
        if (ready0 && !X && Date.now() - ready0 > 20000) { f.remove(); return res({ err: 'ระบบนี้ยังไม่รองรับการเติมจาก Hub ให้เติมที่หน้าระบบเอง' }); }
        if (Date.now() - t0 > 150000) { f.remove(); return res({ err: X ? 'เข้าโหมดผู้ดูแลของระบบนี้ไม่สำเร็จ (ตรวจว่าเข้าสู่ระบบที่ Hub แล้ว)' : 'โหลดหน้าระบบไม่สำเร็จ (เกิน 150 วินาที)' }); }
        setTimeout(poll, 400);
      })();
    });
  }
  /* สร้าง File ใหม่ในหน้าระบบย่อย ตัวอ่าน Excel ของหน้านั้นจะได้ข้อมูลแบบเดียวกับเลือกไฟล์เอง */
  function filesFor(w, list) {
    return Promise.all(list.map(function (x) { return x.f.arrayBuffer().then(function (b) { return new w.File([b], x.f.name, { type: x.f.type, lastModified: x.f.lastModified }); }); }));
  }
  function cleanHtml(h) {
    var d = document.createElement('div'); d.innerHTML = h || '';
    [].forEach.call(d.querySelectorAll('button,input,select,textarea,script,style,link,iframe'), function (b) { b.remove(); });
    /* คลาสของระบบย่อยอาจชนกับของ Hub (เช่น .rep = หน้าต่างศูนย์รายงาน) → เติม x- นำหน้าทุกคลาส และตัด style/id ออก */
    [].forEach.call(d.querySelectorAll('*'), function (el) {
      if (el.className && typeof el.className === 'string') el.className = el.className.split(/\s+/).filter(Boolean).map(function (c) { return 'x-' + c; }).join(' ');
      el.removeAttribute('style'); el.removeAttribute('id');
    });
    return d.innerHTML;
  }

  /* ---------- ขั้นตอน ---------- */
  function addFiles(list) {
    list = [].slice.call(list || []);   /* คัดลอกก่อน: ล้างช่องเลือกไฟล์แล้ว FileList เดิมจะว่าง */
    if (!list.length) return;
    if (!ST || ST.phase !== 'pick') reset();
    ST.busy = true; paint();
    loadLib(XLSX_URL).then(function () {
      return Promise.all(list.map(function (f) { return sniff(f).then(function (r) { return { f: f, code: r.code, from: r.from || null, to: r.to || null }; }); }));
    }).then(function (xs) {
      xs.forEach(function (x) { ST.files = ST.files.filter(function (y) { return y.f.name !== x.f.name; }); ST.files.push(x); });
      ST.busy = false; paint();
    }).catch(function () { ST.busy = false; ST.err = 'โหลดตัวอ่าน Excel ไม่สำเร็จ ลองเปิดหน้าใหม่'; paint(); });
  }
  function targets() {
    var o = {};
    ST.files.forEach(function (x) { (ROUTE[x.code] || []).forEach(function (id) { (o[id] = o[id] || []).push(x); }); });
    return o;
  }
  function readAll() {
    if (!APP.storedKey()) { ST.err = 'ต้องเข้าสู่ระบบผู้ดูแลที่ Hub ก่อน (ปุ่มเข้าสู่ระบบด้านบน)'; paint(); return; }
    var T = targets(), ids = Object.keys(T); if (!ids.length) return;
    ST.phase = 'read'; ST.err = ''; ST.sys = {};
    ids.forEach(function (id) { var P = pairPlan(id, T[id]); ST.sys[id] = P.skip ? { state: 'skip', files: T[id], msg: P.skip, on: false } : { state: 'wait', files: T[id], add: P.add, on: false }; });
    paint();
    ids.reduce(function (ch, id) {
      return ch.then(function () {
        var x = ST.sys[id]; if (x.state === 'skip') return;
        x.state = 'open'; paint();
        return Promise.all((x.add || []).map(function (m) { return memFile(m).then(function (f) { return { f: f, code: m.code, from: m.from, to: m.to, stored: m.savedAt }; }); })).then(function (more) {
          x.files = x.files.concat(more);
          return openAdmin(id);
        }).then(function (o) {
          if (o.err) { x.state = 'skip'; x.msg = o.err; paint(); return; }
          x.frame = o.f; x.X = o.X; x.state = 'reading'; paint();
          var accepted = x.files.filter(function (y) { return !o.X.accepts || o.X.accepts.indexOf(y.code) >= 0; });
          if (!accepted.length) { x.state = 'skip'; x.msg = 'ระบบนี้ไม่รับรายงาน ' + x.files.map(function (y) { return y.code; }).join(', '); paint(); return; }
          return filesFor(o.w, accepted).then(function (fs) { return o.X.plan(fs); }).then(function (r) {
            x.html = cleanHtml(r && r.html); x.state = r && r.ok ? 'ready' : 'nothing'; x.on = x.state === 'ready'; paint();
          }, function (e) { x.state = 'skip'; x.msg = 'อ่านไฟล์ไม่สำเร็จ: ' + (e && e.message || e); paint(); });
        });
      });
    }, Promise.resolve()).then(function () { ST.phase = 'review'; paint(); });
  }
  function commitAll() {
    var ids = Object.keys(ST.sys).filter(function (id) { return ST.sys[id].on && ST.sys[id].state === 'ready'; });
    if (!ids.length) return;
    Object.keys(ST.sys).forEach(function (id) { var x = ST.sys[id]; if (x.state === 'ready' && !x.on) { x.state = 'off'; x.msg = 'ไม่ได้เลือกบันทึก'; } });
    ST.phase = 'save'; paint();
    saveList(ids);
  }
  /* "busy" = Apps Script ของระบบนั้นกำลังเขียนงานอื่นอยู่ (ล็อกไม่ว่างเกิน 30 วินาที) → รอแล้วลองใหม่เอง 2 ครั้ง
     ปลอดภัยเพราะทุกระบบแทนที่ข้อมูลตามวันที่/เลขที่ ส่งซ้ำไม่ทำให้ข้อมูลซ้ำ */
  function commitOne(x, left) {
    return Promise.resolve().then(function () { return x.X.commit(); }).then(function (r) {
      if (r && r.ok) { x.state = 'done'; x.msg = 'บันทึกแล้ว'; paint(); return; }
      var m = (r && r.msg) || 'บันทึกไม่สำเร็จ';
      if (/busy|กำลังบันทึกงานอื่น/i.test(m) && left > 0) { x.msg = 'ระบบปลายทางกำลังทำงานอื่น รอ 20 วินาทีแล้วลองใหม่…'; paint(); return wait(20000).then(function () { x.msg = 'กำลังลองบันทึกใหม่…'; paint(); return commitOne(x, left - 1); }); }
      x.state = 'fail'; x.msg = m + (/busy/i.test(m) ? ' (ระบบปลายทางยังไม่ว่าง กด "ลองบันทึกใหม่" ได้ ส่งซ้ำไม่ทำให้ข้อมูลซ้ำ)' : ''); paint();
    }, function (e) { x.state = 'fail'; x.msg = 'บันทึกไม่สำเร็จ: ' + (e && e.message || e); paint(); });
  }
  function saveList(ids) {
    ST.phase = 'save'; paint();
    ids.reduce(function (ch, id) {
      return ch.then(function () { var x = ST.sys[id]; x.state = 'saving'; x.msg = ''; paint(); return commitOne(x, 2); });
    }, Promise.resolve()).then(function () {
      ST.phase = 'done'; ST.saved = (ST.saved || []).concat(ids);
      /* ทิ้งหน้าที่ศูนย์รายงาน/สุขภาพข้อมูลโหลดไว้ แล้วตรวจสุขภาพข้อมูลใหม่ด้วยข้อมูลล่าสุด
         หน้าของระบบที่บันทึกไม่สำเร็จเก็บไว้ เพื่อกด "ลองบันทึกใหม่" ได้โดยไม่ต้องอ่านไฟล์ใหม่ */
      ids.forEach(function (id) { if (window.HUB_FRAMES && window.HUB_FRAMES.drop) window.HUB_FRAMES.drop(id); });
      Object.keys(ST.sys).forEach(function (id) { var x = ST.sys[id]; if (x.state !== 'fail' && x.frame) { try { x.frame.remove(); } catch (e) {} x.frame = null; x.X = null; } });
      paint();
      if (ids.some(function (id) { return ST.sys[id].state === 'done'; })) memSave(ST.files.filter(function (x) { return x.code && (x.from || x.to); }));
      if (window.HUB_HEALTH) setTimeout(function () { window.HUB_HEALTH.run(); }, 1500);
    });
  }
  function dropFrames() { if (!ST || !ST.sys) return; Object.keys(ST.sys).forEach(function (id) { var x = ST.sys[id]; try { if (x.frame) x.frame.remove(); } catch (e) {} x.frame = null; x.X = null; }); }
  function reset() { dropFrames(); ST = { files: [], sys: {}, phase: 'pick', err: '', busy: false }; }

  /* ---------- หน้าจอ ---------- */
  var SYS_TXT = { wait: 'รอคิว', open: 'กำลังเปิดระบบ…', reading: 'กำลังอ่านไฟล์…', ready: 'พร้อมบันทึก', nothing: 'ไม่มีอะไรต้องบันทึก', skip: 'ข้าม', saving: 'กำลังบันทึก…', done: 'บันทึกแล้ว', fail: 'บันทึกไม่สำเร็จ', off: 'ไม่ได้บันทึก' };
  var SYS_CLS = { ready: 'ok', done: 'ok', nothing: 'na', skip: 'warn', fail: 'stale', off: 'na', wait: 'load', open: 'load', reading: 'load', saving: 'load' };
  function build() {
    if ($('imp')) return;
    var d = document.createElement('div'); d.id = 'imp'; d.className = 'hh'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'impT');
    d.innerHTML = '<div class="hh-in"><header class="hh-h"><div><h2 id="impT">เติมไฟล์รายงาน</h2><p>วางไฟล์ครั้งเดียว Hub ส่งให้ทุกระบบที่ใช้รายงานนั้น · แต่ละระบบอ่านและบันทึกด้วยวิธีเดิมของตัวเอง</p></div>' +
      '<button type="button" class="hh-x" aria-label="ปิด">✕</button></header><div id="impBody"></div></div>';
    document.body.appendChild(d);
    d.querySelector('.hh-x').onclick = close;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !d.hidden && !busyNow()) close(); });
    d.addEventListener('change', function (e) { if (e.target.id === 'impFile') { addFiles(e.target.files); e.target.value = ''; } if (e.target.dataset.on) { ST.sys[e.target.dataset.on].on = e.target.checked; paint(); } });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-imp]'); if (!b) return; var a = b.dataset.imp;
      if (a === 'read') readAll();
      if (a === 'retry') { var fl = Object.keys(ST.sys).filter(function (id) { return ST.sys[id].state === 'fail' && ST.sys[id].X; }); if (fl.length) saveList(fl); } if (a === 'save') commitAll(); if (a === 'again') { reset(); paint(); }
      if (a === 'memclear') { memClear().then(function () { APP.toast('ล้างไฟล์ที่จำไว้แล้ว'); paint(); }); }
      if (a === 'rm') { ST.files = ST.files.filter(function (x) { return x.f.name !== b.dataset.f; }); paint(); }
    });
    d.addEventListener('dragover', function (e) { if (ST && ST.phase === 'pick') { e.preventDefault(); var z = $('impDrop'); if (z) z.classList.add('on'); } });
    d.addEventListener('dragleave', function (e) { var z = $('impDrop'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('on'); });
    d.addEventListener('drop', function (e) { if (!ST || ST.phase !== 'pick') return; e.preventDefault(); var z = $('impDrop'); if (z) z.classList.remove('on'); addFiles(e.dataTransfer.files); });
  }
  function busyNow() { return ST && (ST.phase === 'read' || ST.phase === 'save'); }
  function open() { build(); if (!ST || ST.phase === 'done') reset(); $('imp').hidden = false; document.body.style.overflow = 'hidden'; paint(); memLoad().then(paint); }
  function close() { if (busyNow()) { APP.toast('กำลังทำงานอยู่ รอให้เสร็จก่อน'); return; } $('imp').hidden = true; document.body.style.overflow = ''; if (ST && ST.phase !== 'pick') reset(); }

  function paint() {
    var el = $('impBody'); if (!el || $('imp').hidden) return;
    var h = '';
    if (ST.err) h += '<p class="imp-err">' + esc(ST.err) + '</p>';
    if (ST.phase === 'pick') {
      h += (MEM.length ? '<p class="imp-note">Hub จำไฟล์ล่าสุดไว้ในเบราว์เซอร์นี้ ' + MEM.length + ' ไฟล์ ใช้เป็นรายงานคู่เมื่อวางไฟล์เดียวเพื่อแก้ไข · <button type="button" class="imp-link" data-imp="memclear">ล้าง</button></p>' : '') + '<label class="imp-drop" id="impDrop"><input type="file" id="impFile" multiple accept=".xlsx,.xls"><b>ลากไฟล์มาวาง หรือกดเพื่อเลือก</b><span>เลือกได้หลายไฟล์พร้อมกัน · ' + Object.keys(ROUTE).join(' · ') + '</span></label>';
      if (ST.busy) h += '<p class="imp-note">กำลังดูว่าเป็นรายงานอะไร…</p>';
      if (ST.files.length) {
        var ends = ST.files.filter(function (x) { return x.to; }), maxTo = ends.reduce(function (m, x) { return x.to > m ? x.to : m; }, '');
        var short = ends.filter(function (x) { return x.to < maxTo; });
        if (short.length) h += '<div class="imp-warn" role="alert"><b>⚠️ ช่วงวันที่ของไฟล์ไม่เท่ากัน</b><span>' + short.map(function (x) { return esc((x.code || x.f.name) + ' ถึง ' + dTh(x.to)); }).join(' · ') + ' — แต่ไฟล์อื่นถึง ' + esc(dTh(maxTo)) + '</span><small>ตรวจว่าดึงรายงานครบช่วงหรือยัง ถ้าตั้งใจให้ต่างกัน อ่านไฟล์ต่อได้เลย</small></div>';
        h += '<table class="hh-t"><thead><tr><th>ไฟล์</th><th>รายงาน</th><th>ช่วงวันที่</th><th>ส่งไปที่</th><th><span class="sr">เอาออก</span></th></tr></thead><tbody>' + ST.files.map(function (x) {
          var r = ROUTE[x.code] || [];
          return '<tr class="' + (r.length ? '' : 'st-stale') + '"><td data-l="ไฟล์"><b>' + esc(x.f.name) + '</b><small>' + (x.f.size / 1048576).toFixed(1) + ' MB</small></td><td data-l="รายงาน">' + esc(x.code || 'ไม่รู้จัก') + '</td>' +
            '<td data-l="ช่วงวันที่"' + (x.to && x.to < maxTo ? ' class="imp-short"' : '') + '>' + (x.from ? esc(dTh(x.from) + ' – ' + dTh(x.to)) : '—') + '</td>' +
            '<td data-l="ส่งไปที่">' + (r.length ? r.map(function (id) { return esc(nameOf(id)); }).join(', ') : '<span class="hb st-stale">ไม่มีระบบที่ใช้</span>') + '</td>' +
            '<td><button type="button" class="hh-go" data-imp="rm" data-f="' + esc(x.f.name) + '" aria-label="เอาไฟล์ ' + esc(x.f.name) + ' ออก">✕</button></td></tr>';
        }).join('') + '</tbody></table>';
        var T0 = targets(), pairNotes = Object.keys(T0).filter(function (id) { return PAIRS[id]; }).map(function (id) {
          var P = pairPlan(id, T0[id]);
          if (P.skip) return '<li class="bad"><b>' + esc(nameOf(id)) + '</b> จะถูกข้าม: ' + esc(P.skip) + '</li>';
          if (P.add.length) return '<li><b>' + esc(nameOf(id)) + '</b> ใช้ ' + P.add.map(function (m) { return esc(shortCode(m.code) + ' ที่เติมไว้เมื่อ ' + new Date(m.savedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + ' (' + rng(m) + ')'); }).join(', ') + ' เป็นรายงานคู่</li>';
          return '';
        }).filter(Boolean);
        if (pairNotes.length) h += '<div class="imp-pair"><b>รายงานคู่</b><ul>' + pairNotes.join('') + '</ul></div>';
        var n = Object.keys(T0).length;
        h += '<div class="imp-acts"><button type="button" class="btn pri" data-imp="read"' + (n && !ST.busy ? '' : ' disabled') + '>อ่านไฟล์ใน ' + n + ' ระบบ (ยังไม่บันทึก)</button></div>';
      }
    } else {
      var ids = Object.keys(ST.sys), nOn = ids.filter(function (id) { return ST.sys[id].on && ST.sys[id].state === 'ready'; }).length;
      h += '<p class="imp-note">' + (ST.phase === 'read' ? 'กำลังเปิดแต่ละระบบแบบผู้ดูแลแล้วให้ระบบอ่านไฟล์เอง ทีละระบบ… (ยังไม่บันทึกอะไร)' : ST.phase === 'review' ? 'ตรวจตัวอย่างของแต่ละระบบ แล้วเลือกระบบที่จะบันทึก' : ST.phase === 'save' ? 'กำลังบันทึกทีละระบบ อย่าปิดหน้านี้…' : 'เสร็จแล้ว · สุขภาพข้อมูลจะตรวจใหม่ให้อัตโนมัติ') + '</p>';
      h += ids.map(function (id) {
        var x = ST.sys[id], cls = SYS_CLS[x.state] || 'na';
        return '<section class="imp-sys st-' + x.state + '"><div class="imp-sh"><div><b>' + esc(nameOf(id)) + '</b><small>' + esc(x.files.map(function (y) { return y.code + (y.stored ? ' (ไฟล์ที่จำไว้)' : ''); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' + ')) + '</small></div>' +
          (ST.phase === 'review' && x.state === 'ready' ? '<label class="imp-on"><input type="checkbox" data-on="' + esc(id) + '"' + (x.on ? ' checked' : '') + '> บันทึก</label>' : '') +
          '<span class="hb st-' + cls + '">' + esc(SYS_TXT[x.state] || x.state) + '</span></div>' +
          (x.msg ? '<p class="imp-msg">' + esc(x.msg) + '</p>' : '') +
          (x.html && x.state !== 'done' ? '<details class="imp-plan"' + (x.state === 'ready' || x.state === 'nothing' ? ' open' : '') + '><summary>ตัวอย่างจากระบบ</summary><div>' + x.html + '</div></details>' : '') + '</section>';
      }).join('');
      if (ST.phase === 'review') h += '<div class="imp-acts"><button type="button" class="btn sec" data-imp="again">เริ่มใหม่</button><button type="button" class="btn pri" data-imp="save"' + (nOn ? '' : ' disabled') + '>บันทึกลง ' + nOn + ' ระบบ</button></div>';
      var nFail = ids.filter(function (id) { return ST.sys[id].state === 'fail' && ST.sys[id].X; }).length;
      if (ST.phase === 'done') h += '<div class="imp-acts">' + (nFail ? '<button type="button" class="btn sec" data-imp="retry">ลองบันทึกใหม่ (' + nFail + ' ระบบ)</button>' : '') + '<button type="button" class="btn pri" data-imp="again">เติมไฟล์ชุดใหม่</button></div>';
    }
    el.innerHTML = h;
  }

  window.HUB_IMPORT_UI = { open: open, _state: function () { return ST; } };
})();
