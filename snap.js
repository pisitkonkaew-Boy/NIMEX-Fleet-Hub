/* NIMEX Fleet Hub — ส่งผลสรุปให้หน้า "ภาพรวมผู้บริหาร" (exec.html) · เฉพาะผู้ดูแล (#admin)
   ใช้ตัวเชื่อมเดียวกับศูนย์รายงาน (HUB_REPORT._calc + HUB_FRAMES) จึงได้ตัวเลขชุดเดียวกันทุกตัว
   ส่งทีละช่วงรายงาน (Daily / Weekly / Monthly) ไปเก็บใน Sheet ของ Hub แท็บ Exec (Code.gs v8, POST a:'exec')
   ผู้บริหารเปิด exec.html แล้วอ่านผลที่เก็บไว้ทันที ไม่ต้องโหลด 13 ระบบ และไม่ต้องใช้รหัส
   ส่งเองเบื้องหลังเมื่อผู้ดูแลเปิด Hub และส่งครั้งล่าสุดนานกว่า AUTO_H ชั่วโมง · กดส่งเองได้ที่ปุ่ม "เผยแพร่ภาพรวม" */
(function () {
  'use strict';
  var R = window.HUB_REPORT, F = window.HUB_FRAMES, AD = window.HUB_ADAPTERS, DT = window.HUB_DATE;
  if (!R || !F || !AD || !DT) return;
  var APP = function () { return window.HUB_APP; };
  var LS = 'nimex-hub-exec-pub', AUTO_H = 6, START_M = '2026-10';
  var BACK = { D: 6, W: 4, M: 3 }, TREND = { D: 14, W: 8, M: 6 };
  var iso = DT.iso, pd = DT.pd, addD = DT.addD;
  var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ---------- ช่วงรายงาน (สูตรเดียวกับ report.js) ---------- */
  function dow(s) { return pd(s).getDay(); }
  function prevWork(s) { var d = addD(s, -1); while (dow(d) === 0) d = addD(d, -1); return d; }
  function monday(s) { var d = pd(s), w = d.getDay(); d.setDate(d.getDate() - (w === 0 ? 6 : w - 1)); return iso(d); }
  function monthEnd(s) { var d = pd(s); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }
  function prevMonth(s) { var d = pd(s); return iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)); }
  function period(mode, ref) { return R._period(mode, ref); }
  function prevOf(p) {
    if (p.mode === 'D') { var d = prevWork(p.a); return { mode: 'D', a: d, b: d }; }
    if (p.mode === 'W') return { mode: 'W', a: addD(p.a, -7), b: addD(p.b, -7) };
    var f = prevMonth(p.a); return { mode: 'M', a: f, b: monthEnd(f) };
  }
  function back(p, n) { var o = [p]; for (var i = 1; i < n; i++) o.unshift(prevOf(o[0])); return o; }
  function shortLabel(p) { var A = pd(p.a); if (p.mode === 'D') return A.getDate() + ' ' + TH_M[A.getMonth()]; if (p.mode === 'W') return A.getDate() + ' ' + TH_M[A.getMonth()]; return TH_M[A.getMonth()] + ' ' + String(A.getFullYear() + 543).slice(2); }
  function defaultRef(mode, L) {
    if (mode === 'D') return dow(L) === 0 ? prevWork(L) : L;
    if (mode === 'W') return dow(L) === 6 ? L : addD(monday(L), -7);
    return L === monthEnd(L) ? L : prevMonth(L);
  }

  /* ---------- KPI: ตารางเดียวกับศูนย์รายงาน + BKK OnTime แยก AB / CC ---------- */
  function kpiList() {
    var base = (Array.isArray(window.HUB_SHARED_KPIS) && window.HUB_SHARED_KPIS.length ? window.HUB_SHARED_KPIS : window.HUB_KPIS) || [];
    var out = [];
    base.forEach(function (k) {
      if (k.on === false || !AD[k.sys] || !AD[k.sys].metrics[k.key]) return;
      out.push(k);
      if (k.sys === 'pickup' && k.key === 'ontime') ['AB', 'CC'].forEach(function (s) {
        out.push({ id: k.id + '-' + s.toLowerCase(), dim: k.dim, sys: k.sys, key: 'ontime' + s, name: k.name + ' · ' + s, modes: k.modes, unit: k.unit, dir: k.dir, target: k.target, parent: k.id, seg: s });
      });
    });
    return out;
  }
  function meta(k) { var o = { id: k.id, dim: k.dim, sys: k.sys, name: k.name, unit: k.unit, dir: k.dir, target: k.target === '' || k.target == null || !isFinite(+k.target) ? null : +k.target }; if (k.parent) { o.parent = k.parent; o.seg = k.seg; } return o; }
  function r2(v) { return typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : null; }
  function rows(list, dcr) { return (list || []).filter(function (x) { return x && x[0] != null && x[0] !== '' && r2(x[1]) != null; }).map(function (x) { var o = [String(x[0]), r2(x[1]), x[2] == null ? null : Math.round(x[2])]; if (dcr) o.push(dcr[x[0]] == null ? null : String(dcr[x[0]])); return o; }); }

  /* ---------- สร้างผลหนึ่งช่วง ---------- */
  function record(mode, p, list, latest) {
    var ks = list.filter(function (k) { return String(k.modes || '').indexOf(mode) >= 0; });
    /* Daily เทียบวันเดียวกันของสัปดาห์ก่อน (ตกลงกับเจ้าของ 12 ธ.ค.) · Weekly/Monthly เทียบช่วงก่อนหน้า */
    var pp = mode === 'D' ? { mode: 'D', a: addD(p.a, -7), b: addD(p.b, -7) } : prevOf(p), tps = back(p, TREND[mode]).filter(function (x) { return mode !== 'M' || x.a.slice(0, 7) >= START_M; });
    var rec = { v: 1, mode: mode, a: p.a, b: p.b, pa: pp.a, pb: pp.b, at: new Date().toISOString(), latest: latest, kp: [], k: {}, tl: tps.map(shortLabel) };
    return ks.reduce(function (ch, k) {
      return ch.then(function () {
        var mt = mode === 'D' ? { mode: 'M', a: p.a.slice(0, 8) + '01', b: p.b } : null;   /* Daily: ยอดสะสมตั้งแต่ต้นเดือน */
        return Promise.all([R._calc(k, p), R._calc(k, pp), mt ? R._calc(k, mt) : null].concat(tps.map(function (x) { return R._calc(k, x); }))).then(function (res) {
          var c = res[0], q = res[1], md = res[2];
          if (!c || c.v == null) return;   /* ไม่มีผลในช่วงนี้ → ไม่ส่ง (หน้าแสดงผลจะไม่แสดง) */
          rec.kp.push(meta(k));
          rec.k[k.id] = { v: r2(c.v), pv: q ? r2(q.v) : null, n: Array.isArray(c.n) ? c.n.map(function (x) { return x == null ? null : Math.round(x); }) : null, note: c.note || '',
            r: rows(c.region), d: rows(c.dc, c.dcr || {}), pr: q ? rows(q.region) : [], pdc: q ? rows(q.dc).map(function (x) { return [x[0], x[1]]; }) : [],
            mtd: md ? r2(md.v) : null, t: res.slice(3).map(function (x) { return x ? r2(x.v) : null; }) };
        });
      });
    }, Promise.resolve()).then(function () { return rec; });
  }

  /* ---------- ส่ง ---------- */
  var RUNNING = false;
  function say(t, bad) { var A = APP(); if (A && A.toast) A.toast(t, bad); }
  function run(opt) {
    opt = opt || {};
    if (RUNNING) { if (!opt.quiet) say('กำลังเผยแพร่ภาพรวมอยู่…'); return Promise.resolve(false); }
    var A = APP(), key = A && A.storedKey && A.storedKey();
    if (!window.HUB_API) return Promise.resolve(false);
    if (!key) {   /* กดเองแต่ยังไม่มีรหัสในเบราว์เซอร์นี้ → ถามรหัสผู้ดูแลก่อน (กล่องเดียวกับการบันทึกอื่นของ Hub) */
      if (opt.quiet || !A || !A.getKey) return Promise.resolve(false);
      return A.getKey().then(function () { return run(opt); }, function () { return false; });
    }
    RUNNING = true; setBtn('กำลังโหลดระบบ…');
    var list = kpiList(), syss = {}; list.forEach(function (k) { syss[k.sys] = 1; });
    var names = Object.keys(syss), first = !ls(LS);
    return Promise.all(names.map(function (s) { return F.load(s); })).then(function (ws) {
      var latest = {};
      names.forEach(function (s, i) { try { if (ws[i]) latest[s] = AD[s].latest(ws[i]); } catch (e) {} });
      var jobs = [];
      ['D', 'W', 'M'].forEach(function (m) {
        var L = names.filter(function (s) { return latest[s] && list.some(function (k) { return k.sys === s && String(k.modes).indexOf(m) >= 0; }); }).map(function (s) { return latest[s]; }).sort().pop();
        if (!L) return;
        var p = period(m, defaultRef(m, L)), ps = back(p, opt.backfill || first ? BACK[m] : 2);
        ps.forEach(function (x) { if (m !== 'M' || x.a.slice(0, 7) >= START_M) jobs.push(x); });
      });
      var done = 0, fail = 0;
      return jobs.reduce(function (ch, p) {
        return ch.then(function () {
          setBtn('กำลังเผยแพร่ ' + (done + 1) + '/' + jobs.length + '…');
          return record(p.mode, p, list, latest).then(function (rec) {
            if (!Object.keys(rec.k).length) { done++; return; }
            return A.post({ a: 'exec', key: key, rec: rec }).then(function (d) { done++; if (!d || !d.ok) { fail++; console.warn('[exec]', p, d); } }).catch(function () { done++; fail++; });
          });
        });
      }, Promise.resolve()).then(function () {
        if (!fail) ls(LS, { at: Date.now(), n: jobs.length });
        if (!opt.quiet || fail) say(fail ? 'เผยแพร่ภาพรวมไม่ครบ ' + fail + ' ช่วง (Apps Script ของ Hub ต้องเป็น v8)' : 'เผยแพร่ภาพรวมผู้บริหารแล้ว ' + jobs.length + ' ช่วงรายงาน', !!fail);
        return !fail;
      });
    }).catch(function (e) { console.warn('[exec]', e); say('เผยแพร่ภาพรวมไม่สำเร็จ', true); return false; })
      .then(function (ok) { RUNNING = false; setBtn(); return ok; });
  }
  function setBtn(t) { var b = document.getElementById('pubExec'); if (!b) return; var s = b.querySelector('span'); if (s) s.textContent = t || 'เผยแพร่ภาพรวม'; b.disabled = !!t; }
  function label() { var o = ls(LS); if (!o) return 'ยังไม่เคยเผยแพร่'; var m = Math.round((Date.now() - o.at) / 60000); return m < 60 ? 'เผยแพร่ล่าสุด ' + m + ' นาทีที่แล้ว' : 'เผยแพร่ล่าสุด ' + Math.round(m / 60) + ' ชม.ที่แล้ว'; }
  function due() { var o = ls(LS); return !RUNNING && (!o || Date.now() - o.at > AUTO_H * 36e5); }

  window.HUB_EXEC_PUB = { run: run, label: label, _record: record, _kpis: kpiList };
  if (window.HUB_APP && window.HUB_APP.refreshHero) window.HUB_APP.refreshHero();
  if (due()) setTimeout(function () { if (due()) run({ quiet: true }); }, 8000);
})();
