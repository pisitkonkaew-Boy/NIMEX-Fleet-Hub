/* NIMEX Fleet Hub — สรุปรถเข้ารับ + ต้นทุน · ภาพแบบยาว (ใช้คู่กับ pickcost.js)
   svg(A, M, X, opt) → ภาพกว้าง 1240 สูงตามหัวข้อที่เลือก · opt.job / opt.late / opt.route = แสดงหัวข้อ 4 / 5 / 6
   find(M, X) → เรื่องสำคัญ แสดงบนหน้าจอผู้ดูแลเท่านั้น ไม่อยู่ในภาพและข้อความที่ส่งออก */
(function () {
  'use strict';
  var C = { navy: '#0a2a5e', gold: '#f0b90b', ink: '#0f1d36', mut: '#5d6b85', line: '#e3e8f2', good: '#1d57b8', goodB: '#e3ecfb', bad: '#d92626', badB: '#fde6e6', flat: '#8e9bb3', flatB: '#eef1f6', AB: '#e08a00', CC: '#0ea5e9' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var N = function (v) { return Math.round(v).toLocaleString('en-US'); }, f2 = function (v) { return v == null ? '–' : v.toFixed(2); }, pc = function (a) { return a && a[1] ? a[0] / a[1] * 100 : null; }, pp = function (a) { return a && a[1] ? a[2] / a[1] * 100 : null; };
  var df = function (a, b) { return a == null || b == null ? null : +(+a.toFixed(2) - +b.toFixed(2)).toFixed(2); }, ch = function (a, b) { return a == null || !b ? null : (a - b) / b * 100; };
  var dt = function (d) { return d == null ? '–' : Math.abs(d) < .005 ? 'เท่าเดิม' : (d > 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(2); };
  var co = function (d, r) { return d == null || Math.abs(d) < .005 || !r ? C.flat : d * r > 0 ? C.good : C.bad; }, cb = function (d, r) { return d == null || Math.abs(d) < .005 || !r ? C.flatB : d * r > 0 ? C.goodB : C.badB; };
  var cp = function (v) { return v == null ? '–' : Math.abs(v) < .05 ? '0.0%' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%'; };
  var mil = function (v) { return v >= 1e6 ? (v / 1e6).toFixed(2) + ' ล้าน' : N(v); };
  function excess(M) {
    var E = []; M.dcs.forEach(function (d) { ['AB', 'CC'].forEach(function (g) { var a = M.cost[g].dc[d.c].c; if (a) E.push({ n: d.n, c: d.c, g: g, v: a.cost - a.revenue * M.kpi / 100, rv: a.revenue, p: a.pct }); }); });
    E.sort(function (a, b) { return b.v - a.v; }); var t = M.cost.total.c; return { list: E, net: t ? t.cost - t.revenue * M.kpi / 100 : 0, pos: E.reduce(function (s, e) { return s + Math.max(0, e.v); }, 0) };
  }
  function exOf(t, k) { return ['AB', 'CC'].reduce(function (s, g) { return s + t[g][2] - t[g][1] * k / 100; }, 0); }

  /* ---------- เรื่องสำคัญ (กฎคงที่ · เฉพาะหน้าจอ) ---------- */
  function find(M, X) {
    var o = [], E = excess(M), e = E.list[0], T = M.cost.total.c, J = X.job;
    if (e && e.v > 0 && T) {
      var low = 0, all = 0, j = e.g === 'AB' ? 0 : 2; (X.heat.dc[e.c] || []).forEach(function (h) { if (h[j + 1]) { all++; if (h[j] / h[j + 1] < .5) low++; } });
      o.push([e.g + ' ' + e.n + ' คือจุดที่ค่าจ้างเกิน KPI มากสุด', 'เกิน ' + N(e.v) + ' บาท = ' + Math.round(e.v / E.pos * 100) + '% ของส่วนที่เกิน ขณะที่มีรายได้ ' + (e.rv / T.revenue * 100).toFixed(1) + '% ของทั้งหมด' + (low ? ' · ตรงเวลาไม่ถึงครึ่ง ' + low + ' จาก ' + all + ' ช่วง' : '')]);
    }
    if (X.type && X.type[0]) { var xc = exOf(X.type[0].C, M.kpi), xp = exOf(X.type[0].P, M.kpi), rc = X.type[0].C.AB[1] + X.type[0].C.CC[1]; if (xc + xp > 0 && T) o.push([(xc >= xp ? 'รถบริษัท' : 'รถร่วม') + ' เป็นส่วนใหญ่ของค่าจ้างที่เกิน KPI', 'รถบริษัทเกิน ' + N(xc) + ' บาท (รายได้ ' + (rc / T.revenue * 100).toFixed(1) + '% ของทั้งหมด) · รถร่วมเกิน ' + N(xp) + ' บาท · CC รถบริษัท ' + f2(pp(X.type[0].C.CC)) + '% เทียบ รถร่วม ' + f2(pp(X.type[0].P.CC)) + '%']); }
    var g = ['AB', 'CC'].filter(function (k) { return M.cost[k].d != null; }).sort(function (a, b) { return Math.abs(M.cost[b].d) - Math.abs(M.cost[a].d); })[0];
    if (g && J[0] && J[1]) {
      var d = M.cost[g].d, di = df(pp(J[0].IN[g]), pp(J[1].IN[g])), r = ch(J[0].DI[g][1], J[1].DI[g][1]), mix = di != null && d * di < 0;
      o.push(['% ค่าจ้าง ' + g + (d > 0 ? ' ขึ้น ' : ' ลง ') + Math.abs(d).toFixed(2) + ' จุด' + (mix ? ' มาจากสัดส่วนงานในสาย ไม่ใช่งานเข้ารับอย่างเดียว' : ''), 'เข้ารับอย่างเดียว ' + f2(pp(J[1].IN[g])) + '% → ' + f2(pp(J[0].IN[g])) + '% · รายได้ในสาย ' + N(J[1].DI[g][1]) + ' → ' + N(J[0].DI[g][1]) + ' บาท' + (r != null && Math.abs(r) > 50 ? ' (' + cp(r) + ' ควรตรวจข้อมูลก่อนนำเสนอ)' : '')]);
    }
    return o.slice(0, 3);
  }

  /* ---------- ภาพ ---------- */
  function svg(A, M, X, H) {
    var K = M.kpi, W = 1240, m = 36, IW = W - 2 * m, y = 0, S = '', num = 0, opt = H.opt || {};
    var T = function (x, y, s, z, w, c, a) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '" font-weight="' + (w || 400) + '" fill="' + (c || C.ink) + '"' + (a ? ' text-anchor="' + a + '"' : '') + '>' + esc(s) + '</text>'; };
    var R = function (x, y, w, h, r, f, e) { return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(0, w) + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (e || '') + '/>'; };
    var L = function (x1, y1, x2, y2, c, w, e) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (c || C.line) + '" stroke-width="' + (w || 1) + '" ' + (e || '') + '/>'; };
    var cv = document.createElement('canvas').getContext('2d'), tw = function (s, z, w) { cv.font = (w || 400) + ' ' + z + 'px Prompt, sans-serif'; return cv.measureText(String(s)).width; };
    var fit = function (s, z, w, mx) { s = String(s); if (tw(s, z, w) <= mx) return s; while (s.length && tw(s + '…', z, w) > mx) s = s.slice(0, -1); return s.replace(/[\s(\-]+$/, '') + '…'; };
    var NM = {}; M.dcs.forEach(function (d) { NM[d.c] = d.n; }); var sn = function (c) { return String(c).split('/').map(function (x) { return (NM[x] || x).replace('พุทธมณฑลสาย 3', 'สาย 3'); }).join('/'); };
    var sec = function (h, no, t, q) { var s = R(m, y, IW, h, 16, '#fff', ' stroke="' + C.line + '"'), x = m + 24; if (no) { num++; s += '<circle cx="' + (x + 15) + '" cy="' + (y + 36) + '" r="15" fill="' + C.navy + '"/>' + T(x + 15, y + 42, num, 17, 700, '#fff', 'middle'); x += 42; } S += s + T(x, y + 43, t, 23, 700) + T(m + IW - 24, y + 42, q, 16, 400, C.mut, 'end'); };
    var tag = function (x, y, g) { return g === 'AB' || g === 'CC' ? R(x, y - 16, 38, 22, 6, C[g]) + T(x + 19, y + .5, g, 14, 700, '#fff', 'middle') : T(x, y, g, 13, 700, C.mut); };
    var kind = function (x, y, k) { var t = { C: 'บริษัท', P: 'รถร่วม', M: 'ผสม', U: 'ไม่ทราบ' }[k]; return R(x, y - 16, 58, 22, 11, k === 'C' ? C.navy : C.flatB) + T(x + 29, y, t, 13.5, 600, k === 'C' ? '#fff' : C.mut, 'middle'); };
    /* หัว */
    S += R(0, 0, W, 150, 0, 'url(#plH)') + R(0, 150, W, 4, 0, C.gold) + R(m, 28, 150, 94, 12, '#fff') + '<image href="' + A.logo + '" x="' + (m + 8) + '" y="32" width="134" height="86" preserveAspectRatio="xMidYMid meet"/>' + T(210, 62, 'สรุปผล' + H.mode + ' · แบบละเอียด', 34, 700, '#fff') + T(210, 96, 'รถเข้ารับสินค้า และต้นทุนงานเข้ารับ · BKK ' + M.dcs.length + ' DC · AB / CC', 20, 400, '#d8e3f6') + T(210, 130, H.range, 21, 600, C.gold); y = 174;
    /* การ์ด 3×3: รายได้ / Ontime / % ค่าจ้าง · รวม AB CC */
    var cw = (IW - 32) / 3, card = function (r, i, o) {
      var x = m + i * (cw + 16), yy = y + r * 152, s = o.d == null ? 'ไม่มีช่วงก่อนหน้า' : o.dt, z = o.d == null ? 13 : 17, b = tw(s, z, 700) + 24;
      S += R(x, yy, cw, 138, 14, '#fff', ' stroke="' + C.line + '"') + R(x, yy, cw, 6, 3, r === 1 ? C.navy : C.gold) + '<circle cx="' + (x + 26) + '" cy="' + (yy + 33) + '" r="7" fill="' + [C.navy, C.AB, C.CC][i] + '"/>' + T(x + 42, yy + 39, o.t, 18, 400, C.mut) + T(x + 20, yy + 88, o.v, 40, 700) +
        R(x + cw - 18 - b, yy + 58, b, 30, 15, cb(o.d, o.dir)) + T(x + cw - 18 - b / 2, yy + 79, s, z, 700, co(o.d, o.dir), 'middle') + T(x + 20, yy + 119, o.sub, 15, 400, C.mut) + (o.pv ? T(x + cw - 20, yy + 119, 'ก่อนหน้า ' + o.pv, 15, 400, C.mut, 'end') : '');
    };
    var on2 = function (k) { var a = M.on.AB[k], b = M.on.CC[k]; return a || b ? [0, 1].map(function (i) { return (a ? a[i] : 0) + (b ? b[i] : 0); }) : null; };
    ['total', 'AB', 'CC'].forEach(function (g, i) {
      var nm = ['รวม', 'AB แห้ง', 'CC เย็น'][i], c = M.cost[g].c, p = M.cost[g].p, r = c && p ? ch(c.revenue, p.revenue) : null, rr = r == null ? null : +r.toFixed(1);
      card(0, i, { t: 'รายได้ (บาท) ' + nm, v: c ? mil(c.revenue) : '–', d: rr, dt: rr ? (rr > 0 ? '▲ ' : '▼ ') + Math.abs(rr).toFixed(1) + '%' : 'เท่าเดิม', dir: 1, pv: p ? mil(p.revenue) : '', sub: c ? N(c.trips) + ' ใบรายการ' : 'ไม่มีข้อมูล' });
      var a = i ? M.on[g].n : on2('n'), b = i ? M.on[g].p : on2('p'), d = df(pc(a), pc(b)); card(1, i, { t: 'Ontime % ' + nm, v: pc(a) == null ? '–' : f2(pc(a)) + '%', d: d, dt: dt(d) + (d ? ' จุด' : ''), dir: 1, pv: pc(b) == null ? '' : f2(pc(b)) + '%', sub: a ? N(a[0]) + '/' + N(a[1]) + ' เที่ยว' : 'ไม่มีเที่ยว' });
      var q = M.cost[g]; card(2, i, { t: '% ค่าจ้างต่อรายได้ ' + nm, v: q.v == null ? '–' : f2(q.v) + '%', d: q.d, dt: dt(q.d) + (q.d ? ' จุด' : ''), dir: -1, pv: q.pv == null ? '' : f2(q.pv) + '%', sub: c ? 'ค่าจ้าง ' + N(c.cost) + (i ? '' : ' · KPI ≤ ' + f2(K) + '%') : 'ไม่มีข้อมูล' });
    }); y += 3 * 152 + 2;
    /* ราย DC */
    var nd = M.dcs.length; sec(108 + nd * 46, 0, 'ผลราย DC', '▲▼ = เทียบช่วงก่อน (จุด)'); var cx = [330, 555, 780, 1005].map(function (v) { return m + v; });
    ['Ontime % AB', 'Ontime % CC', '% ค่าจ้าง AB', '% ค่าจ้าง CC'].forEach(function (h, i) { S += T(cx[i], y + 80, h, 16, 600, C.mut, 'middle'); });
    M.dcs.forEach(function (d, i) { var yy = y + 96 + i * 46; S += L(m + 20, yy, m + IW - 20, yy) + T(m + 24, yy + 30, d.n + ' (' + d.c + ')', 18.5, 600); [[M.on.AB.dc[d.c], 1], [M.on.CC.dc[d.c], 1], [M.cost.AB.dc[d.c], -1], [M.cost.CC.dc[d.c], -1]].forEach(function (v, j) { var o = v[0]; if (o.v == null) { S += T(cx[j], yy + 30, '–', 18, 400, C.flat, 'middle'); return; } S += T(cx[j] - 6, yy + 30, f2(o.v) + '%', 19, 700, C.ink, 'end') + T(cx[j] + 6, yy + 30, dt(o.d), 16, 600, co(o.d, v[1])); }); }); y += 124 + nd * 46;
    /* ปริมาณ */
    sec(268, 0, 'ปริมาณงานและค่าจ้าง', 'เปลี่ยนแปลงเทียบช่วงก่อน');
    var V = [['revenue', 'รายได้ (บาท)', 1], ['cost', 'ค่าจ้าง (บาท)', -1], ['trips', 'ใบรายการ', 0], ['points', 'จุดเข้ารับ', 0], ['bills', 'บิล', 1], ['boxes', 'กล่อง', 1], ['unit', 'ค่าจ้าง/บิล (บาท)', -1]], vw = (IW - 178) / 7;
    V.forEach(function (v, i) { S += T(m + 154 + vw * (i + .5), y + 80, v[1], 15.5, 600, C.mut, 'middle'); });
    ['AB', 'CC'].forEach(function (g, j) { var yy = y + 96 + j * 82, a = M.cost[g].c; S += L(m + 20, yy, m + IW - 20, yy) + tag(m + 24, yy + 46, g) + T(m + 70, yy + 46, g === 'AB' ? 'แห้ง' : 'เย็น', 18, 600); V.forEach(function (v, i) { var x = m + 154 + vw * (i + .5), z = M.cost[g].ch[v[0]], q = !a ? '–' : v[0] === 'unit' ? (a.bills ? (a.cost / a.bills).toFixed(2) : '–') : N(a[v[0]]); S += T(x, yy + 35, q, 18.5, 700, C.ink, 'middle') + T(x, yy + 61, cp(z), 16, 600, z != null && Math.abs(z) < .05 ? C.flat : co(z, v[2]), 'middle'); }); }); y += 284;
    /* 1 แนวโน้ม */
    var tr = X.trend, n = tr.length; sec(372, 1, 'แนวโน้ม ' + n + ' ' + H.unit, 'แย่ครั้งเดียว หรือแย่ต่อเนื่อง');
    var line = function (x, w, ti, key, kp) {
      var all = []; tr.forEach(function (r) { ['AB', 'CC'].forEach(function (g) { if (r[key + g] != null) all.push(r[key + g]); }); }); if (kp) all.push(kp);
      var lo = Math.min.apply(0, all), hi = Math.max.apply(0, all), st = [2, 5, 10, 20].filter(function (s) { return (hi - lo) / s <= 5; })[0] || 25; lo = Math.max(0, Math.floor((lo - st * .4) / st) * st); hi = Math.ceil((hi + st * .4) / st) * st; if (!kp) hi = Math.min(100, hi);
      var x0 = x + 52, x1 = x + w - 30, y0 = y + 118, y1 = y + 304, PX = function (i) { return n < 2 ? (x0 + x1) / 2 : x0 + 18 + (x1 - x0 - 36) * i / (n - 1); }, PY = function (v) { return y1 - (v - lo) / (hi - lo) * (y1 - y0); };
      S += T(x, y + 80, ti, 17.5, 600) + tag(x + w - 160, y + 80, 'AB') + tag(x + w - 74, y + 80, 'CC'); for (var v = lo; v <= hi + 1e-6; v += st) S += L(x0, PY(v), x1, PY(v)) + T(x0 - 8, PY(v) + 5, v + '%', 14, 400, C.mut, 'end');
      if (kp) S += L(x0, PY(kp), x1, PY(kp), C.bad, 2, 'stroke-dasharray="6 5"') + T(x1, PY(kp) + 18, 'KPI ' + kp + '%', 14, 600, C.bad, 'end');
      tr.forEach(function (r, i) { S += T(PX(i), y1 + 26, r.l, n > 8 ? 12.5 : 14.5, i === n - 1 ? 700 : 400, i === n - 1 ? C.ink : C.mut, 'middle'); });
      ['AB', 'CC'].forEach(function (g) {
        var run = [], flush = function () { if (run.length > 1) S += '<polyline fill="none" stroke="' + C[g] + '" stroke-width="3.5" stroke-linejoin="round" points="' + run.join(' ') + '"/>'; run = []; };
        tr.forEach(function (r, i) { var v = r[key + g]; if (v == null) flush(); else run.push(PX(i) + ',' + PY(v)); }); flush();
      });
      ['AB', 'CC'].forEach(function (g, j) { tr.forEach(function (r, i) { var v = r[key + g], o = r[key + (j ? 'AB' : 'CC')]; if (v == null) return; var gap = o == null ? 99 : Math.abs(PY(v) - PY(o)), up = o == null || v > o || (v === o && !j) || (kp && gap > 34); S += '<circle cx="' + PX(i) + '" cy="' + PY(v) + '" r="5" fill="' + C[g] + '" stroke="#fff" stroke-width="2"/>' + T(PX(i), PY(v) + (up ? -11 : 23), v.toFixed(1), n > 8 ? 12.5 : 14.5, 700, g === 'AB' ? '#a86400' : '#0878ad', 'middle').replace('<text', '<text paint-order="stroke" stroke="#fff" stroke-width="4"'); }); });
      S += T(x, y + 357, (lo > 0 ? 'แกนเริ่มที่ ' + lo + '%' : '') + (kp && H.note ? (lo > 0 ? ' · ' : '') + H.note : ''), 13, 400, C.flat);
    };
    line(m + 24, 540, 'Ontime %', 'o'); line(m + 604, 540, '% ค่าจ้างต่อรายได้', 'c', K); y += 388;
    /* 2 ตารางสี */
    var cols = X.heat.cols, hw = Math.min(79, 474 / cols.length), hh = 122 + nd * 50; sec(hh + 44, 1, 'Ontime % ราย DC ' + H.heat, 'สายช่วงไหน ที่ DC ไหน');
    var hc = function (v) { return v >= 90 ? ['#1d57b8', '#fff'] : v >= 80 ? ['#c9dafa', C.ink] : v >= 60 ? ['#fbd0cc', C.ink] : ['#d92626', '#fff']; };
    ['AB', 'CC'].forEach(function (g, j) { var bx = m + 178 + j * 496; S += tag(bx, y + 82, g) + T(bx + 46, y + 82, g === 'AB' ? 'แห้ง' : 'เย็น', 17, 600); cols.forEach(function (c, i) { S += T(bx + hw * (i + .5) - 2, y + 112, c, 14, 600, C.mut, 'middle'); });
      M.dcs.forEach(function (d, r) { var yy = y + 122 + r * 50; if (!j) S += T(m + 24, yy + 30, d.n, 17, 600); X.heat.dc[d.c].forEach(function (h, i) { var a = h[j * 2], q = h[j * 2 + 1], x = bx + hw * i; if (!q) { S += R(x, yy, hw - 4, 46, 7, C.flatB) + T(x + hw / 2 - 2, yy + 29, '–', 16, 400, C.flat, 'middle'); return; } var v = Math.round(a / q * 100), k = hc(v); S += R(x, yy, hw - 4, 46, 7, k[0]) + T(x + hw / 2 - 2, yy + 21, v + '%', 16.5, 700, k[1], 'middle') + T(x + hw / 2 - 2, yy + 38, a + '/' + q, 12.5, 400, k[1], 'middle'); }); }); });
    var lx = m + 178; [['#1d57b8', '≥ 90%'], ['#c9dafa', '80–89%'], ['#fbd0cc', '60–79%'], ['#d92626', 'ต่ำกว่า 60%'], [C.flatB, 'ไม่มีเที่ยว']].forEach(function (k) { S += R(lx, y + hh + 11, 16, 16, 4, k[0]) + T(lx + 22, y + hh + 25, k[1], 14.5, 400, C.mut); lx += tw(k[1], 14.5) + 50; }); y += hh + 60;
    /* 3 ส่วนเกิน */
    var E = excess(M), el = E.list; sec(122 + el.length * 38, 1, 'ค่าจ้างส่วนที่เกิน KPI ' + K + '% (บาท)', 'ควรแก้จุดไหนก่อน');
    S += T(m + 24, y + 86, E.net > 0 ? 'เกินรวม ' + N(E.net) + ' บาท' : 'ต่ำกว่า KPI รวม ' + N(-E.net) + ' บาท', 27, 700, E.net > 0 ? C.bad : C.good) + T(m + IW - 24, y + 86, 'ส่วนที่เกิน = ค่าจ้าง − (รายได้ × ' + K + '%)', 15, 400, C.mut, 'end');
    el.forEach(function (e, i) { var yy = y + 108 + i * 38, bw = el[0].v > 0 ? 470 * Math.max(0, e.v) / el[0].v : 0; S += tag(m + 24, yy + 22, e.g) + T(m + 72, yy + 22, e.n, 17.5, 600) + R(m + 232, yy + 3, bw, 27, 5, C[e.g]) + T(m + 232 + bw + (bw ? 10 : 0), yy + 23, e.v > 0 ? N(e.v) : 'ไม่เกิน KPI', 17.5, e.v > 0 ? 700 : 400, e.v > 0 ? C.ink : C.good) + (e.v > 0 ? T(m + IW - 190, yy + 23, (e.v / E.pos * 100).toFixed(0) + '% ของส่วนเกิน', 15.5, 600, i ? C.mut : C.bad, 'end') : '') + T(m + IW - 24, yy + 23, '% ค่าจ้าง ' + f2(e.p) + '%', 15.5, 400, C.mut, 'end'); }); y += 138 + el.length * 38;
    /* 4 งาน */
    var jn = X.job[0], jp = X.job[1], gn = X.grp[0], gp = X.grp[1];
    if (opt.job !== false) {
      sec(318, 1, 'แยกตามประเภทงาน', 'ปัญหามาจากงานแบบไหน'); S += T(m + 24, y + 84, 'Ontime AB ตามกลุ่ม Cut off', 17.5, 600) + T(m + 470, y + 84, '% ค่าจ้างต่อรายได้ ตามงาน', 17.5, 600);
      [['t', 'กลุ่มทัน', 'ตัดตามเวลา DC'], ['l', 'กลุ่มตก', 'ตัด 20:00']].forEach(function (g, i) { var a = gn && gn[g[0]], b = gp && gp[g[0]], z = df(pc(a), pc(b)), yy = y + 104 + i * 96; S += R(m + 24, yy, 400, 84, 12, '#f6f8fc') + T(m + 42, yy + 34, g[1], 19, 700) + T(m + 42, yy + 60, g[2] + (a ? ' · ' + a[0] + '/' + a[1] + ' เที่ยว' : ''), 14.5, 400, C.mut) + T(m + 406, yy + 38, pc(a) == null ? '–' : f2(pc(a)) + '%', 25, 700, C.ink, 'end') + T(m + 406, yy + 64, z == null ? '' : dt(z) + (z ? ' จุด' : ''), 16, 600, co(z, 1), 'end'); });
      [['งาน', 470, 'start'], ['รายได้', 800, 'end'], ['ก่อนหน้า', 905, 'end'], ['% ค่าจ้าง', 1020, 'end'], ['เทียบก่อน', 1144, 'end']].forEach(function (h) { S += T(m + h[1], y + 116, h[0], 15, 600, C.mut, h[2]); });
      [['IN', 'AB'], ['IN', 'CC'], ['DI', 'AB'], ['DI', 'CC']].forEach(function (k, i) { var a = jn ? jn[k[0]][k[1]] : [0, 0, 0], b = jp ? jp[k[0]][k[1]] : null, yy = y + 128 + i * 42, z = df(pp(a), pp(b)), big = b && ch(a[1], b[1]) < -50; if (big) S += R(m + 462, yy + 1, IW - 478, 40, 6, C.badB); S += L(m + 466, yy, m + IW - 20, yy) + tag(m + 470, yy + 27, k[1]) + T(m + 518, yy + 27, k[0] === 'IN' ? 'เข้ารับอย่างเดียว' : 'เข้ารับในสาย', 17, 600) + T(m + 800, yy + 27, N(a[1]), 16.5, 700, big ? C.bad : C.ink, 'end') + T(m + 905, yy + 27, b ? N(b[1]) : '–', 16, 400, C.mut, 'end') + T(m + 1020, yy + 27, pp(a) == null ? '–' : f2(pp(a)) + '%', 16.5, 700, C.ink, 'end') + T(m + 1144, yy + 27, dt(z), 16, 600, co(z, -1), 'end'); }); y += 334;
    }
    /* 5 ล่าช้า */
    if (opt.late !== false) {
      var G = X.late || {}, h5 = 100 + nd * 42 + 24, cr = Math.max(1, ((G.cust || {}).AB || []).length, ((G.cust || {}).CC || []).length) * 34; sec(h5 + 80 + cr, 1, 'เที่ยวล่าช้า', 'สายเท่าไร และต้องคุยกับใคร'); S += T(m + 24, y + 84, 'จำนวนเที่ยว Delay ตามนาทีที่สาย', 17.5, 600);
      var Bc = ['#f7b5ae', '#ea6a60', '#b3140f', '#aab4c5'], Bl = ['ไม่เกิน 30 นาที', '31–60 นาที', 'เกิน 60 นาที'], LS = [], un = 0;
      ['AB', 'CC'].forEach(function (g) { M.dcs.forEach(function (d, r) { var a = (G.late || {})[g + d.c] || [], k = a.filter(function (v) { return v != null; }); un += a.length - k.length; LS.push({ g: g, n: d.n, r: r, a: a, avg: k.length ? k.reduce(function (s, v) { return s + v; }, 0) / k.length : null }); }); }); if (un) Bl.push('ไม่มีเวลากลับ');
      lx = m + 420; Bl.forEach(function (b, i) { S += R(lx, y + 71, 16, 16, 4, Bc[i]) + T(lx + 22, y + 84, b, 14.5, 400, C.mut); lx += tw(b, 14.5) + 48; });
      var mx = Math.max.apply(0, LS.map(function (l) { return l.a.length; }).concat(1));
      LS.forEach(function (l) { var x = m + 24 + (l.g === 'CC' ? 572 : 0), yy = y + 100 + l.r * 42, b = [0, 0, 0, 0], x2 = x + 196; l.a.forEach(function (v) { b[v == null ? 3 : v <= 30 ? 0 : v <= 60 ? 1 : 2]++; }); S += tag(x, yy + 23, l.g) + T(x + 48, yy + 23, l.n, 16.5, 600); b.forEach(function (q, j) { if (!q) return; var w = q * 190 / mx; S += R(x2, yy + 4, Math.max(2, w - 1.5), 27, 3, Bc[j]) + (w > tw(q, 14.5, 700) + 5 ? T(x2 + w / 2 - 1, yy + 23, q, 14.5, 700, j && j < 3 ? '#fff' : C.ink, 'middle') : ''); x2 += w; }); S += T(x2 + (l.a.length ? 8 : 0), yy + 23, l.a.length ? N(l.a.length) + ' เที่ยว' + (l.avg == null ? '' : ' · เฉลี่ย ' + Math.round(l.avg) + ' นาที') : 'ไม่มี Delay', 15, 400, C.mut); });
      var y5 = y + h5; S += L(m + 20, y5 - 8, m + IW - 20, y5 - 8);
      ['AB', 'CC'].forEach(function (g, j) { var x = m + 24 + j * 572, q = (G.cust || {})[g] || []; S += tag(x, y5 + 26, g) + T(x + 48, y5 + 26, 'ลูกค้าที่พบในเที่ยว Delay มากสุด', 17, 600) + T(x + 548, y5 + 26, 'เที่ยว', 14.5, 600, C.mut, 'end'); if (!q.length) S += T(x, y5 + 63, 'ไม่มีรายการ', 15.5, 400, C.flat); q.forEach(function (r, i) { var yy = y5 + 40 + i * 34, dn = sn(r[2]); S += T(x, yy + 23, (i + 1) + '. ' + fit(r[0], 15.5, 400, 478 - tw(dn, 14.5)), 15.5, 400) + T(x + 500, yy + 23, dn, 14.5, 400, C.mut, 'end') + T(x + 548, yy + 23, r[1], 17, 700, C.bad, 'end'); }); });
      var dd = ['AB', 'CC'].filter(function (g) { return G.d2d && G.d2d[g]; }).map(function (g) { return g + ' ' + G.d2d[g] + ' จาก ' + M.on[g].n[2] + ' เที่ยว'; }); if (dd.length) S += T(m + 24, y5 + 64 + cr, 'งาน D2D อยู่ในเที่ยวล่าช้า ' + dd.join(' · ') + ' (รวมลูกค้าหลายราย จึงไม่นำมาจัดอันดับ)', 14.5, 400, C.mut); y += h5 + 96 + cr;
    }
    /* 6 รถบริษัท/รถร่วม · เส้นทาง · ทะเบียน */
    if (opt.route !== false && X.type[0]) {
      var tn = X.type[0], tp = X.type[1], lists = [['เส้นทาง', X.route, 'เส้นทาง', 1], ['ทะเบียน · รถบริษัท', X.car.C, 'คัน'], ['ทะเบียน · รถร่วม', X.car.P, 'คัน']], h6 = 252; lists.forEach(function (l) { h6 += 48 + Math.max(1, l[1].top.length) * 36; });
      sec(h6 + 10, 1, 'รถบริษัท / รถร่วม · เส้นทาง · ทะเบียน', 'ต้องปรับรถกลุ่มไหน เส้นทางไหน คันไหน');
      var gx = { AB: 190, CC: 570 }, ex = { C: exOf(tn.C, K), P: exOf(tn.P, K) }, ep = Math.max(0, ex.C) + Math.max(0, ex.P);
      ['AB', 'CC'].forEach(function (g) { var x = m + gx[g]; S += tag(x, y + 82, g); [['ใบ', 70], ['รายได้', 170], ['% ค่าจ้าง', 262], ['เทียบก่อน', 345]].forEach(function (h) { S += T(x + h[1], y + 82, h[0], 14.5, 600, C.mut, 'end'); }); }); S += T(m + IW - 24, y + 82, 'เกิน KPI (บาท)', 14.5, 600, C.mut, 'end');
      [['C', 'รถบริษัท'], ['P', 'รถร่วม']].forEach(function (k, i) { var yy = y + 94 + i * 56; S += L(m + 20, yy, m + IW - 20, yy) + T(m + 24, yy + 35, k[1], 19, 700); ['AB', 'CC'].forEach(function (g) { var a = tn[k[0]][g], b = tp && tp[k[0]][g], x = m + gx[g], v = pp(a), z = df(v, pp(b)); S += T(x + 70, yy + 35, N(a[0]), 16, 400, C.ink, 'end') + T(x + 170, yy + 35, N(a[1]), 16, 400, C.ink, 'end') + T(x + 262, yy + 35, v == null ? '–' : f2(v) + '%', 18, 700, v > K ? C.bad : C.good, 'end') + T(x + 345, yy + 35, dt(z), 15.5, 600, co(z, -1), 'end'); }); var e = ex[k[0]]; S += T(m + IW - 24, yy + 27, e > 0 ? N(e) : 'ไม่เกิน', 19, 700, e > 0 ? C.bad : C.good, 'end') + (e > 0 && ep ? T(m + IW - 24, yy + 47, Math.round(e / ep * 100) + '% ของส่วนเกิน', 13.5, 400, C.mut, 'end') : ''); });
      var u = tn.U.AB[0] + tn.U.CC[0]; S += T(m + 24, y + 228, 'รถร่วม รวมรถเสริม ' + N(X.xb) + ' ใบ และรถโครงการ' + (u ? ' · ระบุประเภทรถไม่ได้ ' + u + ' ใบ (รายได้ ' + N(tn.U.AB[1] + tn.U.CC[1]) + ' บาท)' : '') + ' · แดง = เกิน KPI', 14, 400, C.mut);
      var yt = y + 270; lists.forEach(function (l) {
        var o = l[1]; S += T(m + 24, yt, l[0], 17.5, 600) + T(m + 38 + tw(l[0], 17.5, 600), yt, 'เกิน KPI ' + o.over + ' จาก ' + o.n + ' ' + l[2], 14.5, 400, C.mut); [['ใบ', 740], ['รายได้', 850], ['ค่าจ้าง', 950], ['% ค่าจ้าง', 1050], ['เกิน KPI', 1144]].forEach(function (h) { S += T(m + h[1], yt, h[0], 14.5, 600, C.mut, 'end'); });
        if (!o.top.length) S += T(m + 24, yt + 35, 'ไม่มีรายการที่เกิน KPI', 15.5, 400, C.good);
        o.top.forEach(function (r, i) { var yy = yt + 10 + i * 36, q = r.rv ? r.co / r.rv * 100 : null, x = m + 72; S += L(m + 20, yy, m + IW - 20, yy) + tag(m + 24, yy + 25, r.g); if (l[3]) { S += kind(x, yy + 25, r.c); x += 68; } S += T(x, yy + 25, fit(r.n.replace(/เส้นทางเข้ารับ\s*/, ''), 15.5, 600, m + 620 - x), 15.5, 600) + T(m + 685, yy + 25, sn(r.dc), 14.5, 400, C.mut, 'end') + T(m + 740, yy + 25, N(r.b), 15.5, 400, C.ink, 'end') + T(m + 850, yy + 25, N(r.rv), 15.5, 400, C.ink, 'end') + T(m + 950, yy + 25, N(r.co), 15.5, 400, C.ink, 'end') + T(m + 1050, yy + 25, q == null ? 'ไม่มีรายได้' : f2(q) + '%', q == null ? 13.5 : 15.5, 700, q == null || q > 2 * K ? C.bad : C.ink, 'end') + T(m + 1144, yy + 25, N(r.ex), 16.5, 700, C.bad, 'end'); }); yt += 48 + Math.max(1, o.top.length) * 36;
      }); y += h6 + 26;
    }
    var names = opt.late !== false || opt.route !== false;
    S += T(m + 4, y + 16, 'หมายเหตุ: Ontime AB = แผนใหม่ ลูกค้าในแผน สินค้าแห้ง · Ontime CC = รถ CC ทุกลูกค้า ตัดตามเวลา CC ของ DC · Ontime รวม = เที่ยว AB + CC' + (opt.late !== false ? ' · นาทีที่สายนับไม่เกิน 22:00 น.' : ''), 14, 400, C.mut) + T(m + 4, y + 38, '% ค่าจ้าง = ค่าจ้าง ÷ รายได้ (เข้ารับในสายคิดสัดส่วนจริง) · ข้อมูลถึง ' + H.end + (names ? ' · มีชื่อลูกค้าหรือทะเบียนรถ ใช้ภายในเท่านั้น' : ''), 14, 400, C.mut); y += 60;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + y + '" viewBox="0 0 ' + W + ' ' + y + '"><defs><style>' + A.css + ' text{font-family:Prompt,sans-serif}</style><linearGradient id="plH"><stop offset="0" stop-color="#0a2a5e"/><stop offset="1" stop-color="#163f86"/></linearGradient></defs>' + R(0, 0, W, y, 0, '#f3f5fa') + S + '</svg>';
  }
  window.HUB_PICKLONG = { svg: svg, find: find };
})();
