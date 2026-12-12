/* NIMEX Fleet Hub — ภาพรวมผู้บริหาร (exec.html)
   อ่านผลสรุปที่ผู้ดูแลเผยแพร่จาก Hub (snap.js → Apps Script v8 แท็บ Exec) · ผู้ชมไม่ต้องใช้รหัส
   หน้าหลัก: ดีขึ้น | วงแหวนผ่านเกณฑ์ | แย่ลง · เรื่องที่ต้องดู · BKK OnTime รวม/AB/CC · ตัวชี้วัดตามด้าน · ผลรายภาค
   โหมดประชุม: กดตัวชี้วัด / ภาค / DC แล้วแสดงมิตินั้นทันที (ไม่มีหน้าปก) · เรียงดี → แย่เสมอ
   สี: ผ่าน/ดีขึ้น = น้ำเงิน · เฝ้าระวัง = เหลือง (ห่างเกณฑ์ไม่เกิน 2 pt หรือผ่านแต่แย่ลง) · ไม่ผ่าน/แย่ลง = แดง
   ไม่แสดงตัวชี้วัดที่ไม่มีผลในช่วงนั้น · ไม่แสดงชื่อระบบต้นทาง */
(function () {
  'use strict';
  var API = window.HUB_API, $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var TH_ML = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var TH_D = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'], TH_DS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  function pd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dTh(s, y) { var d = pd(s); return d.getDate() + ' ' + TH_M[d.getMonth()] + (y ? ' ' + (d.getFullYear() + 543) : ''); }
  function perLabel(m, a, b) {
    var A = pd(a), B = pd(b);
    if (m === 'D') return TH_D[A.getDay()] + ' ' + A.getDate() + ' ' + TH_ML[A.getMonth()] + ' ' + (A.getFullYear() + 543);
    if (m === 'W') return (A.getMonth() === B.getMonth() ? A.getDate() : dTh(a)) + ' – ' + dTh(b, 1);
    return TH_ML[A.getMonth()] + ' ' + (A.getFullYear() + 543);
  }
  function cmpLabel(r) {
    if (!r.pa) return '';
    if (r.mode === 'D') return 'เทียบ ' + TH_DS[pd(r.pa).getDay()] + ' ' + dTh(r.pa) + ' (วันเดียวกันสัปดาห์ก่อน)';
    if (r.mode === 'W') return 'เทียบสัปดาห์ ' + dTh(r.pa) + ' – ' + dTh(r.pb);
    return 'เทียบ ' + TH_ML[pd(r.pa).getMonth()] + ' ' + (pd(r.pa).getFullYear() + 543);
  }
  var toastT; function toast(t, bad) { var e = $('exToast'); e.textContent = t; e.classList.toggle('bad', !!bad); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove('on'); }, 3200); }

  /* ---------- ชื่อ / รูปแบบตัวเลข ---------- */
  var SHORT = { 'car-pf': 'กำไร-ขาดทุน', 'car-util': 'อัตราการใช้งานรถ', 'car-pcars': 'อัตราส่วนรถทำกำไร', 'drv-drive': 'ขึ้นขับรถบริษัท', 'drv-bills': 'จัดส่งสำเร็จ (ทุกสาเหตุ)', 'drv-billsc': 'จัดส่งสำเร็จ (ตัดสาเหตุลูกค้า)',
    'flt-pa': 'เที่ยววิ่งตาม PA', 'inb-ab': 'ต้นทุนเข้ารับ AB', 'inb-cc': 'ต้นทุนเข้ารับ CC BKK', 'd2d-k2': 'จัดรถตรงเวลานัด', 'd2d-k3': 'รถเข้ารับสำเร็จ', 'd2d-k1': 'D2D สำเร็จ', 'pk-ontime': 'BKK OnTime',
    'to-k6': 'รถคงเหลือ ≥ 7,000', 'to-k7': 'ปิดบัญชีรถกระจาย', 'to-k8': 'ปิดบัญชีรถเสริม', 'ci-on': 'Check-in ตรงเวลา', 'ci-fine': 'ค่าปรับรวม', 'ci-late': 'ค่าเฉลี่ยเวลาสาย',
    'vpl-net': 'กำไร-ขาดทุน (P&L)', 'vpl-util': 'อัตราการใช้งานรถ (P&L)', 'vpl-pveh': 'รถทำกำไร (P&L)' };
  var MINI = { 'car-pf': 'กำไร', 'car-util': 'ใช้งานรถ', 'car-pcars': 'รถทำกำไร', 'drv-drive': 'ขึ้นขับ', 'drv-bills': 'จัดส่งสำเร็จ', 'drv-billsc': 'ตัดลูกค้า', 'flt-pa': 'PA ↓', 'inb-ab': 'ต้นทุน AB ↓', 'inb-cc': 'ต้นทุน CC ↓',
    'd2d-k2': 'จัดรถตรงเวลา', 'd2d-k3': 'เข้ารับสำเร็จ', 'd2d-k1': 'D2D', 'pk-ontime': 'BKK OnTime', 'to-k6': 'คงเหลือ ≥7k', 'to-k7': 'ปิดบัญชี', 'to-k8': 'รถเสริม', 'ci-on': 'Check-in', 'ci-fine': 'ค่าปรับ ↓', 'ci-late': 'สาย ↓', 'vpl-net': 'P&L', 'vpl-util': 'ใช้งาน P&L', 'vpl-pveh': 'ทำกำไร P&L' };
  function segName(k) { if (!k.parent) return ''; return /ทัน/.test(k.note || '') ? 'กลุ่มทัน Cut off' : /ตก/.test(k.note || '') ? 'กลุ่มตก Cut off' : k.seg; }
  function nameOf(k) { if (k.parent) return 'BKK OnTime · ' + segName(k); return SHORT[k.id] || String(k.name || '').replace(/ ทั่วประเทศ| Check-in Performance/g, ''); }
  function mini(k) { if (k.parent) return 'BKK ' + (segName(k).indexOf('กลุ่ม') === 0 ? segName(k).replace(' Cut off', '') : k.seg); return MINI[k.id] || nameOf(k); }
  function dimName(d) { return String(d || '').replace(/^ด้าน/, ''); }
  function dec(k) { return k.unit === '%' ? (k.dir < 0 ? 2 : 1) : k.unit === 'min' ? 1 : k.unit === 'num' ? 2 : 0; }
  function money(v) { var a = Math.abs(v), s = v < 0 ? '−' : ''; return a >= 1e6 ? s + (a / 1e6).toFixed(2) + ' ล้านบาท' : s + Math.round(a).toLocaleString('en-US') + ' บ.'; }
  function fmt(k, v) { if (v == null) return '–'; if (k.unit === '%') return v.toFixed(dec(k)) + '%'; if (k.unit === 'baht') return money(v); if (k.unit === 'min') return v.toFixed(1) + ' นาที'; return v.toFixed(2); }
  function fmtAbs(k, v) { if (k.unit === '%') return Math.abs(v).toFixed(dec(k)) + ' pt'; if (k.unit === 'baht') return money(Math.abs(v)); if (k.unit === 'min') return Math.abs(v).toFixed(1) + ' นาที'; return Math.abs(v).toFixed(2); }
  function fmtD(k, d) { if (d == null) return ''; if (Math.abs(d) < 1e-9) return '0'; return (d > 0 ? '▲ ' : '▼ ') + fmtAbs(k, d); }
  function fmtT(k) { return k.target == null ? '' : (k.dir < 0 ? '≤ ' : '≥ ') + fmt(k, k.target); }
  function better(k, d) { if (d == null || Math.abs(d) < 1e-9) return 0; return (k.dir < 0 ? d < 0 : d > 0) ? 1 : -1; }
  function band(k, ref) { return k.unit === '%' ? 2 : Math.max(Math.abs(ref || 0) * 0.05, k.unit === 'baht' ? 1000 : 0.5); }
  /* สถานะระดับตัวชี้วัด: มีเกณฑ์ → ผ่าน/เฝ้าระวัง/ไม่ผ่าน · ไม่มีเกณฑ์ → ดีขึ้น/คงที่/แย่ลง */
  function stK(k, v, pv) {
    if (v == null) return 'n';
    if (k.target != null) { var g = (v - k.target) * k.dir; if (g >= 0) return pv != null && better(k, v - pv) < 0 ? 'warn' : 'ok'; return g >= -band(k, k.target) ? 'warn' : 'bad'; }
    var b = better(k, pv == null ? null : v - pv); return b > 0 ? 'up' : b < 0 ? 'down' : 'flat';
  }
  /* สถานะระดับภาค/DC: เทียบเกณฑ์ ถ้าไม่มีเกณฑ์เทียบค่ารวมของบริษัท */
  function stU(k, v, ref) { if (v == null) return 'n'; if (k.target == null && k.unit === 'baht') return 'flat';   /* ยอดเงินรวมของภาค/DC เทียบยอดบริษัทไม่ได้ */
    var t = k.target != null ? k.target : ref; if (t == null) return 'flat'; var g = (v - t) * k.dir; return g >= 0 ? 'ok' : g >= -band(k, t) ? 'warn' : 'bad'; }
  var STT = { ok: 'ผ่าน', warn: 'เฝ้าระวัง', bad: 'ไม่ผ่าน', up: 'ดีขึ้น', down: 'แย่ลง', flat: 'คงที่', n: '–' };
  var STC = { ok: 'var(--good)', up: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)', down: 'var(--bad)', flat: 'var(--grey)', n: 'var(--dim)' };
  function chip(st, label) { return '<span class="chip c-' + st + '">' + esc(label || STT[st]) + '</span>'; }
  function dCls(k, d) { var b = better(k, d); return b > 0 ? 'd-good' : b < 0 ? 'd-bad' : 'd-flat'; }
  function sortGood(rows, k) { return rows.slice().sort(function (a, b) { return (b[1] - a[1]) * k.dir; }); }

  /* ---------- โหลดข้อมูล ---------- */
  var S = { m: ls('nimex-exec-mode') || 'W', a: null, stack: [], idx: null, rec: null, M: null };
  if (!/^[DWM]$/.test(S.m)) S.m = 'W';
  var CACHE = {};
  function load(m, a) {
    var id = m + '|' + (a || '');
    if (CACHE[id]) return Promise.resolve(CACHE[id]);
    if (!API) return Promise.reject(new Error('no api'));
    return fetch(API + '?x=exec&m=' + m + (a ? '&a=' + a : '') + '&t=' + Math.floor(Date.now() / 300000)).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) throw new Error('bad');
      CACHE[id] = d; if (d.rec) CACHE[m + '|' + d.rec.a] = d; return d;
    });
  }
  function go(m, a) {
    S.m = m; ls('nimex-exec-mode', m);
    [].forEach.call(document.querySelectorAll('.ex-seg button'), function (b) { var on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $('exMain').innerHTML = '<div class="empty">กำลังโหลด…</div>';
    return load(m, a).then(function (d) {
      S.idx = d.idx; S.rec = d.rec; S.a = d.rec ? d.rec.a : null; S.M = d.rec ? model(d.rec) : null;
      if (S.stack.length && S.M && !validStack()) S.stack = [];
      render();
    }).catch(function () { S.rec = null; S.M = null; render('เชื่อมต่อระบบข้อมูลไม่ได้ ลองใหม่อีกครั้ง'); });
  }
  function validStack() { var top = S.stack[S.stack.length - 1]; if (!top) return true; if (top.t === 'k') return !!S.M.byId[top.id]; if (top.t === 'r') return !!S.M.reg[top.id]; return !!S.M.dc[top.id]; }

  /* ---------- แบบจำลองข้อมูลของหนึ่งช่วง ---------- */
  function rkey(n) { return String(n == null ? '' : n).replace(/^ภาค/, '').replace(/\s+/g, '').toLowerCase(); }
  function dcCode(n) { var m = String(n).match(/(^|\D)(\d{3,6})(?=\D|$)/); return m ? m[2] : null; }
  function nnorm(n) { return String(n).replace(/\d{3,6}/g, '').replace(/^\s*(DC|ศูนย์|สาขา)\s*/i, '').replace(/[\s\-–()_.]/g, '').toLowerCase(); }
  function model(rec) {
    var M = { rec: rec, ks: [], byId: {}, top: [], reg: {}, dc: {}, unmatched: [] };
    (rec.kp || []).forEach(function (meta) {
      var x = rec.k[meta.id]; if (!x || x.v == null) return;
      var k = Object.assign({}, meta, x); k.d0 = k.pv != null ? k.v - k.pv : null; k.st = stK(k, k.v, k.pv); k.b = better(k, k.d0);
      M.ks.push(k); M.byId[k.id] = k; if (!k.parent) M.top.push(k);
    });
    /* ภาค: รวมชื่อที่เขียนต่างกันเล็กน้อย (ภาคใต้ / ใต้) */
    var rn = {};
    M.ks.forEach(function (k) { (k.r || []).forEach(function (r) { var key = rkey(r[0]); if (!key) return; (rn[key] = rn[key] || {})[r[0]] = ((rn[key] || {})[r[0]] || 0) + 1; }); });
    Object.keys(rn).forEach(function (key) { var o = rn[key], best = Object.keys(o).sort(function (a, b) { return o[b] - o[a] || b.length - a.length; })[0]; M.reg[key] = { key: key, name: /^ภาค|กรุงเทพ|กทม|bkk/i.test(best) ? best : 'ภาค' + best, dcs: [] }; });
    /* DC: รหัสตัวเลขเป็นตัวหลัก · ชื่อที่ไม่มีรหัสจับคู่ผ่านชื่อที่เคยเห็นพร้อมรหัส */
    var alias = {}, reg = {};
    M.ks.forEach(function (k) { (k.d || []).forEach(function (r) { var c = dcCode(r[0]); if (c) { var key = 'c' + c, nn = nnorm(r[0]); if (nn) alias[nn] = key; var o = M.dc[key] = M.dc[key] || { key: key, name: r[0] }; if (nnorm(o.name) === '' || (nn && r[0].length > o.name.length && /\D{2}/.test(r[0]))) o.name = r[0]; } }); });
    M.ks.forEach(function (k) { (k.d || []).forEach(function (r) { if (dcCode(r[0])) return; var nn = nnorm(r[0]), key = alias[nn] || ('n' + nn); if (!M.dc[key]) { M.dc[key] = { key: key, name: r[0] }; if (!alias[nn]) M.unmatched.push(r[0]); } }); });
    function canon(n) { var c = dcCode(n); if (c) return 'c' + c; var nn = nnorm(n); return alias[nn] || ('n' + nn); }
    M.canon = canon;
    M.ks.forEach(function (k) { k.dv = {}; (k.d || []).forEach(function (r) { var key = canon(r[0]); k.dv[key] = r; if (r[3]) { var rk = rkey(r[3]); (reg[key] = reg[key] || {})[rk] = (reg[key][rk] || 0) + 1; } }); k.rv = {}; (k.r || []).forEach(function (r) { k.rv[rkey(r[0])] = r; }); });
    Object.keys(M.dc).forEach(function (key) {
      var o = reg[key]; if (!o) return; var rk = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; })[0];
      if (!M.reg[rk]) M.reg[rk] = { key: rk, name: /^ภาค|กรุงเทพ|กทม|bkk/i.test(rk) ? rk : 'ภาค' + rk, dcs: [] };
      M.dc[key].reg = rk; M.reg[rk].dcs.push(key);
    });
    /* คะแนน DC (เรียงดี → แย่): สัดส่วนตัวชี้วัดที่ผ่าน → ระยะห่างจากเกณฑ์เฉลี่ย */
    var keys = Object.keys(M.dc);
    keys.forEach(function (key) {
      var ok = 0, n = 0, dist = 0;
      M.ks.forEach(function (k) { if (k.parent) return; var r = k.dv[key]; if (!r || r[1] == null) return; var ref = k.target != null ? k.target : k.v; n++; if (stU(k, r[1], k.v) === 'ok') ok++; dist += (r[1] - ref) * k.dir / (k.unit === '%' ? 1 : Math.max(Math.abs(ref) * 0.05, 1)); });
      M.dc[key].ok = ok; M.dc[key].n = n; M.dc[key].score = n ? [ok / n, dist / n] : [-1, -1e9];
    });
    /* DC ที่มีผลน้อยกว่าครึ่งของตัวชี้วัดที่มากสุด (DC เล็ก มีข้อมูลบางระบบ) เรียงต่อท้าย ไม่ขึ้นไปอยู่อันดับต้นเพราะผ่าน 1/1 */
    var maxN = Math.max.apply(null, keys.map(function (k) { return M.dc[k].n; }).concat([0]));
    keys.forEach(function (k) { M.dc[k].low = M.dc[k].n < maxN / 2; });
    var ord = keys.filter(function (k) { return M.dc[k].n; }).sort(function (a, b) { var A = M.dc[a], B = M.dc[b]; return (A.low - B.low) || B.score[0] - A.score[0] || B.score[1] - A.score[1]; });
    var rk2 = 0, prev = null; ord.forEach(function (key, i) { var s = (M.dc[key].low ? 'L' : '') + M.dc[key].score.join('|'); if (s !== prev) { rk2 = i + 1; prev = s; } M.dc[key].rank = rk2; });
    M.dcOrder = ord;
    return M;
  }

  /* ---------- วาด ---------- */
  function spark(k, w, h) {
    var s = (k.t || []).filter(function (v) { return v != null; }); if (s.length < 2) return '';
    var lo = Math.min.apply(null, s), hi = Math.max.apply(null, s), r = hi - lo || 1, pts = [], last;
    var all = k.t; all.forEach(function (v, i) { if (v == null) return; last = [(i * (w - 4) / (all.length - 1) + 2).toFixed(1), (h - 4 - (v - lo) / r * (h - 8)).toFixed(1)]; pts.push(last.join(',')); });
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="แนวโน้ม ' + esc(nameOf(k)) + '"><polyline points="' + pts.join(' ') + '" fill="none" style="stroke:var(--spark)" stroke-width="1.8" vector-effect="non-scaling-stroke"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="3" style="fill:' + (k.b < 0 ? 'var(--bad)' : 'var(--good)') + '"/></svg>';
  }
  function freshNote(M) {
    var r = M.rec, late = {};
    M.ks.forEach(function (k) { var L = r.latest && r.latest[k.sys]; if (L && L < r.b) (late[L] = late[L] || []).push(mini(k)); });
    return Object.keys(late).sort().map(function (L) { return 'ข้อมูล ' + late[L].slice(0, 4).join(', ') + (late[L].length > 4 ? ' ฯลฯ' : '') + ' ถึง ' + dTh(L); }).join(' · ');
  }
  function render(err) {
    var M = S.M, list = S.idx ? S.idx[S.m] || [] : [], i = S.a ? list.indexOf(S.a) : -1;
    $('exPrev').disabled = i <= 0; $('exNext').disabled = i < 0 || i >= list.length - 1;
    if (!M) {
      $('exPt').textContent = 'ภาพรวมผู้บริหาร'; $('exPs').textContent = '';
      $('exMain').innerHTML = '<div class="empty pn">' + esc(err || 'ยังไม่มีผลที่เผยแพร่สำหรับรอบนี้ · ผู้ดูแลเปิด NIMEX Fleet Hub แบบผู้ดูแล แล้วกด "เผยแพร่ภาพรวม"') + '</div>';
      $('exFoot').textContent = ''; return;
    }
    var r = M.rec;
    $('exPt').textContent = perLabel(r.mode, r.a, r.b);
    var fn = freshNote(M);
    $('exPs').textContent = cmpLabel(r) + (fn ? ' · ' + fn : '');
    var top = S.stack[S.stack.length - 1];
    $('exMain').innerHTML = top ? drill(M, top) : home(M);
    $('exFoot').innerHTML = 'แสดงเฉพาะตัวชี้วัดที่มีผลในช่วงนี้ · เฝ้าระวัง = ห่างเกณฑ์ไม่เกิน 2 pt หรือผ่านแต่แย่ลง · ตัวชี้วัดที่ยังไม่ตั้งเกณฑ์แสดงเป็น ดีขึ้น / แย่ลง เทียบช่วงก่อน<br>อัปเดตผลล่าสุด ' + esc(new Date(r.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }));
    bind();
  }
  function counts(ks) { var c = { g: 0, w: 0, b: 0, f: 0 }; ks.forEach(function (k) { if (k.st === 'ok' || k.st === 'up') c.g++; else if (k.st === 'warn') c.w++; else if (k.st === 'bad' || k.st === 'down') c.b++; else c.f++; }); return c; }
  function norm(k, d) { return k.unit === '%' ? Math.abs(d) : Math.abs(d) / Math.max(Math.abs(k.pv || 0), 1) * 100; }
  function movers(M) {
    var ks = M.top.filter(function (k) { return k.d0 != null && k.b; });
    var best = ks.filter(function (k) { return k.b > 0; }).sort(function (a, b) { return norm(b, b.d0) - norm(a, a.d0); }).slice(0, 3);
    var worst = ks.filter(function (k) { return k.b < 0; }).sort(function (a, b) { return norm(b, b.d0) - norm(a, a.d0); }).slice(0, 3);
    return { up: ks.filter(function (k) { return k.b > 0; }).length, down: ks.filter(function (k) { return k.b < 0; }).length, best: best, worst: worst };
  }
  function worstUnit(k) {
    var rs = (k.r || []).filter(function (x) { return x[1] != null; });
    if (rs.length >= 2) { var w = sortGood(rs, k).pop(); return 'แย่สุด ' + (S.M.reg[rkey(w[0])] ? S.M.reg[rkey(w[0])].name : w[0]) + ' ' + fmt(k, w[1]); }
    var ds = (k.d || []).filter(function (x) { return x[1] != null && (x[2] == null || x[2] >= 5); });
    if (ds.length >= 2) { var d = sortGood(ds, k).pop(); return 'แย่สุด DC ' + d[0] + ' ' + fmt(k, d[1]); }
    return '';
  }
  function watch(M) {
    var gap = function (k) { return k.target == null ? 0 : norm(k, k.v - k.target); };
    var bad = M.top.filter(function (k) { return k.st === 'bad'; }).sort(function (a, b) { return gap(b) - gap(a); });
    var rest = M.top.filter(function (k) { return k.st !== 'bad' && k.b < 0; }).sort(function (a, b) { return norm(b, b.d0) - norm(a, a.d0); });
    return bad.concat(rest).slice(0, 3).map(function (k) {
      var tag = k.st === 'bad' ? (k.b < 0 ? 'ไม่ผ่าน และแย่ลง' : 'ไม่ผ่านเกณฑ์') : k.st === 'warn' ? 'เฝ้าระวัง' : 'แย่ลงจากช่วงก่อน';
      var tx = [k.target != null ? 'เกณฑ์ ' + fmtT(k) : '', k.d0 != null ? 'เทียบช่วงก่อน ' + fmtD(k, k.d0) : '', worstUnit(k)].filter(Boolean).join(' · ');
      return { k: k, tag: tag, title: nameOf(k) + ' ' + fmt(k, k.v), text: tx };
    });
  }
  function ringSvg(c, total) {
    var C = 2 * Math.PI * 80, acc = 0, segs = [[c.g, 'var(--good)'], [c.w, 'var(--warn)'], [c.b, 'var(--bad)'], [c.f, 'var(--grey)']], out = '';
    segs.forEach(function (s) { if (!s[0]) return; var len = s[0] / total * C; out += '<circle class="arc" cx="100" cy="100" r="80" fill="none" style="stroke:' + s[1] + '" stroke-width="18" stroke-dasharray="' + Math.max(len - 3, 0.5).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-acc).toFixed(1) + '"/>'; acc += len; });
    return '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="80" fill="none" style="stroke:var(--track)" stroke-width="18"/>' + out + '<circle cx="100" cy="100" r="64" fill="none" style="stroke:var(--gold)" stroke-width=".8" stroke-dasharray="2 5" opacity=".6"/></svg>';
  }
  function bkk(M) { var p = M.byId['pk-ontime']; if (!p) { p = M.ks.filter(function (k) { return k.sys === 'pickup' && !k.parent; })[0]; } if (!p) return null; var ch = M.ks.filter(function (k) { return k.parent === p.id; }); return { p: p, ab: ch.filter(function (k) { return k.seg === 'AB'; })[0], cc: ch.filter(function (k) { return k.seg === 'CC'; })[0] }; }
  function gauge(k, label, big) {
    var C = 2 * Math.PI * 84, sz = big ? 250 : 190, v = Math.max(0, Math.min(100, k.v)), tick = '';
    if (k.target != null) { var a = k.target / 100 * 2 * Math.PI; tick = '<line x1="' + (100 + 74 * Math.cos(a)).toFixed(1) + '" y1="' + (100 + 74 * Math.sin(a)).toFixed(1) + '" x2="' + (100 + 95 * Math.cos(a)).toFixed(1) + '" y2="' + (100 + 95 * Math.sin(a)).toFixed(1) + '" style="stroke:var(--ink)" stroke-width="3"/>'; }
    var n = Array.isArray(k.n) && k.n[1] != null ? k.n[0].toLocaleString('en-US') + ' / ' + k.n[1].toLocaleString('en-US') + ' เที่ยว' : '';
    return '<button type="button" class="rb gauge" data-k="' + esc(k.id) + '" aria-label="ดูรายละเอียด ' + esc(label) + '"><div class="gw" style="width:' + sz + 'px;height:' + sz + 'px"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="84" fill="none" style="stroke:var(--track)" stroke-width="14"/><circle class="arc" cx="100" cy="100" r="84" fill="none" style="stroke:' + STC[k.st] + '" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + (v / 100 * C).toFixed(1) + ' ' + C.toFixed(1) + '"/>' + tick + '</svg>' +
      '<div class="c"><div style="font-size:' + (big ? 15 : 13) + 'px;color:' + (big ? 'var(--goldtx)' : 'var(--mut)') + '">' + esc(label) + '</div><div style="font-size:' + (big ? 52 : 38) + 'px;font-weight:700;line-height:1.05">' + esc(fmt(k, k.v)) + '</div><div class="small mut">' + esc(n) + '</div></div></div>' +
      '<div class="' + dCls(k, k.d0) + '" style="font-size:15px">' + esc(fmtD(k, k.d0) || '–') + '</div>' + chip(k.st) + '</button>';
  }
  function krow(k) {
    return '<button type="button" class="rb kr" data-k="' + esc(k.id) + '"><div style="min-width:0"><div class="nm">' + esc(nameOf(k)) + '</div><div class="small mut">' + esc((k.target != null ? 'เกณฑ์ ' + fmtT(k) : 'ยังไม่ตั้งเกณฑ์') + (k.dir < 0 ? ' · ต่ำ = ดี' : '') + (k.mtd != null ? ' · สะสมเดือน ' + fmt(k, k.mtd) : '')) + '</div></div>' +
      spark(k, 120, 32) + '<div><div class="v">' + esc(fmt(k, k.v)) + '</div><div class="small ' + dCls(k, k.d0) + '" style="text-align:right">' + esc(fmtD(k, k.d0)) + '</div></div>' + chip(k.st) + '</button>';
  }
  var COLS = { D: ['car-util', 'drv-drive', 'drv-bills', 'flt-pa', 'd2d-k1', 'd2d-k2'], W: ['car-util', 'drv-drive', 'drv-bills', 'flt-pa', 'd2d-k1', 'd2d-k2'], M: ['drv-drive', 'drv-bills', 'flt-pa', 'd2d-k1', 'ci-on', 'to-k6'] };
  function regionCols(M) {
    var has = function (k) { return k && !k.parent && (k.r || []).filter(function (x) { return x[1] != null; }).length >= 2; };
    var c = COLS[M.rec.mode].map(function (id) { return M.byId[id]; }).filter(has);
    M.top.forEach(function (k) { if (c.length < 5 && c.indexOf(k) < 0 && has(k)) c.push(k); });
    return c.slice(0, 5);
  }
  function home(M) {
    var c = counts(M.top), mv = movers(M), anyNoT = M.top.some(function (k) { return k.target == null; }), h = '';
    var li = function (k, good) { return '<button type="button" class="rb li" data-k="' + esc(k.id) + '" style="display:flex;justify-content:space-between;gap:8px;padding:12px 4px 0;border-top:1px solid var(--ln);font-size:15px">' + (good ? '<span>' + esc(nameOf(k)) + '</span><b class="d-good">' + esc(fmtD(k, k.d0)) + '</b>' : '<b class="d-bad">' + esc(fmtD(k, k.d0)) + '</b><span style="text-align:right">' + esc(nameOf(k)) + '</span>') + '</button>'; };
    h += '<section class="g3">' +
      '<div class="pn hc cd rise"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="mut">ดีขึ้น</span><span class="big" style="color:var(--good)">' + mv.up + '</span></div>' + (mv.best.map(function (k) { return li(k, 1); }).join('') || '<div class="mut small">ไม่มีตัวชี้วัดที่ดีขึ้น</div>') + '</div>' +
      '<div class="rise" style="animation-delay:.1s"><div class="ring">' + ringSvg(c, M.top.length) + '<div class="c"><div class="small mut">' + (anyNoT ? 'ผ่าน / ดีขึ้น' : 'ผ่านเกณฑ์') + '</div><div class="n">' + c.g + '<small>/' + M.top.length + '</small></div><div class="small mut">ตัวชี้วัด</div></div></div>' +
      '<div class="legend"><span><i style="background:var(--good)"></i>' + (anyNoT ? 'ผ่าน/ดีขึ้น ' : 'ผ่าน ') + c.g + '</span><span><i style="background:var(--warn)"></i>เฝ้าระวัง ' + c.w + '</span><span><i style="background:var(--bad)"></i>' + (anyNoT ? 'ไม่ผ่าน/แย่ลง ' : 'ไม่ผ่าน ') + c.b + '</span>' + (c.f ? '<span><i style="background:var(--grey)"></i>คงที่ ' + c.f + '</span>' : '') + '</div></div>' +
      '<div class="pn hc cd rise" style="animation-delay:.2s"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="big" style="color:var(--bad)">' + mv.down + '</span><span class="mut">แย่ลง</span></div>' + (mv.worst.map(function (k) { return li(k, 0); }).join('') || '<div class="mut small" style="text-align:right">ไม่มีตัวชี้วัดที่แย่ลง</div>') + '</div></section>';
    var w = watch(M);
    if (w.length) h += '<section class="g3">' + w.map(function (x) { return '<button type="button" class="rb wc cd" data-k="' + esc(x.k.id) + '"><span class="dot"></span><span><span class="tg">' + esc(x.tag) + '</span><span class="tt" style="display:block">' + esc(x.title) + '</span><span class="tx">' + esc(x.text) + '</span></span></button>'; }).join('') + '</section>';
    var B = bkk(M);
    if (B) {
      var gs = B.ab && B.cc ? [gauge(B.ab, segName(B.ab)), gauge(B.p, 'ภาพรวม', 1), gauge(B.cc, segName(B.cc))] : [gauge(B.p, 'ภาพรวม', 1)];
      var seg = B.ab && /ทัน/.test(B.ab.note || '') ? ' · AB = ลูกค้ากลุ่มทัน Cut off · CC = กลุ่มตก Cut off (แผนใหม่)' : '';
      h += '<section class="spot cd"><div class="kick">SPOTLIGHT · การเข้ารับ</div><h2>เวลาเข้ารับ BKK OnTime' + (B.p.target != null ? ' <span class="mut" style="font-size:14px;font-weight:400">· เกณฑ์ ' + esc(fmtT(B.p)) + '</span>' : '') + '</h2>' +
        '<div class="' + (gs.length > 1 ? 'g3' : '') + '" style="align-items:center;margin-top:8px">' + gs.join('') + '</div><div class="small mut" style="text-align:center;margin-top:8px">กดวงเพื่อดูราย DC' + (B.p.target != null ? ' · ขีดบนวง = เกณฑ์' : '') + esc(seg) + '</div></section>';
    }
    var dims = [], byDim = {};
    M.top.forEach(function (k) { if (k.sys === 'pickup') return; if (!byDim[k.dim]) { byDim[k.dim] = []; dims.push(k.dim); } byDim[k.dim].push(k); });
    if (dims.length) h += '<section class="g2">' + dims.map(function (d, i) { return '<div class="pn dp cd' + (dims.length % 2 && i === dims.length - 1 ? ' span2' : '') + '"><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px"><h2>' + esc(dimName(d)) + '</h2><span class="small mut">แนวโน้ม ' + ({ D: '14 วัน', W: '8 สัปดาห์', M: 'รายเดือน' })[M.rec.mode] + '</span></div>' + byDim[d].map(krow).join('') + '</div>'; }).join('') + '</section>';
    var cols = regionCols(M);
    if (cols.length) {
      var regs = Object.keys(M.reg).filter(function (key) { return cols.some(function (k) { return k.rv[key]; }); });
      var rowsR = regs.map(function (key) { var cells = cols.map(function (k) { var r = k.rv[key], st = r ? stU(k, r[1], k.v) : 'n'; return { st: st, t: r ? fmt(k, r[1]) : '–' }; }); return { key: key, cells: cells, bad: cells.filter(function (x) { return x.st === 'bad'; }).length * 10 + cells.filter(function (x) { return x.st === 'warn'; }).length }; }).sort(function (a, b) { return b.bad - a.bad; });
      h += '<section class="pn" style="padding:22px 26px"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:baseline"><h2 style="margin:0;font-size:18px">ผลรายภาค</h2><span class="small mut">เรียงภาคที่มีตัวชี้วัดไม่ผ่านมากสุดก่อน · กดชื่อภาค การ์ด หรือแถวตัวชี้วัด เพื่อเจาะดูทันที</span></div>' +
        '<div style="overflow-x:auto;margin-top:6px"><table class="ht"><thead><tr><th scope="col" style="text-align:left;width:22%">ภาค</th>' + cols.map(function (k) { return '<th scope="col">' + esc(mini(k)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rowsR.map(function (r) { return '<tr><th scope="row" style="text-align:left;font-weight:500;white-space:nowrap"><button type="button" class="lnk" data-r="' + esc(r.key) + '">' + esc(M.reg[r.key].name) + ' ›</button></th>' + r.cells.map(function (c) { return '<td><div class="cell s-' + c.st + '">' + esc(c.t) + '</div></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>';
    }
    return h;
  }

  /* ---------- โหมดประชุม: เจาะตัวชี้วัด / ภาค / DC ---------- */
  function crumbs(M) {
    var lab = function (it) { return it.t === 'k' ? nameOf(M.byId[it.id]) : it.t === 'r' ? M.reg[it.id].name : 'DC ' + M.dc[it.id].name; };
    var top = S.stack[S.stack.length - 1], nav = '';
    if (top.t === 'k') { var L = M.ks, i = L.indexOf(M.byId[top.id]), p = L[(i - 1 + L.length) % L.length], n = L[(i + 1) % L.length]; nav = '<button type="button" class="nb" data-k="' + esc(p.id) + '" data-swap="1">‹ ' + esc(nameOf(p)) + '</button><button type="button" class="nb" data-k="' + esc(n.id) + '" data-swap="1">' + esc(nameOf(n)) + ' ›</button>'; }
    return '<nav class="crumbs" aria-label="ตำแหน่งที่ดูอยู่"><div><button type="button" class="cb home" data-cr="0">ภาพรวม</button>' + S.stack.map(function (it, i) { return '<span class="sep" aria-hidden="true">›</span><button type="button" class="cb' + (i === S.stack.length - 1 ? ' cur' : '') + '" data-cr="' + (i + 1) + '">' + esc(lab(it)) + '</button>'; }).join('') + '</div><div style="display:flex;flex-wrap:wrap;gap:8px">' + nav + '<button type="button" class="nb gold" data-cr="0">กลับภาพรวม</button></div></nav>';
  }
  function tilesCls(n) { var rows = Math.ceil(n / 6) || 1; return 'grid-template-columns:repeat(' + (Math.ceil(n / rows) || 1) + ',minmax(0,1fr))'; }
  function trendSvg(k, labels) {
    var t = k.t || [], vals = t.filter(function (v) { return v != null; }); if (vals.length < 2) return '<div class="empty small">ยังมีข้อมูลไม่พอสำหรับแนวโน้ม</div>';
    var all = vals.concat(k.target != null ? [k.target] : []), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * 0.15 || 1; lo -= pad; hi += pad;
    var X = function (i) { return 54 + (t.length > 1 ? i * 570 / (t.length - 1) : 285); }, Y = function (v) { return 14 + (hi - v) / (hi - lo) * 176; }, g = '', pts = [], dots = '';
    for (var j = 0; j < 4; j++) { var v = hi - (hi - lo) * j / 3; g += '<line x1="54" x2="628" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" style="stroke:var(--ln)"/><text x="46" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end" style="fill:var(--mut2)" font-size="11">' + esc(k.unit === 'baht' ? Math.round(v / 1000).toLocaleString('en-US') + 'k' : v.toFixed(1)) + '</text>'; }
    if (k.target != null) g += '<line x1="54" x2="628" y1="' + Y(k.target).toFixed(1) + '" y2="' + Y(k.target).toFixed(1) + '" style="stroke:var(--gold)" stroke-width="1.5" stroke-dasharray="6 6"/>';
    t.forEach(function (v, i) { if (v == null) return; pts.push(X(i).toFixed(1) + ',' + Y(v).toFixed(1)); var st = k.target != null ? stU(k, v, null) : 'flat'; dots += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="5" style="fill:' + (k.target != null ? STC[st] : 'var(--mut)') + ';stroke:var(--bg)" stroke-width="2"/>'; });
    var xl = (labels || []).map(function (l, i) { return (t.length > 8 && i % 2 && i !== t.length - 1) ? '' : '<text x="' + X(i).toFixed(1) + '" y="212" text-anchor="middle" style="fill:var(--mut2)" font-size="11">' + esc(l) + '</text>'; }).join('');
    return '<svg viewBox="0 0 640 220" style="width:100%;height:250px" role="img" aria-label="แนวโน้ม ' + esc(nameOf(k)) + '">' + g + '<polyline class="arc" points="' + pts.join(' ') + '" fill="none" style="stroke:var(--mut)" stroke-width="2.5"/>' + dots + xl + '</svg>';
  }
  function drillK(M, k) {
    var h = '<div class="g12 rise"><div class="pn kbig"><div class="kick" style="text-align:left">' + esc(dimName(k.dim)) + '</div><h2 style="margin:0;font-size:28px;font-weight:600;line-height:1.3">' + esc(nameOf(k)) + '</h2><div class="v">' + esc(fmt(k, k.v)) + '</div>' +
      '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="' + dCls(k, k.d0) + '" style="font-size:20px">' + esc(fmtD(k, k.d0) || '–') + '</span>' + chip(k.st) + '</div>' +
      '<div class="small mut" style="font-size:14px">' + esc([k.target != null ? 'เกณฑ์ ' + fmtT(k) : 'ยังไม่ตั้งเกณฑ์', k.dir < 0 ? 'ต่ำ = ดี' : '', k.mtd != null ? 'สะสมเดือน ' + fmt(k, k.mtd) : '', cmpLabel(M.rec)].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="pn" style="padding:22px 26px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><h3 style="margin:0;font-size:18px">แนวโน้ม</h3><span class="small mut">' + (k.target != null ? '<span style="color:var(--goldtx)">- - -</span> เกณฑ์ · จุดสีตามสถานะ' : '') + '</span></div>' + trendSvg(k, M.rec.tl) + '</div></div>';
    var regs = (k.r || []).filter(function (x) { return x[1] != null; }), dcs = (k.d || []).filter(function (x) { return x[1] != null; });
    var regH = '', dcH = '';
    if (regs.length) {
      var sr = sortGood(regs, k), vs = sr.map(function (x) { return x[1]; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
      regH = '<div class="pn" style="padding:22px 24px"><h3 style="margin:0 0 4px;font-size:18px">รายภาค <span class="small mut" style="font-weight:400">ดี → แย่ · กดเพื่อดูภาค</span></h3>' + sr.map(function (x, i) {
        var st = stU(k, x[1], k.v), w = hi > lo ? (k.dir > 0 ? x[1] - lo : hi - x[1]) / (hi - lo) : 1, key = rkey(x[0]);
        return '<button type="button" class="rb rg" data-r="' + esc(key) + '"><span class="small mut">' + (i + 1) + '</span><span style="font-size:15px">' + esc(M.reg[key] ? M.reg[key].name : x[0]) + '</span><span style="font-size:16px;font-weight:700;text-align:right;white-space:nowrap">' + esc(fmt(k, x[1])) + '</span><span></span><div class="bar" style="background:' + STC[st] + ';width:' + (18 + w * 82).toFixed(0) + '%"></div><span style="justify-self:end">' + chip(st) + '</span></button>';
      }).join('') + '</div>';
    }
    if (dcs.length) {
      var sd = sortGood(dcs, k), dv = sd.map(function (x) { return x[1]; }), dlo = Math.min.apply(null, dv), dhi = Math.max.apply(null, dv);
      dcH = '<div class="pn" style="padding:22px 24px"><h3 style="margin:0 0 10px;font-size:18px">ทุก DC (' + sd.length + ' แห่ง) <span class="small mut" style="font-weight:400">ดี → แย่ · กดเพื่อดู DC</span></h3><div class="dcs">' + sd.map(function (x, i) {
        var st = stU(k, x[1], k.v), w = dhi > dlo ? (k.dir > 0 ? x[1] - dlo : dhi - x[1]) / (dhi - dlo) : 1, key = M.canon(x[0]);
        return '<button type="button" class="rb dcr" data-d="' + esc(key) + '"><span class="small mut">' + (i + 1) + '</span><span style="font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x[0]) + '</span><span style="font-size:14px;font-weight:600;white-space:nowrap;color:' + STC[st] + '">' + esc(fmt(k, x[1])) + '</span><span></span><div class="bar" style="background:' + STC[st] + ';width:' + (12 + w * 88).toFixed(0) + '%"></div><span></span></button>';
      }).join('') + '</div></div>';
    }
    if (regH || dcH) h += '<div class="' + (regH && dcH ? 'g12' : '') + '" style="align-items:start">' + (regH || '') + (dcH || '') + '</div>';
    return h;
  }
  function drillR(M, key) {
    var R = M.reg[key], c = { ok: 0, warn: 0, bad: 0 }, tiles = [];
    M.ks.forEach(function (k) {
      var r = k.rv[key]; if (!r || r[1] == null) return; var st = stU(k, r[1], k.v); if (c[st] != null) c[st]++;
      var all = (k.r || []).filter(function (x) { return x[1] != null; }), rk = 1; all.forEach(function (x) { if ((x[1] - r[1]) * k.dir > 0) rk++; });
      tiles.push('<button type="button" class="rb pn tile cd" data-k="' + esc(k.id) + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><span style="font-size:14px;color:var(--ink2)">' + esc(nameOf(k)) + '</span>' + chip(st) + '</div><div class="v">' + esc(fmt(k, r[1])) + '</div><div class="small mut">อันดับ ' + rk + '/' + all.length + ' ภาค</div></button>');
    });
    var dcs = R.dcs.filter(function (d) { return M.dc[d].n; }).sort(function (a, b) { return M.dc[a].rank - M.dc[b].rank; });
    var cols = M.ks.filter(function (k) { return !k.parent && dcs.some(function (d) { return k.dv[d]; }); });
    var h = '<div class="pn rise" style="padding:26px 30px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:center;gap:16px"><div><div class="kick" style="text-align:left">ภาค</div><h2 style="margin:0;font-size:34px;font-weight:600">' + esc(R.name) + '</h2><div class="small mut" style="font-size:14px">' + dcs.length + ' DC · ' + esc(perLabel(M.rec.mode, M.rec.a, M.rec.b)) + '</div></div>' +
      '<div style="display:flex;gap:12px;justify-content:center">' + [['ok', 'ผ่าน', 'var(--good)'], ['warn', 'เฝ้าระวัง', 'var(--warn)'], ['bad', 'ไม่ผ่าน', 'var(--bad)']].map(function (x) { return '<div style="text-align:center;border:1px solid ' + x[2] + ';border-radius:14px;padding:10px 18px"><div style="font-size:34px;font-weight:700;color:' + x[2] + ';line-height:1.1">' + c[x[0]] + '</div><div class="small mut">' + x[1] + '</div></div>'; }).join('') + '</div>' +
      '<div class="small mut" style="text-align:right;font-size:14px">กดการ์ดเพื่อดูตัวชี้วัด · กดชื่อ DC เพื่อดู DC</div></div>';
    if (tiles.length) h += '<div class="tiles" style="' + tilesCls(tiles.length) + '">' + tiles.join('') + '</div>';
    if (dcs.length && cols.length) h += '<div class="pn" style="padding:22px 24px"><h3 style="margin:0 0 8px;font-size:18px">DC ในภาค <span class="small mut" style="font-weight:400">ดี → แย่ (สัดส่วนที่ผ่าน → ระยะห่างจากเกณฑ์)</span></h3><div style="overflow-x:auto"><table class="ht" style="font-size:13px"><thead><tr><th scope="col" style="text-align:left;width:4%">#</th><th scope="col" style="text-align:left;width:12%">DC</th>' + cols.map(function (k) { return '<th scope="col" style="font-size:12px">' + esc(mini(k)) + '</th>'; }).join('') + '<th scope="col" style="width:6%">ผ่าน</th></tr></thead><tbody>' +
      dcs.map(function (d) { var o = M.dc[d]; return '<tr><td class="mut">' + o.rank + '</td><th scope="row" style="text-align:left"><button type="button" class="lnk" data-d="' + esc(d) + '">' + esc(o.name) + '</button></th>' + cols.map(function (k) { var r = k.dv[d], st = r ? stU(k, r[1], k.v) : 'n'; return '<td><div class="cell s-' + st + '">' + esc(r ? fmt(k, r[1]).replace(' บ.', '').replace(' นาที', '') : '–') + '</div></td>'; }).join('') + '<td style="text-align:center;color:var(--goldtx);font-weight:700">' + o.ok + '/' + o.n + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    else if (!dcs.length) h += '<div class="pn empty small">ยังไม่มีข้อมูลว่า DC ใดอยู่ในภาคนี้</div>';
    return h;
  }
  function drillD(M, key) {
    var o = M.dc[key], tiles = [];
    M.ks.forEach(function (k) {
      var r = k.dv[key]; if (!r || r[1] == null) return; var st = stU(k, r[1], k.v), all = (k.d || []).filter(function (x) { return x[1] != null; }), rk = 1; all.forEach(function (x) { if ((x[1] - r[1]) * k.dir > 0) rk++; });
      tiles.push('<button type="button" class="rb pn tile cd" data-k="' + esc(k.id) + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><span style="font-size:14px;color:var(--ink2)">' + esc(nameOf(k)) + '</span>' + chip(st) + '</div><div class="v">' + esc(fmt(k, r[1])) + '</div><div class="small mut" style="display:flex;justify-content:space-between;gap:6px"><span>' + esc(k.target != null ? 'เกณฑ์ ' + fmtT(k) : 'บริษัท ' + fmt(k, k.v)) + '</span><span>อันดับ ' + rk + '/' + all.length + '</span></div></button>');
    });
    var R = o.reg && M.reg[o.reg];
    var h = '<div class="pn rise" style="padding:26px 30px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:center;gap:16px"><div><div class="kick" style="text-align:left">DC</div><h2 style="margin:0;font-size:34px;font-weight:600">' + esc(o.name) + '</h2>' + (R ? '<button type="button" class="lnk small mut" data-r="' + esc(R.key) + '">' + esc(R.name) + ' ›</button>' : '') + '</div>' +
      '<div style="text-align:center"><div class="small mut">อันดับรวมทุกตัวชี้วัด</div><div style="font-size:60px;font-weight:700;color:var(--gold);line-height:1">' + (o.rank || '–') + '<span style="font-size:24px;color:var(--mut)">/' + M.dcOrder.length + '</span></div></div>' +
      '<div style="text-align:right"><div class="small mut">ผ่านเกณฑ์</div><div style="font-size:40px;font-weight:700">' + o.ok + '/' + o.n + '</div></div></div>';
    if (tiles.length) h += '<div class="tiles" style="' + tilesCls(tiles.length) + '">' + tiles.join('') + '</div>';
    return h;
  }
  function drill(M, top) {
    var body = top.t === 'k' ? drillK(M, M.byId[top.id]) : top.t === 'r' ? drillR(M, top.id) : drillD(M, top.id);
    return crumbs(M) + body;
  }
  function push(it, swap) { var t = S.stack.slice(0, 5), last = t[t.length - 1]; if (swap || (last && last.t === it.t)) t[t.length ? t.length - 1 : 0] = it; else t.push(it); S.stack = t; render(); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }
  function bind() {
    var main = $('exMain');
    [].forEach.call(main.querySelectorAll('[data-k]'), function (b) { b.onclick = function () { push({ t: 'k', id: b.dataset.k }, !!b.dataset.swap); }; });
    [].forEach.call(main.querySelectorAll('[data-r]'), function (b) { b.onclick = function () { push({ t: 'r', id: b.dataset.r }); }; });
    [].forEach.call(main.querySelectorAll('[data-d]'), function (b) { b.onclick = function () { push({ t: 'd', id: b.dataset.d }); }; });
    [].forEach.call(main.querySelectorAll('[data-cr]'), function (b) { b.onclick = function () { S.stack = S.stack.slice(0, +b.dataset.cr); render(); }; });
  }

  /* ---------- เริ่ม ---------- */
  [].forEach.call(document.querySelectorAll('.ex-seg button'), function (b) { b.onclick = function () { if (b.dataset.m !== S.m) go(b.dataset.m); }; });
  $('exPrev').onclick = function () { var L = S.idx[S.m] || [], i = L.indexOf(S.a); if (i > 0) go(S.m, L[i - 1]); };
  $('exNext').onclick = function () { var L = S.idx[S.m] || [], i = L.indexOf(S.a); if (i >= 0 && i < L.length - 1) go(S.m, L[i + 1]); };
  /* ธีม: กลางคืน (ค่าเริ่มต้น) / สว่าง / กรมท่า · จำในเบราว์เซอร์ */
  var THEME_BG = { dark: '#061629', light: '#f3f5f8', navy: '#1b3a63' };
  function setTheme(t) {
    if (!THEME_BG[t]) t = 'dark';
    if (t === 'dark') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    try { localStorage.setItem('nimex-exec-theme', t); } catch (e) {}
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = THEME_BG[t];
    [].forEach.call(document.querySelectorAll('.ex-theme button'), function (b) { var on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  [].forEach.call(document.querySelectorAll('.ex-theme button'), function (b) { b.onclick = function () { setTheme(b.dataset.t); }; });
  setTheme(document.documentElement.dataset.theme || 'dark');
  $('exShare').onclick = function () { if (window.HUB_EXEC_EXPORT) window.HUB_EXEC_EXPORT.open(); else toast('กำลังโหลดเครื่องมือส่งออก…'); };
  window.HUB_EXEC = { state: S, model: model, fmt: fmt, fmtD: fmtD, fmtT: fmtT, nameOf: nameOf, mini: mini, dimName: dimName, stK: stK, stU: stU, STT: STT, perLabel: perLabel, cmpLabel: cmpLabel, sortGood: sortGood, watch: watch, movers: movers, counts: counts, bkk: bkk, segName: segName, regionCols: regionCols, rkey: rkey, toast: toast, esc: esc, render: render, go: go };
  var sc = document.createElement('script'); sc.src = 'exec-export.js?v=2'; sc.async = true; document.body.appendChild(sc);
  go(S.m);
})();
