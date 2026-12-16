/* NIMEX Fleet Hub — สรุปรถเข้ารับ + ต้นทุน · หน้าแยกกลุ่มรถ (รถบริษัท / รถร่วม / รถเสริม) ใช้คู่กับ pickcost.js
   model(raw) → ตัวเลขต่อกลุ่ม · svg169 / svgLong → ภาพ · find → เรื่องสำคัญ (เฉพาะหน้าจอ) · line → ข้อความ LINE */
(function () {
  'use strict';
  var GS = [['C', 'รถบริษัท', '#163f86'], ['P', 'รถร่วม', '#0f8f7f'], ['X', 'รถเสริม', '#7c5cd6']];
  var C = { navy: '#0a2a5e', gold: '#f0b90b', ink: '#0f1d36', mut: '#5d6b85', line: '#e3e8f2', good: '#1d57b8', goodB: '#e3ecfb', bad: '#d92626', badB: '#fde6e6', flat: '#8e9bb3', flatB: '#eef1f6', AB: '#e08a00', AB0: '#f5d9a8', CC: '#0ea5e9', CC0: '#b5e2f8' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var N = function (v) { return Math.round(v).toLocaleString('en-US'); }, f2 = function (v) { return v == null ? '–' : v.toFixed(2); }, P = function (v) { return v == null ? '–' : v.toFixed(2) + '%'; }, mil = function (v) { return v >= 1e6 ? (v / 1e6).toFixed(2) + ' ล้าน' : N(v); };
  var rt = function (a, b) { return b ? a / b * 100 : null; }, df = function (a, b) { return a == null || b == null ? null : +(+a.toFixed(2) - +b.toFixed(2)).toFixed(2); }, ch = function (a, b) { return a == null || !b ? null : (a - b) / b * 100; };
  var dt = function (d, u) { return d == null ? '–' : Math.abs(d) < .005 ? 'เท่าเดิม' : (d > 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(2) + (u || ''); };
  var pt = function (d) { return d == null ? 'ไม่มีช่วงก่อน' : dt(d, ' จุด'); }, cd = function (v) { return v == null ? 'ไม่มีช่วงก่อน' : Math.abs(v) < .05 ? 'เท่าเดิม' : (v > 0 ? '▲ ' : '▼ ') + Math.abs(v).toFixed(1) + '%'; };
  var co = function (d, r) { return d == null || Math.abs(d) < .005 || !r ? C.flat : d * r > 0 ? C.good : C.bad; }, cb = function (d, r) { return d == null || Math.abs(d) < .005 || !r ? C.flatB : d * r > 0 ? C.goodB : C.badB; };

  function one(i, o) {   /* i = inbound.groups[k] · o = pickup.groups[k] */
    var r = { b: 0, rv: 0, co: 0, pt: 0, bl: 0, cars: 0, vd: 0 }; if (i) { var s = i.AB.map(function (v, n) { return v + i.CC[n]; }); r = { b: s[0], rv: s[1], co: s[2], pt: s[3], bl: s[4], cars: i.cars, vd: i.vd }; }
    var on = o ? [o.AB[0] + o.CC[0], o.AB[1] + o.CC[1]] : [0, 0];
    r.pct = rt(r.co, r.rv); r.on = on; r.ot = rt(on[0], on[1]); r.AB = i ? i.AB : [0, 0, 0]; r.CC = i ? i.CC : [0, 0, 0]; r.oAB = o ? o.AB : [0, 0]; r.oCC = o ? o.CC : [0, 0]; r.dc = i ? i.dc || {} : {}; r.V = i && i.V || [0, 0, []]; r.R = i && i.R || [0, 0, []];
    r.px = i ? i.AB[5] + i.CC[5] : 0; r.IN = i && i.IN; r.DI = i && i.DI; r.t = o && o.t; r.l = o && o.l; r.od = o && o.dc || {};
    r.rd = r.vd ? r.rv / r.vd : null; r.cv = r.vd ? r.co / r.vd : null; r.bd = r.vd ? r.bl / r.vd : null; r.pb = r.b ? r.pt / r.b : null; r.cb = r.bl ? r.co / r.bl : null; return r;
  }
  /* raw = { i:[ปัจจุบัน, ก่อน], o:[…], trend:[{l, i, o}], dcs, kpi } */
  function model(raw) {
    var M = { g: {}, kpi: raw.kpi, dcs: raw.dcs, trend: [] }, tot = 0, ex = 0;
    GS.forEach(function (g) { var k = g[0], c = one(raw.i[0] && raw.i[0][k], raw.o[0] && raw.o[0][k]), p = one(raw.i[1] && raw.i[1][k], raw.o[1] && raw.o[1][k]); c.ex = c.co - c.rv * raw.kpi / 100; M.g[k] = { c: c, p: p }; tot += c.rv; ex += Math.max(0, c.ex); });
    var u = raw.i[0] && raw.i[0].U; M.u = u ? { b: u.AB[0] + u.CC[0], rv: u.AB[1] + u.CC[1] } : { b: 0, rv: 0 }; M.rv = tot; M.ex = ex; M.late = raw.late || {}; M.heat = raw.heat || { cols: [], g: {} };
    M.trend = raw.trend.map(function (t) { var o = { l: t.l }; GS.forEach(function (g) { var x = one(t.i && t.i[g[0]], t.o && t.o[g[0]]); o['c' + g[0]] = x.pct; o['o' + g[0]] = x.ot; }); return o; });
    while (M.trend.length > 1 && GS.every(function (g) { return M.trend[0]['c' + g[0]] == null && M.trend[0]['o' + g[0]] == null; })) M.trend.shift();
    return M;
  }
  function find(M) {
    var o = [], L = GS.map(function (g) { return { k: g[0], n: g[1], c: M.g[g[0]].c, p: M.g[g[0]].p }; }).filter(function (x) { return x.c.rv > 0; }); if (!L.length) return o;
    var e = L.slice().sort(function (a, b) { return b.c.ex - a.c.ex; })[0]; if (e.c.ex > 0) o.push([e.n + ' เกิน KPI มากสุด ' + N(e.c.ex) + ' บาท', Math.round(e.c.ex / M.ex * 100) + '% ของส่วนที่เกิน ขณะที่มีรายได้ ' + (e.c.rv / M.rv * 100).toFixed(1) + '% · % ค่าจ้าง ' + P(e.c.pct) + ' · เกิน KPI ' + e.c.V[1] + ' จาก ' + e.c.V[0] + ' คัน']);
    var h = L.filter(function (x) { return x.c.cv != null; }).sort(function (a, b) { return b.c.cv - a.c.cv; }); if (h.length > 1) o.push(['ค่าจ้างต่อคันต่อวัน: ' + h[0].n + ' สูงสุด ' + N(h[0].c.cv) + ' บาท', h.map(function (x) { return x.n + ' ค่าจ้าง ' + N(x.c.cv) + ' / รายได้ ' + N(x.c.rd); }).join(' · ')]);
    var w = L.filter(function (x) { return x.c.on[1] >= 5; }).sort(function (a, b) { return a.c.ot - b.c.ot; })[0]; if (w) { var d = df(w.c.ot, w.p.ot); o.push([w.n + ' ตรงเวลาต่ำสุด ' + P(w.c.ot), 'AB ' + w.c.oAB[0] + '/' + w.c.oAB[1] + ' · CC ' + w.c.oCC[0] + '/' + w.c.oCC[1] + ' เที่ยว' + (d == null ? '' : ' · ' + pt(d) + ' จากช่วงก่อน')]); }
    return o;
  }
  function line(M, H) {
    var L = ['🚚 สรุปผล' + H.mode + ' · แยกกลุ่มรถ', '📍 BKK ' + M.dcs.length + ' DC · งานเข้ารับ', '🗓 ' + H.range], dot = function (d, r) { return d == null || Math.abs(d) < .005 ? '⚪' : d * r > 0 ? '🔵' : '🔴'; };
    GS.forEach(function (g) { var c = M.g[g[0]].c, p = M.g[g[0]].p; L.push('', '▸ ' + g[1]); if (!c.b && !c.on[1]) return L.push('ไม่มีงาน'); var d = df(c.pct, p.pct), e = df(c.ot, p.ot); L.push(dot(d, -1) + ' % ค่าจ้าง ' + P(c.pct) + ' ' + pt(d), dot(e, 1) + ' Ontime ' + P(c.ot) + ' (' + c.on[0] + '/' + c.on[1] + ') ' + pt(e), '• รายได้ ' + N(c.rv) + ' บาท (' + (M.rv ? (c.rv / M.rv * 100).toFixed(1) : '0') + '%) · ' + c.cars + ' คัน', '• ' + (c.ex > 0 ? 'ค่าจ้างเกิน KPI ' + N(c.ex) + ' บาท' : 'ค่าจ้างไม่เกิน KPI')); });
    return L.concat(['', 'KPI ค่าจ้าง ≤ ' + M.kpi + '% ของรายได้']).join('\n');
  }

  /* ---------- ชิ้นส่วนภาพ ---------- */
  var cv, tw = function (s, z, w) { cv = cv || document.createElement('canvas').getContext('2d'); cv.font = (w || 400) + ' ' + z + 'px Prompt, sans-serif'; return cv.measureText(String(s)).width; };
  var T = function (x, y, s, z, w, c, a) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '" font-weight="' + (w || 400) + '" fill="' + (c || C.ink) + '"' + (a ? ' text-anchor="' + a + '"' : '') + '>' + esc(s) + '</text>'; };
  var R = function (x, y, w, h, r, f, e) { return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(0, w) + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (e || '') + '/>'; };
  var L = function (x1, y1, x2, y2, c, w, e) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (c || C.line) + '" stroke-width="' + (w || 1) + '" ' + (e || '') + '/>'; };
  var fit = function (s, z, w, mx) { s = String(s); if (tw(s, z, w) <= mx) return s; while (s.length && tw(s + '…', z, w) > mx) s = s.slice(0, -1); return s.replace(/[\s(\-]+$/, '') + '…'; };
  var tag = function (x, y, g) { return C[g] ? R(x, y - 16, 38, 22, 6, C[g]) + T(x + 19, y + .5, g, 14, 700, '#fff', 'middle') : T(x, y, g, 13, 700, C.mut); };
  var dotG = function (x, y, g) { return '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + g[2] + '"/>'; };
  var pill = function (xr, y, s, d, r) { var b = tw(s, 16, 700) + 22; return R(xr - b, y - 21, b, 29, 14.5, cb(d, r)) + T(xr - b / 2, y, s, 16, 700, co(d, r), 'middle'); };
  var box = function (x, y, w, h, no, t, q) { var s = R(x, y, w, h, 16, '#fff', ' stroke="' + C.line + '"'), a = x + 24; if (no) { s += '<circle cx="' + (a + 14) + '" cy="' + (y + 32) + '" r="14" fill="' + C.navy + '"/>' + T(a + 14, y + 38, no, 16, 700, '#fff', 'middle'); a += 38; } return s + T(a, y + 39, t, 21, 700) + T(x + w - 24, y + 38, q, 15, 400, C.mut, 'end'); };

  /* แท่ง AB/CC ต่อกลุ่ม ช่วงก่อน (จาง) คู่กับช่วงนี้ · kind c = % ค่าจ้าง, o = Ontime */
  function bars(M, x, y, w, h, kind, no) {
    var cost = kind === 'c', s = box(x, y, w, h, no, cost ? '% ค่าจ้างต่อรายได้ · AB / CC' : 'Ontime % · AB / CC', cost ? 'เส้นประ = KPI ' + M.kpi + '%' : 'สีจาง = ช่วงก่อน'), v = function (r, g) { return cost ? rt(r[g][2], r[g][1]) : rt(r['o' + g][0], r['o' + g][1]); }, mx = cost ? M.kpi * 1.2 : 100;
    if (cost) GS.forEach(function (g) { ['AB', 'CC'].forEach(function (k) { mx = Math.max(mx, v(M.g[g[0]].c, k) || 0, v(M.g[g[0]].p, k) || 0); }); });
    var st = cost ? (mx > 50 ? 20 : mx > 25 ? 10 : 5) : 25, top = cost ? Math.ceil(mx / st - .02) * st : 100, narrow = w < 700, x0 = x + (narrow ? 128 : 178), x1 = x + w - (narrow ? 152 : cost ? 210 : 262), bw = x1 - x0, y0 = y + 58, y1 = y + h - 34, rh = (y1 - y0) / 3, bh = Math.min(17, (rh - 12) / 4 - 1);
    for (var t = 0; t <= top; t += st) { var gx = x0 + bw * t / top; s += L(gx, y0, gx, y1) + T(gx, y1 + 20, t + '%', 13.5, 400, C.mut, 'middle'); }
    GS.forEach(function (g, i) {
      var c = M.g[g[0]].c, p = M.g[g[0]].p, cy = y0 + rh * (i + .5), ty = cy - 2 * (bh + 1.5) - 2; s += dotG(x + 31, cy - 5, g) + T(x + 46, cy + 1, g[1], 17, 600);
      ['AB', 'CC'].forEach(function (k, j) {
        var a = v(c, k), b = v(p, k), yy = ty + j * (2 * (bh + 1.5) + 4), d = df(a, b), n = cost ? c[k][0] : c['o' + k][1];
        if (b != null) s += R(x0, yy, bw * Math.min(b, top) / top, bh, 3, C[k + '0']); if (a != null) s += R(x0, yy + bh + 1, bw * Math.min(a, top) / top, bh, 3, C[k]);
        var lab = a == null ? k + ' ไม่มีงาน' : P(a), lx = a == null ? x0 : x0 + bw * Math.min(a, top) / top; s += T(lx + 6, yy + 2 * bh - 1, lab, 14, a == null ? 400 : 700, a == null ? C.flat : C.ink).replace('<text', '<text paint-order="stroke" stroke="#fff" stroke-width="4"');
        s += T(x + w - 24, yy + bh + 6, a == null ? '' : k + ' ' + dt(d), 15.5, 600, co(d, cost ? -1 : 1), 'end'); if (!narrow && a != null) s += T(x + w - 122, yy + bh + 6, N(n) + (cost ? ' ใบ' : ' เที่ยว'), 13, 400, C.mut, 'end');
      });
    });
    if (cost) { var kx = x0 + bw * M.kpi / top; s += L(kx, y0 - 4, kx, y1, C.bad, 2, 'stroke-dasharray="6 5"'); } return s;
  }
  /* DC × กลุ่มรถ: ซ้าย % ค่าจ้าง + บาทที่เกิน · ขวา Ontime (AB + CC) */
  var oc = function (v) { return v == null ? C.flat : v >= 90 ? C.good : v >= 80 ? C.ink : C.bad; };
  function dcT(M, x, y, w, h, no) {
    var s = box(x, y, w, h, no, 'ราย DC × กลุ่มรถ', 'ซ้าย = % ค่าจ้าง · ขวา = Ontime %'), c0 = w < 1000 ? 168 : 190, cw = (w - c0 - 20) / 3, y0 = y + 92, rh = (h - 92 - 14) / M.dcs.length;
    GS.forEach(function (g, i) { var cx = x + c0 + cw * (i + .5), b = tw(g[1], 16, 600); s += dotG(cx - b / 2 - 8, y + 70, g) + T(cx + 6, y + 76, g[1], 16, 600, C.ink, 'middle'); });
    M.dcs.forEach(function (d, r) {
      var yy = y0 + r * rh; s += L(x + 20, yy, x + w - 20, yy) + T(x + 24, yy + rh / 2 + 6, d.n, w < 1000 ? 16 : 17, 600);
      GS.forEach(function (g, i) {
        var a = M.g[g[0]].c.dc[d.c], q = M.g[g[0]].c.od[d.c], q0 = M.g[g[0]].p.od[d.c], cx = x + c0 + cw * i + 4, bw = cw - 8, hf = bw / 2, my = yy + rh / 2, n = q ? [q.AB[0] + q.CC[0], q.AB[1] + q.CC[1]] : [0, 0], n0 = q0 ? [q0.AB[0] + q0.CC[0], q0.AB[1] + q0.CC[1]] : [0, 0], ot = rt(n[0], n[1]), od = df(ot, rt(n0[0], n0[1]));
        if ((!a || !a[1]) && ot == null) { s += T(cx + hf, my + 6, 'ไม่มีงาน', 14, 400, C.flat, 'middle'); return; }
        var p = a && a[1] ? a[2] / a[1] * 100 : null, e = a ? a[2] - a[1] * M.kpi / 100 : 0, bad = e > 0;
        s += R(cx, yy + 5, bw, rh - 10, 8, '#f6f8fc') + (p == null ? '' : R(cx, yy + 5, hf, rh - 10, 8, p > 1.5 * M.kpi ? C.badB : bad ? '#fff1ee' : C.goodB)) + T(cx + hf / 2, my - 2, P(p), 17, 700, p == null ? C.flat : bad ? C.bad : C.good, 'middle') + T(cx + hf / 2, my + 18, p == null ? '' : bad ? 'เกิน ' + N(e) : 'ไม่เกิน', 13, 400, C.mut, 'middle') +
          T(cx + hf * 1.5, my - 2, P(ot), 17, 700, oc(ot), 'middle') + (ot == null ? '' : w > 1000 && od != null ? '<text x="' + (cx + hf * 1.5) + '" y="' + (my + 18) + '" font-size="13" fill="' + C.mut + '" text-anchor="middle">' + n[0] + '/' + n[1] + '<tspan dx="8" font-weight="600" fill="' + co(od, 1) + '">' + dt(od) + '</tspan></text>' : T(cx + hf * 1.5, my + 18, n[0] + '/' + n[1], 13, 400, C.mut, 'middle'));
      });
    });
    return s;
  }
  /* Ontime ตามช่วงย่อย × กลุ่มรถ */
  function heat(M, x, y, w, h, no, sub) {
    var s = box(x, y, w, h, no, 'Ontime % กลุ่มรถ ' + sub, 'สายช่วงไหน กลุ่มไหน'), cols = M.heat.cols, hw = Math.min(79, 474 / (cols.length || 1)), hc = function (v) { return v >= 90 ? ['#1d57b8', '#fff'] : v >= 80 ? ['#c9dafa', C.ink] : v >= 60 ? ['#fbd0cc', C.ink] : ['#d92626', '#fff']; };
    ['AB', 'CC'].forEach(function (k, j) { var bx = x + 178 + j * 496; s += tag(bx, y + 82, k) + T(bx + 46, y + 82, k === 'AB' ? 'แห้ง' : 'เย็น', 17, 600); cols.forEach(function (c, i) { s += T(bx + hw * (i + .5) - 2, y + 112, c, 14, 600, C.mut, 'middle'); });
      GS.forEach(function (g, r) { var yy = y + 122 + r * 50; if (!j) s += dotG(x + 31, yy + 24, g) + T(x + 46, yy + 30, g[1], 17, 600); (M.heat.g[g[0]] || []).forEach(function (q, i) { var a = q[j * 2], n = q[j * 2 + 1], xx = bx + hw * i; if (!n) { s += R(xx, yy, hw - 4, 46, 7, C.flatB) + T(xx + hw / 2 - 2, yy + 29, '–', 16, 400, C.flat, 'middle'); return; } var v = Math.round(a / n * 100), z = hc(v); s += R(xx, yy, hw - 4, 46, 7, z[0]) + T(xx + hw / 2 - 2, yy + 21, v + '%', 16.5, 700, z[1], 'middle') + T(xx + hw / 2 - 2, yy + 38, a + '/' + n, 12.5, 400, z[1], 'middle'); }); }); });
    var lx = x + 178; [['#1d57b8', '≥ 90%'], ['#c9dafa', '80–89%'], ['#fbd0cc', '60–79%'], ['#d92626', 'ต่ำกว่า 60%'], [C.flatB, 'ไม่มีเที่ยว']].forEach(function (k) { s += R(lx, y + 283, 16, 16, 4, k[0]) + T(lx + 22, y + 297, k[1], 14.5, 400, C.mut); lx += tw(k[1], 14.5) + 50; }); return s;
  }
  /* ปริมาณงาน */
  function vol(M, x, y, w, h, no) {
    var s = box(x, y, w, h, no, 'ปริมาณงานและค่าจ้าง', 'เปลี่ยนแปลงเทียบช่วงก่อน'), V = [['rv', 'รายได้ (บาท)', 1], ['co', 'ค่าจ้าง (บาท)', -1], ['b', 'ใบรายการ', 0], ['pt', 'จุดเข้ารับ', 0], ['bl', 'บิล', 1], ['px', 'กล่อง', 1]], vw = (w - 188) / V.length;
    V.forEach(function (v, i) { s += T(x + 164 + vw * (i + .5), y + 80, v[1], 15.5, 600, C.mut, 'middle'); });
    GS.forEach(function (g, j) { var yy = y + 94 + j * 70, c = M.g[g[0]].c, p = M.g[g[0]].p; s += L(x + 20, yy, x + w - 20, yy) + dotG(x + 31, yy + 35, g) + T(x + 46, yy + 41, g[1], 17.5, 600); V.forEach(function (v, i) { var xx = x + 164 + vw * (i + .5), z = ch(c[v[0]], p[v[0]]); s += T(xx, yy + 31, N(c[v[0]]), 18.5, 700, C.ink, 'middle') + T(xx, yy + 55, z == null ? '–' : cd(z), 15, 600, z == null || Math.abs(z) < .05 ? C.flat : co(z, v[2]), 'middle'); }); });
    return s;
  }
  /* ประเภทงาน: Ontime กลุ่มทัน/ตก (AB) · % ค่าจ้าง อย่างเดียว/ในสาย */
  function job(M, x, y, w, h, no) {
    var s = box(x, y, w, h, no, 'แยกตามประเภทงาน', 'ปัญหามาจากงานแบบไหน'), sum = function (o) { return o ? [0, 1, 2].map(function (i) { return o.AB[i] + o.CC[i]; }) : [0, 0, 0]; };
    s += T(x + 168, y + 80, 'Ontime AB ตามกลุ่ม Cut off', 16, 600) + T(x + 560, y + 80, '% ค่าจ้างต่อรายได้ ตามงาน (AB + CC)', 16, 600);
    [['กลุ่มทัน', 248], ['กลุ่มตก', 418]].forEach(function (k) { s += T(x + k[1], y + 108, k[0], 14.5, 600, C.mut, 'middle'); }); [['เข้ารับอย่างเดียว', 560], ['เข้ารับในสาย', 870]].forEach(function (k) { s += T(x + k[1], y + 108, k[0], 14.5, 600, C.mut); s += T(x + k[1] + 274, y + 108, 'รายได้ · เทียบก่อน', 13, 400, C.mut, 'end'); });
    GS.forEach(function (g, j) {
      var yy = y + 120 + j * 66, c = M.g[g[0]].c, p = M.g[g[0]].p; s += L(x + 20, yy, x + w - 20, yy) + dotG(x + 31, yy + 33, g) + T(x + 46, yy + 39, g[1], 17.5, 600);
      [['t', 248], ['l', 418]].forEach(function (k) { var a = c[k[0]], v = a ? rt(a[0], a[1]) : null, b = p[k[0]], d = df(v, b ? rt(b[0], b[1]) : null); s += T(x + k[1], yy + 29, P(v), 19, 700, v == null ? C.flat : oc(v), 'middle') + T(x + k[1], yy + 52, v == null ? 'ไม่มีเที่ยว' : a[0] + '/' + a[1] + (d == null ? '' : ' · ' + dt(d)), 13.5, d && v != null ? 600 : 400, v == null ? C.mut : co(d, 1), 'middle'); });
      [['IN', 560], ['DI', 870]].forEach(function (k) { var a = sum(c[k[0]]), b = sum(p[k[0]]), v = rt(a[2], a[1]), d = df(v, rt(b[2], b[1])), z = ch(a[1], b[1]), big = z != null && z < -50 && b[1] > 100000; if (big) s += R(x + k[1] - 10, yy + 4, 290, 58, 8, C.badB); if (!a[0] && !b[0]) { s += T(x + k[1], yy + 39, 'ไม่มีงาน', 14.5, 400, C.flat); return; } s += T(x + k[1], yy + 29, P(v), 19, 700, v == null ? C.flat : v > M.kpi ? C.bad : C.good) + T(x + k[1], yy + 52, (d == null ? '' : dt(d) + ' · ') + N(a[0]) + ' ใบ', 13.5, 400, C.mut) + T(x + k[1] + 274, yy + 29, N(a[1]), 17, 700, big ? C.bad : C.ink, 'end') + T(x + k[1] + 274, yy + 52, z == null ? '' : cd(z) + ' จาก ' + N(b[1]), 13.5, 600, co(z, 1), 'end'); });
    });
    return s;
  }
  /* เที่ยวล่าช้า */
  function lateRows(M) { return Math.max.apply(0, GS.map(function (g) { var q = (M.late[g[0]] || {}).cust || {}; return Math.min(5, (q.AB || []).length + (q.CC || []).length); }).concat(1)); }
  function lateP(M, x, y, w, h, no, sn) {
    var s = box(x, y, w, h, no, 'เที่ยวล่าช้า', 'สายเท่าไร และต้องคุยกับใคร'), Bc = ['#f7b5ae', '#ea6a60', '#b3140f', '#aab4c5'], Bl = ['ไม่เกิน 30 นาที', '31–60 นาที', 'เกิน 60 นาที'], A1 = [], un = 0, mx = 1;
    GS.forEach(function (g) { ['AB', 'CC'].forEach(function (k) { var l = (M.late[g[0]] || {}).late || {}, a = []; Object.keys(l).forEach(function (q) { if (q.slice(0, 2) === k) a = a.concat(l[q]); }); un += a.filter(function (v) { return v == null; }).length; mx = Math.max(mx, a.length); A1.push({ g: g, k: k, a: a }); }); }); if (un) Bl.push('ไม่มีเวลากลับ');
    var lx = x + 560; Bl.forEach(function (b, i) { s += R(lx, y + 59, 16, 16, 4, Bc[i]) + T(lx + 22, y + 72, b, 14.5, 400, C.mut); lx += tw(b, 14.5) + 48; }); s += T(x + 24, y + 74, 'จำนวนเที่ยว Delay ตามนาทีที่สาย', 16.5, 600);
    A1.forEach(function (r, i) { var yy = y + 88 + i * 34 + Math.floor(i / 2) * 6, b = [0, 0, 0, 0], xx = x + 220, kn = r.a.filter(function (v) { return v != null; }), tot = M.g[r.g[0]].c['o' + r.k][1]; if (r.k === 'AB') s += dotG(x + 31, yy + 32, r.g) + T(x + 46, yy + 38, r.g[1], 17, 600); s += tag(x + 168, yy + 21, r.k); r.a.forEach(function (v) { b[v == null ? 3 : v <= 30 ? 0 : v <= 60 ? 1 : 2]++; }); b.forEach(function (q, j) { if (!q) return; var bw = q * 560 / mx; s += R(xx, yy + 3, Math.max(2, bw - 1.5), 25, 3, Bc[j]) + (bw > tw(q, 14.5, 700) + 5 ? T(xx + bw / 2 - 1, yy + 21, q, 14.5, 700, j && j < 3 ? '#fff' : C.ink, 'middle') : ''); xx += bw; });
      s += T(xx + (r.a.length ? 8 : 0), yy + 21, r.a.length ? r.a.length + ' จาก ' + tot + ' เที่ยว' + (kn.length ? ' · เฉลี่ย ' + Math.round(kn.reduce(function (p, v) { return p + v; }, 0) / kn.length) + ' นาที' : '') : tot ? 'ไม่มี Delay (' + tot + ' เที่ยว)' : 'ไม่มีเที่ยว', 15, 400, C.mut); });
    var y5 = y + 330, cw = (w - 48 - 32) / 3; s += L(x + 20, y5 - 10, x + w - 20, y5 - 10);
    GS.forEach(function (g, i) { var xx = x + 24 + i * (cw + 16), q = (M.late[g[0]] || {}).cust || {}, l = (q.AB || []).map(function (r) { return ['AB'].concat(r); }).concat((q.CC || []).map(function (r) { return ['CC'].concat(r); })).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 5); s += dotG(xx + 7, y5 + 15, g) + T(xx + 22, y5 + 21, 'ลูกค้าในเที่ยว Delay', 16, 600) + T(xx + cw, y5 + 21, 'เที่ยว', 13.5, 600, C.mut, 'end'); if (!l.length) s += T(xx, y5 + 54, 'ไม่มีรายการ', 14.5, 400, C.flat); l.forEach(function (r, n) { var yy = y5 + 30 + n * 34, dn = sn(r[3]); s += tag(xx, yy + 23, r[0]) + T(xx + 46, yy + 23, fit(r[1], 14, 400, cw - 46 - 34 - tw(dn, 12.5) - 8), 14, 400) + T(xx + cw - 26, yy + 23, dn, 12.5, 400, C.mut, 'end') + T(xx + cw, yy + 23, r[2], 16, 700, C.bad, 'end'); }); });
    var dd = GS.map(function (g) { var q = (M.late[g[0]] || {}).d2d || {}, n = (q.AB || 0) + (q.CC || 0); return n ? g[1] + ' ' + n + ' เที่ยว' : ''; }).filter(Boolean); if (dd.length) s += T(x + 24, y + h - 16, 'งาน D2D ในเที่ยวล่าช้า: ' + dd.join(' · ') + ' (รวมลูกค้าหลายราย จึงไม่นำมาจัดอันดับ)', 14, 400, C.mut); return s;
  }
  /* ประสิทธิภาพต่อคันต่อวัน */
  var EF = [['rd', 'รายได้/คัน/วัน (บาท)', 1, 0], ['cv', 'ค่าจ้าง/คัน/วัน (บาท)', -1, 0], ['bd', 'บิล/คัน/วัน', 1, 1], ['pb', 'จุดเข้ารับ/ใบรายการ', 0, 2], ['cb', 'ค่าจ้าง/บิล (บาท)', -1, 2]];
  function eff(M, x, y, w, h, no) {
    var s = box(x, y, w, h, no, 'ประสิทธิภาพการใช้รถ', '% = เทียบช่วงก่อน'), c0 = w < 1000 ? 230 : 300, cw = (w - c0 - 24) / 3, y0 = y + 92, rh = (h - 92 - 12) / EF.length;
    GS.forEach(function (g, i) { var cx = x + c0 + cw * (i + .5), b = tw(g[1], 16, 600); s += dotG(cx - b / 2 - 8, y + 70, g) + T(cx + 6, y + 76, g[1], 16, 600, C.ink, 'middle'); });
    EF.forEach(function (e, r) { var yy = y0 + r * rh; s += L(x + 20, yy, x + w - 20, yy) + T(x + 24, yy + rh / 2 + 6, e[1], 16, 600); GS.forEach(function (g, i) { var a = M.g[g[0]].c[e[0]], b = M.g[g[0]].p[e[0]], cx = x + c0 + cw * (i + .5), z = ch(a, b); s += T(cx - 4, yy + rh / 2 + 6, a == null ? '–' : a.toLocaleString('en-US', { minimumFractionDigits: e[3], maximumFractionDigits: e[3] }), 18, 700, C.ink, 'end') + (z == null ? '' : T(cx + 8, yy + rh / 2 + 6, cd(z), 14.5, 600, Math.abs(z) < .05 ? C.flat : co(z, e[2]))); }); });
    return s;
  }
  var DEFS = function (A) { return '<defs><style>' + A.css + ' text{font-family:Prompt,sans-serif}</style><linearGradient id="pgH"><stop offset="0" stop-color="#0a2a5e"/><stop offset="1" stop-color="#163f86"/></linearGradient></defs>'; };
  var open = function (W, H) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">'; };
  var note = function (M) { return 'รถร่วม = บุคคลธรรมดา/นิติบุคคล รวมรถโครงการ' + (M.u.b ? ' · ระบุประเภทรถไม่ได้ ' + M.u.b + ' ใบ (รายได้ ' + N(M.u.rv) + ' บาท) ไม่แสดง' : '') + ' · คัน/วัน = ทะเบียนที่มีใบรายการในวันนั้น'; };

  function svg169(A, M, H) {
    var W = 1920, HH = 1080, m = 40, s = open(W, HH) + DEFS(A) + R(0, 0, W, HH, 0, '#f3f5fa') + R(0, 0, W, 117, 0, 'url(#pgH)') + R(0, 117, W, 3, 0, C.gold) + R(36, 16, 140, 88, 12, '#fff') + '<image href="' + A.logo + '" x="44" y="20" width="124" height="80" preserveAspectRatio="xMidYMid meet"/>';
    s += T(204, 58, 'สรุปผล' + H.mode + ' · แยกกลุ่มรถ งานเข้ารับ', 37, 700, '#fff') + T(204, 97, H.range, 25, 600, C.gold); var bt = 'BKK · ' + M.dcs.length + ' DC · รถบริษัท / รถร่วม / รถเสริม', bw = tw(bt, 20, 600) + 44; s += R(W - 36 - bw, 30, bw, 58, 29, 'rgba(255,255,255,.14)', ' stroke="rgba(255,255,255,.4)"') + T(W - 36 - bw / 2, 66, bt, 20, 600, '#fff', 'middle');
    var g0 = 18, cw = (W - 2 * m - 2 * g0) / 3, y = 138, ch1 = 226;
    GS.forEach(function (g, i) {
      var x = m + i * (cw + g0), c = M.g[g[0]].c, p = M.g[g[0]].p, hf = cw / 2, d1 = df(c.pct, p.pct), d2 = df(c.ot, p.ot), rr = ch(c.rv, p.rv);
      s += R(x, y, cw, ch1, 16, '#fff', ' stroke="' + C.line + '"') + R(x, y, cw, 46, 16, g[2]) + R(x, y + 24, cw, 22, 0, g[2]) + T(x + 22, y + 32, g[1], 23, 700, '#fff') + T(x + cw - 22, y + 31, N(c.cars) + ' คัน · ' + N(c.b) + ' ใบรายการ', 16.5, 400, '#fff', 'end');
      s += T(x + 22, y + 74, '% ค่าจ้างต่อรายได้', 16, 400, C.mut) + T(x + 22, y + 120, P(c.pct), 42, 700, c.pct > M.kpi ? C.bad : C.ink) + pill(x + hf - 12, y + 115, pt(d1), d1, -1) + T(x + 22, y + 145, 'ก่อนหน้า ' + P(p.pct), 14.5, 400, C.mut);
      s += T(x + hf + 16, y + 74, 'Ontime %', 16, 400, C.mut) + T(x + hf + 16, y + 120, P(c.ot), 42, 700) + pill(x + cw - 18, y + 115, pt(d2), d2, 1) + T(x + hf + 16, y + 145, c.on[0] + '/' + c.on[1] + ' เที่ยว · ก่อนหน้า ' + P(p.ot), 14.5, 400, C.mut) + L(x + 20, y + 160, x + cw - 20, y + 160);
      s += T(x + 22, y + 184, 'รายได้ (' + (M.rv ? (c.rv / M.rv * 100).toFixed(1) : '0.0') + '%)', 15, 400, C.mut) + T(x + 22, y + 211, mil(c.rv), 21, 700) + T(x + 34 + tw(mil(c.rv), 21, 700), y + 210, cd(rr), 15, 600, co(rr, 1)) + T(x + cw - 22, y + 184, 'ค่าจ้างเกิน KPI' + (c.ex > 0 && M.ex ? ' (' + Math.round(c.ex / M.ex * 100) + '%)' : ''), 15, 400, C.mut, 'end') + T(x + cw - 22, y + 211, c.ex > 0 ? N(c.ex) + ' บาท' : 'ไม่เกิน KPI', 21, 700, c.ex > 0 ? C.bad : C.good, 'end');
    });
    var y2 = y + ch1 + 16, pw = (W - 2 * m - 20) / 2, ph = (HH - 14 - 40 - 12 - y2 - 16) / 2, x2 = m + pw + 20, y3 = y2 + ph + 16;
    s += bars(M, m, y2, pw, ph, 'c') + bars(M, x2, y2, pw, ph, 'o') + dcT(M, m, y3, pw, ph) + eff(M, x2, y3, pw, ph);
    return s + R(m, HH - 54, W - 2 * m, 40, 12, '#fff', ' stroke="' + C.line + '"') + T(m + 20, HH - 28, 'หมายเหตุ: ' + note(M) + ' · Ontime AB = ลูกค้าในแผน, CC = รถ CC ทุกลูกค้า · น้ำเงิน = ดีขึ้น แดง = แย่ลง · ข้อมูลถึง ' + H.end, 14.5, 400, C.mut) + '</svg>';
  }

  function svgLong(A, M, H) {
    var W = 1240, m = 36, IW = W - 2 * m, y = 174, S = '', no = 0, opt = H.opt || {}, NM = {}; M.dcs.forEach(function (d) { NM[d.c] = d.n; }); var sn = function (c) { return String(c).split('/').map(function (v) { return (NM[v] || v).replace('พุทธมณฑลสาย 3', 'สาย 3'); }).join('/'); };
    S += R(0, 0, W, 150, 0, 'url(#pgH)') + R(0, 150, W, 4, 0, C.gold) + R(m, 28, 150, 94, 12, '#fff') + '<image href="' + A.logo + '" x="' + (m + 8) + '" y="32" width="134" height="86" preserveAspectRatio="xMidYMid meet"/>' + T(210, 62, 'สรุปผล' + H.mode + ' · แยกกลุ่มรถ', 34, 700, '#fff') + T(210, 96, 'งานเข้ารับ BKK ' + M.dcs.length + ' DC · รถบริษัท / รถร่วม / รถเสริม', 20, 400, '#d8e3f6') + T(210, 130, H.range, 21, 600, C.gold);
    var cw = (IW - 32) / 3; GS.forEach(function (g, i) { var x = m + i * (cw + 16), c = M.g[g[0]].c; S += R(x, y, cw, 46, 12, g[2]) + T(x + 18, y + 31, g[1], 21, 700, '#fff') + T(x + cw - 18, y + 30, N(c.cars) + ' คัน · ' + N(c.b) + ' ใบ', 15.5, 400, '#fff', 'end'); }); y += 56;
    var card = function (r, i, t, v, s, d, dir, sub, pv, vc) { var x = m + i * (cw + 16), yy = y + r * 136; S += R(x, yy, cw, 126, 14, '#fff', ' stroke="' + C.line + '"') + T(x + 18, yy + 30, t, 17, 400, C.mut) + T(x + 18, yy + 77, v, 38, 700, vc || C.ink) + pill(x + cw - 16, yy + 70, s, d, dir) + T(x + 18, yy + 108, sub, 14.5, 400, C.mut) + T(x + cw - 18, yy + 108, pv, 14.5, 400, C.mut, 'end'); };
    GS.forEach(function (g, i) { var c = M.g[g[0]].c, p = M.g[g[0]].p, r = ch(c.rv, p.rv), a = df(c.ot, p.ot), b = df(c.pct, p.pct); card(0, i, 'รายได้ (บาท)', mil(c.rv), cd(r), r, 1, (M.rv ? (c.rv / M.rv * 100).toFixed(1) : '0.0') + '% ของทั้งหมด', p.rv ? 'ก่อนหน้า ' + mil(p.rv) : ''); card(1, i, 'Ontime %', P(c.ot), pt(a), a, 1, c.on[0] + '/' + c.on[1] + ' เที่ยว', 'ก่อนหน้า ' + P(p.ot)); card(2, i, '% ค่าจ้างต่อรายได้', P(c.pct), pt(b), b, -1, 'ค่าจ้าง ' + N(c.co), 'ก่อนหน้า ' + P(p.pct), c.pct > M.kpi ? C.bad : C.ink); }); y += 3 * 136 + 6;
    /* สัดส่วน */
    S += box(m, y, IW, 214, ++no, 'สัดส่วนรายได้ เทียบ สัดส่วนค่าจ้างที่เกิน KPI', 'กลุ่มไหนเกินมากกว่าส่วนแบ่งงาน');
    [['รายได้', function (c) { return c.rv; }, M.rv], ['ค่าจ้าง', function (c) { return c.co; }, GS.reduce(function (s, g) { return s + M.g[g[0]].c.co; }, 0)], ['เกิน KPI', function (c) { return Math.max(0, c.ex); }, M.ex]].forEach(function (r, j) { var yy = y + 64 + j * 47, x = m + 130, bw = IW - 130 - 24; S += T(m + 24, yy + 25, r[0], 17, 600); if (!r[2]) { S += T(x, yy + 25, 'ไม่มีส่วนที่เกิน KPI', 15, 400, C.good); return; } GS.forEach(function (g) { var v = r[1](M.g[g[0]].c), q = v / r[2], w = bw * q; if (!v) return; S += R(x, yy, Math.max(1, w - 2), 37, 5, g[2]); var t = g[1] + ' ' + (q * 100).toFixed(0) + '% · ' + N(v), t2 = (q * 100).toFixed(0) + '%', tt = tw(t, 15, 600) < w - 14 ? t : tw(t2, 15, 600) < w - 8 ? t2 : ''; S += T(x + w / 2, yy + 24, tt, 15, 600, '#fff', 'middle'); x += w; }); }); y += 230;
    S += bars(M, m, y, IW, 300, 'c', ++no); y += 316; S += bars(M, m, y, IW, 300, 'o', ++no); y += 316;
    if (opt.gtrend !== false) {
      var tr = M.trend, n = tr.length; S += box(m, y, IW, 350, ++no, 'แนวโน้ม ' + n + ' ' + H.unit, 'แย่ครั้งเดียว หรือแย่ต่อเนื่อง');
      var chart = function (x, w, ti, key, kp) {
        var all = []; tr.forEach(function (r) { GS.forEach(function (g) { if (r[key + g[0]] != null) all.push(r[key + g[0]]); }); }); if (kp) all.push(kp); if (!all.length) return;
        var lo = Math.min.apply(0, all), hi = Math.max.apply(0, all), st = [2, 5, 10, 20].filter(function (v) { return (hi - lo) / v <= 5; })[0] || 25; lo = Math.max(0, Math.floor((lo - st * .4) / st) * st); hi = Math.ceil((hi + st * .4) / st) * st; if (!kp) hi = Math.min(100, hi);
        var x0 = x + 50, x1 = x + w - 70, y0 = y + 100, y1 = y + 290, X = function (i) { return n < 2 ? (x0 + x1) / 2 : x0 + 14 + (x1 - x0 - 20) * i / (n - 1); }, Y = function (v) { return y1 - (v - lo) / (hi - lo) * (y1 - y0); };
        S += T(x, y + 76, ti, 17, 600); for (var v = lo; v <= hi + 1e-6; v += st) S += L(x0, Y(v), x1, Y(v)) + T(x0 - 8, Y(v) + 5, v + '%', 13.5, 400, C.mut, 'end'); if (kp) S += L(x0, Y(kp), x1, Y(kp), C.bad, 2, 'stroke-dasharray="6 5"') + T(x0 + 4, Y(kp) + 17, 'KPI ' + kp + '%', 13, 600, C.bad);
        tr.forEach(function (r, i) { S += T(X(i), y1 + 24, r.l, n > 8 ? 12 : 14, i === n - 1 ? 700 : 400, i === n - 1 ? C.ink : C.mut, 'middle'); }); var ends = [];
        GS.forEach(function (g) { var run = [], fl = function () { if (run.length > 1) S += '<polyline fill="none" stroke="' + g[2] + '" stroke-width="3.5" stroke-linejoin="round" points="' + run.join(' ') + '"/>'; run = []; }; tr.forEach(function (r, i) { var v = r[key + g[0]]; if (v == null) return fl(); run.push(X(i) + ',' + Y(v)); S += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="4.5" fill="' + g[2] + '"/>'; if (i === n - 1) ends.push({ y: Y(v), v: v, c: g[2] }); }); fl(); });
        ends.sort(function (a, b) { return a.y - b.y; }); ends.forEach(function (e, i) { if (i && e.y - ends[i - 1].y < 18) e.y = ends[i - 1].y + 18; S += T(x1 + 8, e.y + 5, e.v.toFixed(2) + '%', 14.5, 700, e.c); }); if (lo > 0) S += T(x, y + 336, 'แกนเริ่มที่ ' + lo + '%', 12.5, 400, C.flat);
      };
      chart(m + 24, 560, '% ค่าจ้างต่อรายได้', 'c', M.kpi); chart(m + 604, 560, 'Ontime %', 'o'); var lx = m + 210; GS.forEach(function (g) { S += dotG(lx, y + 331, g) + T(lx + 14, y + 336, g[1], 14.5, 400, C.mut); lx += tw(g[1], 14.5) + 48; }); y += 366;
    }
    if (opt.gdc !== false) { var hd = 110 + M.dcs.length * 66; S += dcT(M, m, y, IW, hd, ++no); y += hd + 16; }
    if (opt.gheat !== false) { S += heat(M, m, y, IW, 316, ++no, H.heat); y += 332; }
    if (opt.gvol !== false) { S += vol(M, m, y, IW, 312, ++no); y += 328; }
    if (opt.geff !== false) { S += eff(M, m, y, IW, 330, ++no); y += 346; }
    var tables = function (ti, key, unit, q) {
      var h = 62; GS.forEach(function (g) { h += 50 + Math.max(1, M.g[g[0]].c[key][2].length) * 34; }); S += box(m, y, IW, h, ++no, ti, q); var yt = y + 82;
      GS.forEach(function (g) { var o = M.g[g[0]].c[key]; S += dotG(m + 31, yt - 6, g) + T(m + 46, yt, g[1], 17.5, 700) + T(m + 58 + tw(g[1], 17.5, 700), yt, 'เกิน KPI ' + o[1] + ' จาก ' + o[0] + ' ' + unit, 14.5, 400, C.mut); [['ใบ', 740], ['รายได้', 850], ['ค่าจ้าง', 950], ['% ค่าจ้าง', 1050], ['เกิน KPI', 1144]].forEach(function (c) { S += T(m + c[1], yt, c[0], 14.5, 600, C.mut, 'end'); });
        if (!o[2].length) S += T(m + 24, yt + 33, o[0] ? 'ไม่มีรายการที่เกิน KPI' : 'ไม่มีงาน', 15, 400, o[0] ? C.good : C.flat);
        o[2].forEach(function (r, i) { var yy = yt + 10 + i * 34, p = r[4] ? r[5] / r[4] * 100 : null; S += L(m + 20, yy, m + IW - 20, yy) + tag(m + 24, yy + 24, r[2]) + T(m + 72, yy + 24, fit(r[0], 15.5, 600, 545), 15.5, 600) + T(m + 685, yy + 24, sn(r[1]), 14.5, 400, C.mut, 'end') + T(m + 740, yy + 24, N(r[3]), 15.5, 400, C.ink, 'end') + T(m + 850, yy + 24, N(r[4]), 15.5, 400, C.ink, 'end') + T(m + 950, yy + 24, N(r[5]), 15.5, 400, C.ink, 'end') + T(m + 1050, yy + 24, p == null ? 'ไม่มีรายได้' : P(p), p == null ? 13 : 15.5, 700, p == null || p > 2 * M.kpi ? C.bad : C.ink, 'end') + T(m + 1144, yy + 24, N(r[6]), 16, 700, C.bad, 'end'); }); yt += 50 + Math.max(1, o[2].length) * 34; }); y += h + 16;
    };
    if (opt.gjob !== false) { S += job(M, m, y, IW, 328, ++no); y += 344; }
    if (opt.glate !== false) { var hl = 330 + 30 + lateRows(M) * 34 + 44; S += lateP(M, m, y, IW, hl, ++no, sn); y += hl + 16; }
    if (opt.groute !== false) tables('เส้นทางที่เกิน KPI มากสุด', 'R', 'เส้นทาง', 'ต้องปรับเส้นทางไหน'); if (opt.gcar !== false) tables('ทะเบียนที่เกิน KPI มากสุด', 'V', 'คัน', 'ต้องคุยกับรถคันไหน');
    S += T(m + 4, y + 16, 'หมายเหตุ: ' + note(M), 14, 400, C.mut) + T(m + 4, y + 38, '% ค่าจ้าง = ค่าจ้าง ÷ รายได้ · Ontime AB = ลูกค้าในแผน, CC = รถ CC ทุกลูกค้า · ข้อมูลถึง ' + H.end + (opt.gcar !== false || opt.glate !== false ? ' · มีชื่อลูกค้าหรือทะเบียนรถ ใช้ภายในเท่านั้น' : ''), 14, 400, C.mut); y += 60;
    return open(W, y) + DEFS(A) + R(0, 0, W, y, 0, '#f3f5fa') + S + '</svg>';
  }
  window.HUB_PICKGROUP = { model: model, find: find, line: line, svg169: svg169, svgLong: svgLong };
})();
