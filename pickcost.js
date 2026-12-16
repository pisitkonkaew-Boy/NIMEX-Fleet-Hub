/* NIMEX Fleet Hub — สรุปรถเข้ารับ + ต้นทุนงานเข้ารับ (แท็บในศูนย์รายงาน · เฉพาะผู้ดูแล)
   รวม 2 ระบบเป็นภาพเดียว 16:9 (รายวัน / รายสัปดาห์ จ.–ส. / รายเดือน) + ข้อความ LINE
   ตัวเลขมาจากฟังก์ชันเดิมของแต่ละระบบ ผ่าน adapters.js: pickup.pack (planStats + การนับ CC กติกาเดียวกับหน้า Pickup) · inbound.pack (NX.C.aggregate) ไม่มีสูตรใหม่
   Ontime AB = แผนใหม่ ลูกค้าในแผน สินค้าแห้ง · Ontime CC = รถ CC ทุกลูกค้า ตัดตามเวลา CC ของ DC
   ช่วงที่ยังไม่จบ: ตัดที่วันล่าสุดที่มีข้อมูลครบทั้ง 2 ระบบ แล้วเทียบช่วงก่อนที่จำนวนวันทำการเท่ากัน */
(function () {
  'use strict';
  var DT = window.HUB_DATE; if (!DT) return;
  var iso = DT.iso, pd = DT.pd, addD = DT.addD, AD = window.HUB_ADAPTERS;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], TD = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  var DCS = [['691', 'บางนา'], ['621', 'รังสิต'], ['610', 'พุทธมณฑลสาย 3']];
  var MODE = { D: { t: 'ประจำวัน', f: 'Daily', u: 'วันนี้' }, W: { t: 'ประจำสัปดาห์', f: 'Weekly', u: 'สัปดาห์นี้' }, M: { t: 'ประจำเดือน', f: 'Monthly', u: 'เดือนนี้' } };
  var LS = 'nimex-hub-pickcost';
  function ls(v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(LS)) || {}; localStorage.setItem(LS, JSON.stringify(v)); } catch (e) { return {}; } }

  /* ---------- ช่วงเวลา ---------- */
  function dow(s) { return pd(s).getDay(); }
  function monday(s) { return addD(s, -((dow(s) + 6) % 7)); }
  function prevWork(s) { var d = addD(s, -1); return dow(d) === 0 ? addD(d, -1) : d; }
  function workDays(a, b) { var n = 0; for (var d = a; d <= b; d = addD(d, 1)) if (dow(d) !== 0) n++; return n; }
  function monthEnd(s) { var d = pd(s); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }
  function period(mode, ref, latest) {
    var a, b;
    if (mode === 'D') { a = b = dow(ref) === 0 ? prevWork(ref) : ref; return { mode: mode, a: a, b: b, full: true }; }
    if (mode === 'W') { a = monday(ref); b = addD(a, 5); } else { a = ref.slice(0, 8) + '01'; b = monthEnd(a); }
    var lastWork = dow(b) === 0 ? addD(b, -1) : b;
    if (latest && latest < lastWork && latest >= a) return { mode: mode, a: a, b: latest, full: false };
    return { mode: mode, a: a, b: b, full: true };
  }
  function prevOf(p, base) {
    var a, b;
    if (p.mode === 'D') { a = base === 'd' ? prevWork(p.a) : addD(p.a, -7); return { mode: 'D', a: a, b: a }; }
    if (p.mode === 'W') return { mode: 'W', a: addD(p.a, -7), b: addD(p.b, -7) };
    var d = pd(p.a); a = iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)); b = monthEnd(a);
    if (!p.full) { var n = workDays(p.a, p.b), e = a; while (e < b && workDays(a, e) < n) e = addD(e, 1); b = e; }
    return { mode: 'M', a: a, b: b };
  }
  function defRef(mode, latest) {
    if (mode !== 'W') return latest;
    return dow(latest) === 6 || dow(latest) === 0 ? latest : addD(monday(latest), -2);   /* สัปดาห์ล่าสุดที่จบแล้ว */
  }
  function dTh(s, y) { var d = pd(s); return d.getDate() + ' ' + TM[d.getMonth()] + (y ? ' ' + (d.getFullYear() + 543) : ''); }
  function rng(p, y) {
    if (p.a === p.b) return (p.mode === 'D' ? TD[dow(p.a)] + ' ' : '') + dTh(p.a, y);
    return (p.a.slice(0, 7) === p.b.slice(0, 7) ? pd(p.a).getDate() : dTh(p.a, y && p.a.slice(0, 4) !== p.b.slice(0, 4))) + '–' + dTh(p.b, y);
  }
  function tag(p) { return MODE[p.mode].f + '_' + (p.mode === 'D' ? p.a : p.mode === 'W' ? p.a + '_to_' + p.b.slice(5) : p.a.slice(0, 7) + (p.full ? '' : '_to_' + p.b.slice(8))); }

  /* ---------- รวมตัวเลข ---------- */
  function pct(x) { return x && x[1] ? x[0] / x[1] * 100 : null; }
  /* ผลต่างคิดจากค่าที่ปัด 2 ตำแหน่งแล้ว ให้ลบกันตามตัวเลขในภาพได้พอดี */
  function dif(a, b) { return a == null || b == null ? null : +((+a.toFixed(2)) - (+b.toFixed(2))).toFixed(2); }
  function chg(a, b) { return a == null || !b ? null : (a - b) / b * 100; }
  function model(p, q, PC, PP, IC, IP, kpi) {
    var M = { p: p, q: q, kpi: kpi, on: {}, cost: {}, dcs: [] }, names = {};
    DCS.forEach(function (d) { names[d[0]] = d[1]; });
    [PC, PP].forEach(function (x) { if (x) ['AB', 'CC'].forEach(function (g) { Object.keys(x[g].dc).forEach(function (c) { names[c] = names[c] || x.names[c] || c; }); }); });
    var codes = DCS.map(function (d) { return d[0]; }).concat(Object.keys(names).filter(function (c) { return !DCS.some(function (d) { return d[0] === c; }); }));
    ['AB', 'CC'].forEach(function (g) {
      var one = function (c, o) { return { n: c, p: o, v: pct(c), pv: pct(o), d: dif(pct(c), pct(o)) }; };
      M.on[g] = one(PC ? PC[g].t : null, PP ? PP[g].t : null); M.on[g].dc = {};
      codes.forEach(function (c) { M.on[g].dc[c] = one(PC ? PC[g].dc[c] : null, PP ? PP[g].dc[c] : null); });
    });
    ['total', 'AB', 'CC'].forEach(function (g) {
      var z = function (x) { return x && x.trips ? x : null; }, two = function (c, o) { c = z(c); o = z(o); return { c: c, p: o, v: c ? c.pct : null, pv: o ? o.pct : null, d: dif(c ? c.pct : null, o ? o.pct : null) }; };
      M.cost[g] = two(IC && IC.t[g], IP && IP.t[g]); M.cost[g].dc = {};
      codes.forEach(function (c) { M.cost[g].dc[c] = two(IC && IC.dc[c] && IC.dc[c][g], IP && IP.dc[c] && IP.dc[c][g]); });
      var C = M.cost[g].c, P = M.cost[g].p, f = function (k) { return C && P ? chg(C[k], P[k]) : null; }, u = function (x) { return x && x.bills ? x.cost / x.bills : null; };
      M.cost[g].ch = { revenue: f('revenue'), cost: f('cost'), trips: f('trips'), points: f('points'), bills: f('bills'), boxes: f('boxes'), unit: chg(u(C), u(P)) };
    });
    M.dcs = codes.map(function (c) { return { c: c, n: names[c] }; });
    return M;
  }

  /* ---------- ตัวเลข → ข้อความ ---------- */
  var f2 = function (v) { return v == null ? '–' : v.toFixed(2); }, f1 = function (v) { if (v == null) return '–'; if (Math.abs(v) < 0.05) return '0.0%'; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%'; };
  function N(v) { return Math.round(v).toLocaleString('en-US'); }
  function mil(v) { return v == null ? '–' : v >= 1e6 ? (v / 1e6).toFixed(2) + ' ล้าน' : N(v); }
  function flat(d) { return Math.abs(d) < 0.005; }
  function arrow(d) { return flat(d) ? '' : d > 0 ? '▲' : '▼'; }
  function ptx(d) { return d == null ? 'ไม่มีช่วงก่อนหน้า' : flat(d) ? 'เท่าเดิม' : arrow(d) + ' ' + Math.abs(d).toFixed(2) + ' จุด'; }

  /* ประเด็น (กฎคงที่ ไม่ใช้ AI · แก้ข้อความได้ก่อนบันทึก) */
  function issues(M) {
    var out = [], MIN = M.p.mode === 'D' ? 5 : 10;   /* DC ที่เที่ยวน้อยกว่านี้ไม่หยิบมาเป็นประเด็น */
    ['AB', 'CC'].forEach(function (g) {
      var o = M.on[g]; if (o.v == null) return;
      if (o.d == null) { out.push(g + ' ตรงเวลา ' + f2(o.v) + '%'); return; }
      var L = M.dcs.map(function (d) { var x = o.dc[d.c]; return { n: d.n, v: x.v, d: x.d, k: x.n ? x.n[1] : 0, pk: x.p ? x.p[1] : 0 }; }).filter(function (x) { return x.d != null && x.k >= MIN && x.pk >= MIN; });
      var up = L.filter(function (x) { return x.d > 0.005; }), dn = L.filter(function (x) { return x.d < -0.005; }).sort(function (a, b) { return a.d - b.d; });
      if (L.length > 1 && up.length === L.length && L.length === M.dcs.length) out.push(g + ' ตรงเวลาดีขึ้นทุก DC');
      else if (L.length > 1 && dn.length === L.length && L.length === M.dcs.length) out.push(g + ' ตรงเวลาแย่ลงทุก DC (' + dn[0].n + ' เหลือ ' + f2(dn[0].v) + '%)');
      else out.push(g + ' ตรงเวลา' + (flat(o.d) ? 'เท่าเดิม' : (o.d > 0 ? 'ดีขึ้น ' : 'แย่ลง ') + Math.abs(o.d).toFixed(2) + ' จุด') + (dn.length ? (o.d > 0 ? ' แต่' + dn[0].n + ' เหลือ ' + f2(dn[0].v) + '%' : ' (' + dn[0].n + ' เหลือ ' + f2(dn[0].v) + '%)') : ''));
    });
    var w = ['AB', 'CC'].map(function (g) { return { g: g, o: M.cost[g] }; }).filter(function (x) { return x.o.d != null && !flat(x.o.d); }).sort(function (a, b) { return Math.abs(b.o.d) - Math.abs(a.o.d); })[0];
    if (w) out.push('% ค่าจ้าง ' + w.g + (w.o.d > 0 ? ' ขึ้น ' : ' ลง ') + Math.abs(w.o.d).toFixed(2) + ' จุด (รายได้ ' + f1(w.o.ch.revenue) + ' ค่าจ้าง ' + f1(w.o.ch.cost) + ')');
    return out.join(' · ');
  }
  function lineText(M, iss) {
    var G = '🔵', B = '🔴', W = '⚪', p = M.p, L = ['📊 สรุปผล' + MODE[p.mode].t + ' · รถเข้ารับ + ต้นทุนงานเข้ารับ', '📍 BKK 3 DC', '🗓 ' + rng(p, 1) + (p.full ? '' : ' (ยังไม่จบช่วง)'), '↔️ เทียบ ' + rng(M.q, 1), ''];
    var row = function (d, dir) { return d == null || flat(d) ? W : d * dir > 0 ? G : B; };
    L.push('🚚 รถเข้ารับตรงเวลา (Ontime)');
    [['AB', 'AB แห้ง'], ['CC', 'CC เย็น']].forEach(function (g) {
      var o = M.on[g[0]]; if (o.v == null) return L.push(W + ' ' + g[1] + ': ไม่มีข้อมูล');
      L.push(row(o.d, 1) + ' ' + g[1] + ': ' + f2(o.v) + '% (' + N(o.n[0]) + '/' + N(o.n[1]) + ' เที่ยว) ' + ptx(o.d));
      M.dcs.forEach(function (d) { var x = o.dc[d.c]; if (x.v != null) L.push('   • ' + d.n + ' ' + f2(x.v) + '% (' + x.n[0] + '/' + x.n[1] + ')' + (x.d == null ? '' : ' ' + ptx(x.d))); });
    });
    L.push('', '💰 % ค่าจ้างต่อรายได้ (KPI ≤ ' + f2(M.kpi) + '%)');
    [['total', 'รวม'], ['AB', 'AB แห้ง'], ['CC', 'CC เย็น']].forEach(function (g) {
      var o = M.cost[g[0]]; if (o.v == null) return L.push(W + ' ' + g[1] + ': ไม่มีข้อมูล');
      L.push(row(o.d, -1) + ' ' + g[1] + ': ' + f2(o.v) + '% ' + ptx(o.d) + ' · ค่าจ้าง ' + N(o.c.cost) + ' / รายได้ ' + N(o.c.revenue));
    });
    var r = M.cost.total; if (r.c) L.push('', '📦 รายได้งานเข้ารับ ' + N(r.c.revenue) + ' บาท' + (r.ch.revenue == null ? '' : ' (' + f1(r.ch.revenue) + ')'));
    if (iss) L.push('', '📌 ประเด็น', iss.split(/\s+·\s+|\n/).filter(Boolean).map(function (s) { return '• ' + s; }).join('\n'));
    return L.join('\n');
  }

  /* ---------- ภาพ 16:9 (SVG 1920×1080) ---------- */
  var C = { navy: '#0a2a5e', gold: '#f0b90b', ink: '#0f1d36', mut: '#5d6b85', line: '#e3e8f2', good: '#1d57b8', goodB: '#e3ecfb', bad: '#d92626', badB: '#fde6e6', flat: '#8e9bb3', flatB: '#eef1f6', AB: '#e08a00', AB0: '#f5d9a8', CC: '#0ea5e9', CC0: '#b5e2f8' };
  function T(x, y, s, z, w, c, an) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '" font-weight="' + (w || 400) + '" fill="' + (c || C.ink) + '"' + (an ? ' text-anchor="' + an + '"' : '') + '>' + esc(s) + '</text>'; }
  function R(x, y, w, h, r, c, x2) { return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(0, w) + '" height="' + h + '" rx="' + r + '" fill="' + c + '"' + (x2 || '') + '/>'; }
  var CV = null;
  function tw(s, z, w) { CV = CV || document.createElement('canvas').getContext('2d'); CV.font = (w || 400) + ' ' + z + 'px Prompt, sans-serif'; return CV.measureText(String(s)).width; }
  function wrap(s, z, w, max, n) {
    var out = [], cur = ''; String(s).split(/\s+/).forEach(function (x) { var t = cur ? cur + ' ' + x : x; if (cur && tw(t, z, w) > max) { out.push(cur); cur = x; } else cur = t; }); if (cur) out.push(cur);
    if (out.length > n) { out = out.slice(0, n); out[n - 1] += ' …'; } return out;
  }
  function col(d, dir) { return d == null || flat(d) ? C.flat : d * dir > 0 ? C.good : C.bad; }
  function colB(d, dir) { return d == null || flat(d) ? C.flatB : d * dir > 0 ? C.goodB : C.badB; }
  function card(x, y, w, h, o) {
    var s = R(x, y, w, h, 14, '#fff', ' stroke="' + C.line + '"') + R(x, y, w, 8, 4, o.top), px = x + 20;
    s += '<circle cx="' + (px + 7) + '" cy="' + (y + 38) + '" r="7" fill="' + o.dot + '"/>' + T(px + 22, y + 44, o.t, 18.5, 400, C.mut) + T(px, y + 102, o.v, 48, 700, C.ink);
    var tx = o.dt, bw = tw(tx, 18, 700) + 26; s += R(px, y + 118, bw, 30, 15, colB(o.d, o.dir)) + T(px + bw / 2, y + 139, tx, 18, 700, col(o.d, o.dir), 'middle');
    if (o.pv) s += T(px + bw + 10, y + 139, 'ก่อนหน้า ' + o.pv, 15, 400, C.mut);
    return s + T(px, y + h - 13, o.sub, 15, 400, C.mut);
  }
  function box(x, y, w, h, t, note) { return R(x, y, w, h, 16, '#fff', ' stroke="' + C.line + '"') + T(x + 24, y + 38, t, 22, 600, C.ink) + T(x + w - 24, y + 38, note, 15, 400, C.mut, 'end'); }
  function leg(x, y, items) { var s = ''; items.forEach(function (i) { s += R(x, y - 13, 16, 16, 4, i[1]) + T(x + 22, y + 1, i[0], 15.5, 400, C.mut); x += tw(i[0], 15.5) + 54; }); return s; }
  function empty(x, y, w, h) { return T(x + w / 2, y + h / 2 + 20, 'ไม่มีข้อมูลในช่วงนี้', 20, 400, C.flat, 'middle'); }

  function svgOn(M, g, x, y, w, h) {
    var o = M.on[g], s = box(x, y, w, h, 'รถเข้ารับ · Ontime % ราย DC · ' + (g === 'AB' ? 'AB แห้ง' : 'CC เย็น'), g === 'AB' ? 'แผนใหม่ · ลูกค้าในแผน' : 'ตัดตามเวลา CC ของ DC');
    if (o.v == null) return s + empty(x, y, w, h);
    s += leg(x + 24, y + 70, [[rng(M.q), C[g + '0']], [rng(M.p), C[g]]]);
    var x0 = x + 232, cw = 450, y0 = y + 88, rh = (h - 88 - 32) / M.dcs.length;
    [0, 25, 50, 75, 100].forEach(function (v) { var gx = x0 + cw * v / 100; s += '<line x1="' + gx + '" x2="' + gx + '" y1="' + y0 + '" y2="' + (y + h - 32) + '" stroke="' + C.line + '"/>' + T(gx, y + h - 12, v + '%', 14, 400, C.mut, 'middle'); });
    var bh = Math.min(22, rh / 2 - 5);
    M.dcs.forEach(function (d, i) {
      var e = o.dc[d.c], cy = y0 + rh * i + rh / 2, few = e.n && e.p && e.p[1] < 10;
      s += T(x + 24, cy - 2, d.n, 19, 600, C.ink) + T(x + 24, cy + 19, e.n ? N(e.n[0]) + '/' + N(e.n[1]) + ' เที่ยว' + (few ? ' (ก่อนหน้า ' + e.p[1] + ')' : '') : 'ไม่มีเที่ยว', 14.5, 400, C.mut);
      if (e.pv != null) s += R(x0, cy - bh - 2, cw * e.pv / 100, bh, 4, C[g + '0']) + T(x0 + cw * e.pv / 100 + 8, cy - bh / 2 + 3.5, f2(e.pv) + '%', 15, 400, C.mut);
      if (e.v != null) s += R(x0, cy + 2, cw * e.v / 100, bh, 4, C[g]) + T(x0 + cw * e.v / 100 + 8, cy + bh / 2 + 7.5, f2(e.v) + '%', 15.5, 700, C.ink);
      s += T(x + w - 24, cy + 6, e.v == null ? '–' : e.d == null ? 'ไม่มีช่วงก่อนหน้า' : ptx(e.d), e.d == null ? 14 : 18, 600, col(e.d, 1), 'end');
    });
    return s;
  }
  function svgDc(M, x, y, w, h) {
    var s = box(x, y, w, h, 'ต้นทุนเข้ารับ · % ค่าจ้างต่อรายได้ ราย DC', 'เส้นประ = KPI ' + (+M.kpi) + '%');
    if (M.cost.total.v == null) return s + empty(x, y, w, h);
    s += leg(x + 24, y + 70, [['AB ก่อนหน้า', C.AB0], ['AB ' + MODE[M.p.mode].u, C.AB], ['CC ก่อนหน้า', C.CC0], ['CC ' + MODE[M.p.mode].u, C.CC]]);
    var mx = M.kpi * 1.2; M.dcs.forEach(function (d) { ['AB', 'CC'].forEach(function (g) { var e = M.cost[g].dc[d.c]; mx = Math.max(mx, e.v || 0, e.pv || 0); }); });
    var st = mx > 50 ? 20 : mx > 25 ? 10 : 5, top = Math.ceil(mx / st - 0.02) * st, x0 = x + 252, cw = 500, y0 = y + 86, rh = (h - 86 - 32) / M.dcs.length, bh = Math.min(13, (rh - 8) / 4 - 1.5);
    for (var v = 0; v <= top; v += st) { var gx = x0 + cw * v / top; s += '<line x1="' + gx + '" x2="' + gx + '" y1="' + y0 + '" y2="' + (y + h - 32) + '" stroke="' + C.line + '"/>' + T(gx, y + h - 12, v + '%', 14, 400, C.mut, 'middle'); }
    M.dcs.forEach(function (d, i) {
      var ty = y0 + rh * i + (rh - 4 * (bh + 1.5)) / 2, cy = y0 + rh * i + rh / 2;
      s += T(x + 24, cy + 7, d.n + ' (' + d.c + ')', 19, 600, C.ink);
      ['AB', 'CC'].forEach(function (g, j) {
        var e = M.cost[g].dc[d.c], yy = ty + j * 2 * (bh + 1.5);
        if (e.pv != null) s += R(x0, yy, cw * Math.min(e.pv, top) / top, bh, 3, C[g + '0']);
        if (e.v != null) s += R(x0, yy + bh + 1.5, cw * Math.min(e.v, top) / top, bh, 3, C[g]) + T(x0 + cw * Math.min(e.v, top) / top + 7, yy + 2 * bh, f2(e.v) + '%', 14, 700, C.ink);
        s += T(x + w - 24, cy - 5 + j * 23, g + ' ' + (e.v == null || e.d == null ? '–' : flat(e.d) ? 'เท่าเดิม' : arrow(e.d) + ' ' + Math.abs(e.d).toFixed(2)), 16.5, 600, col(e.v == null ? null : e.d, -1), 'end');
      });
    });
    var kx = x0 + cw * M.kpi / top; return s + '<line x1="' + kx + '" x2="' + kx + '" y1="' + (y0 - 4) + '" y2="' + (y + h - 32) + '" stroke="' + C.bad + '" stroke-width="2" stroke-dasharray="6 5"/>';
  }
  var ROWS = [['revenue', 'รายได้', 1], ['cost', 'ค่าจ้าง', -1], ['trips', 'เที่ยว', 0], ['points', 'จุดเข้ารับ', 0], ['bills', 'บิล', 1], ['boxes', 'กล่อง', 1], ['unit', 'ค่าจ้าง/บิล', -1]];
  function svgChg(M, x, y, w, h) {
    var s = box(x, y, w, h, 'ต้นทุนเข้ารับ · เปลี่ยนแปลงเทียบช่วงก่อน (%)', 'น้ำเงิน = ดีขึ้น · แดง = แย่ลง · เทา = ปริมาณงาน');
    var mx = 0; ['AB', 'CC'].forEach(function (g) { ROWS.forEach(function (r) { mx = Math.max(mx, Math.abs(M.cost[g].ch[r[0]] || 0)); }); });
    if (!mx) return s + T(x + w / 2, y + h / 2 + 20, 'ไม่มีช่วงก่อนหน้า', 20, 400, C.flat, 'middle');
    var y0 = y + 84, rh = (h - 84 - 14) / ROWS.length, half = 112;
    ROWS.forEach(function (r, i) { s += T(x + 24, y0 + rh * i + rh / 2 + 6, r[1], 18, 600, C.ink); });
    ['AB', 'CC'].forEach(function (g, j) {
      var cx = x + 344 + j * 372;
      s += '<circle cx="' + (cx - 44) + '" cy="' + (y + 65) + '" r="6.5" fill="' + C[g] + '"/>' + T(cx - 31, y + 71, g === 'AB' ? 'AB แห้ง' : 'CC เย็น', 17, 600, C.ink);
      ROWS.forEach(function (r, i) {
        var v = M.cost[g].ch[r[0]], cy = y0 + rh * i + rh / 2; if (v == null) { s += T(cx + 10, cy + 6, '–', 16, 400, C.flat); return; }
        var L = Math.max(1.5, half * Math.abs(v) / mx), c = !r[2] || Math.abs(v) < 0.05 ? C.flat : v * r[2] > 0 ? C.good : C.bad;
        s += R(v < 0 ? cx - L : cx, cy - 9.5, L, 19, 3, c) + T(v < 0 ? cx - L - 7 : cx + L + 7, cy + 6, f1(v), 16, 600, c, v < 0 ? 'end' : 'start');
      });
      s += '<line x1="' + cx + '" x2="' + cx + '" y1="' + (y0 - 2) + '" y2="' + (y + h - 12) + '" stroke="#55657f" stroke-width="1.5"/>';
    });
    return s;
  }
  function svg(A, M, iss) {
    var W = 1920, H = 1080, p = M.p, m = 40, g = 18, s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><style>' + A.css + ' text{font-family:Prompt,sans-serif}</style><linearGradient id="pcH"><stop offset="0" stop-color="#0a2a5e"/><stop offset="1" stop-color="#163f86"/></linearGradient></defs>' + R(0, 0, W, H, 0, '#f3f5fa') + R(0, 0, W, 117, 0, 'url(#pcH)') + R(0, 117, W, 3, 0, C.gold);
    s += R(36, 16, 140, 88, 12, '#fff') + '<image href="' + A.logo + '" x="44" y="20" width="124" height="80" preserveAspectRatio="xMidYMid meet"/>';
    s += T(204, 58, 'สรุปผล' + MODE[p.mode].t + ' · รถเข้ารับสินค้า และต้นทุนงานเข้ารับ', 37, 700, '#fff');
    var n = workDays(p.a, p.b), pn = M.q ? workDays(M.q.a, M.q.b) : 0;
    s += T(204, 97, rng(p, 1) + ' เทียบ ' + rng(M.q, 1) + (p.mode === 'W' ? '  (' + n + ' วันทำการ จ.–' + TD[dow(p.b)] + ')' : p.mode === 'M' ? '  (' + n + (pn === n ? '' : ' และ ' + pn) + ' วันทำการ)' : ''), 25, 600, C.gold);
    var bt = 'BKK · ' + M.dcs.length + ' DC · AB / CC', bw = tw(bt, 22, 600) + 44; s += R(W - 36 - bw, 30, bw, 58, 29, 'rgba(255,255,255,.14)', ' stroke="rgba(255,255,255,.4)"') + T(W - 36 - bw / 2, 67, bt, 22, 600, '#fff', 'middle');
    var cw = (W - 2 * m - 5 * g) / 6, y1 = 138, ch = 182, pc = function (o) { return o.v == null ? '–' : f2(o.v) + '%'; }, pv = function (o) { return o.pv == null ? '' : f2(o.pv) + '%'; }, on = M.on, c = M.cost, t = c.total;
    var onc = function (k, tt) { var o = on[k]; return { t: tt, dot: C[k], top: C.navy, v: pc(o), d: o.d, dir: 1, dt: ptx(o.d), pv: pv(o), sub: o.n ? N(o.n[0]) + '/' + N(o.n[1]) + ' เที่ยว · Delay ' + N(o.n[2]) + (o.n[3] ? ' · กำลังเข้าคลัง ' + N(o.n[3]) : '') : 'ไม่มีเที่ยว' }; };
    var coc = function (k, tt, dot) { var o = c[k]; return { t: tt, dot: dot, top: C.gold, v: pc(o), d: o.d, dir: -1, dt: ptx(o.d), pv: pv(o), sub: k === 'total' ? 'KPI ≤ ' + f2(M.kpi) + '%' : o.c ? 'ค่าจ้าง ' + N(o.c.cost) + ' / รายได้ ' + mil(o.c.revenue) : 'ไม่มีข้อมูล' }; };
    var rd = t.ch.revenue, sg = function (v) { return v == null ? '–' : arrow(v) + Math.abs(v).toFixed(1) + '%'; };
    [onc('AB', 'Ontime % AB แห้ง'), onc('CC', 'Ontime % CC เย็น'), coc('total', '% ค่าจ้างต่อรายได้ รวม', C.navy), coc('AB', '% ค่าจ้างต่อรายได้ AB', C.AB), coc('CC', '% ค่าจ้างต่อรายได้ CC', C.CC),
      { t: 'รายได้งานเข้ารับ (บาท)', dot: C.navy, top: C.gold, v: t.c ? mil(t.c.revenue) : '–', d: rd, dir: 1, dt: rd == null ? 'ไม่มีช่วงก่อนหน้า' : arrow(rd) + ' ' + Math.abs(rd).toFixed(1) + '%', pv: t.p ? mil(t.p.revenue) : '', sub: 'AB ' + sg(c.AB.ch.revenue) + ' · CC ' + sg(c.CC.ch.revenue) }
    ].forEach(function (o, i) { s += card(m + i * (cw + g), y1, cw, ch, o); });
    var L = wrap('ประเด็น: ' + (iss || '–'), 18, 600, W - 2 * m - 48, 2), fh = 46 + L.length * 26, fy = H - 14 - fh, y2 = y1 + ch + 16, ph = (fy - 14 - y2 - 16) / 2, pw = (W - 2 * m - 20) / 2, x2 = m + pw + 20, y3 = y2 + ph + 16;
    s += svgOn(M, 'AB', m, y2, pw, ph) + svgOn(M, 'CC', x2, y2, pw, ph) + svgDc(M, m, y3, pw, ph) + svgChg(M, x2, y3, pw, ph);
    s += R(m, fy, W - 2 * m, fh, 12, '#fff', ' stroke="' + C.line + '"'); L.forEach(function (l, i) { s += T(m + 22, fy + 29 + i * 26, l, 18, 600, C.ink); });
    return s + T(m + 22, fy + fh - 15, 'หมายเหตุ: Ontime AB = แผนใหม่ ลูกค้าในแผน สินค้าแห้ง (กลุ่มทันตัดตามเวลา DC · กลุ่มตกตัด 20:00) · Ontime CC = รถ CC ทุกลูกค้า ตัดตามเวลา CC ของ DC · % ค่าจ้าง = ค่าจ้าง ÷ รายได้ (เข้ารับในสายคิดสัดส่วนจริง) · ข้อมูลถึง ' + dTh(p.b, 1), 14.5, 400, C.mut) + '</svg>';
  }

  /* ---------- หน้าจอ ---------- */
  var U = Object.assign({ mode: 'W', base: 'w', fmt: '169', page: 'all' }, ls()), CUR = null, SEQ = 0; U.txt = U.txt || {}; U.sec = Object.assign({ job: true, late: true, route: true, gtrend: true, gdc: true, gheat: true, gvol: true, geff: true, gjob: true, glate: true, groute: true, gcar: true }, U.sec);
  function X() { return window.HUB_REPORT._x; }
  function save() { ls({ mode: U.mode, base: U.base, fmt: U.fmt, page: U.page, sec: U.sec, txt: U.txt }); }
  function say(t, bad) { var e = $('pcMsg'); if (e) { e.textContent = t; e.classList.toggle('bad', !!bad); } }
  function key() { return tag(CUR.M.p) + (CUR.M.p.mode === 'D' ? U.base : ''); }
  function gaps(p, days, nm) { var o = []; for (var d = p.a; d <= p.b; d = addD(d, 1)) if (dow(d) !== 0 && days.indexOf(d) < 0) o.push(dTh(d)); return o.length ? nm + ' ไม่มีข้อมูลวันที่ ' + o.join(', ') : ''; }
  function render(host) {
    host.innerHTML = '<div class="rep-row"><div class="seg rep-mode" id="pcMode"><button type="button" data-m="D">รายวัน</button><button type="button" data-m="W">รายสัปดาห์</button><button type="button" data-m="M">รายเดือน</button></div>' +
      '<label class="rep-date"><button type="button" class="act" data-mv="-1" aria-label="ช่วงก่อน">‹</button><input type="date" id="pcDate" aria-label="เลือกวันที่"><button type="button" class="act" data-mv="1" aria-label="ช่วงถัดไป">›</button></label>' +
      '<div class="seg" id="pcBase"><button type="button" data-b="w">เทียบวันเดียวกันสัปดาห์ก่อน</button><button type="button" data-b="d">เทียบวันทำการก่อน</button></div><span style="flex:1"></span><button type="button" class="btn sec" id="pcFresh">ดึงข้อมูลใหม่</button></div>' +
      '<div class="rep-row"><div class="seg rep-mode" id="pcPage"><button type="button" data-g="all">หน้าสรุปรวม</button><button type="button" data-g="group">หน้าแยกกลุ่มรถ</button></div><div class="seg rep-mode" id="pcFmt"><button type="button" data-f="169">ภาพ 16:9</button><button type="button" data-f="long">แบบยาว (ละเอียด)</button></div><span id="pcSec" class="pc-sec"><b>แสดงหัวข้อ</b>' +
      [['job', '4 แยกตามประเภทงาน'], ['late', '5 เที่ยวล่าช้า + ลูกค้า'], ['route', '6 รถบริษัท/รถร่วม เส้นทาง ทะเบียน'], ['gtrend', 'แนวโน้ม'], ['gdc', 'ราย DC'], ['gheat', 'Ontime รายช่วง'], ['gvol', 'ปริมาณงาน'], ['geff', 'ประสิทธิภาพ'], ['gjob', 'ประเภทงาน'], ['glate', 'เที่ยวล่าช้า + ลูกค้า'], ['groute', 'เส้นทาง'], ['gcar', 'ทะเบียน']].map(function (x) { return '<label data-pg="' + (x[0][0] === 'g' ? 'group' : 'all') + '"><input type="checkbox" data-s="' + x[0] + '"' + (U.sec[x[0]] ? ' checked' : '') + '>' + x[1] + '</label>'; }).join('') + '</span></div>' +
      '<div class="rep-msg" id="pcMsg" role="status"></div><div class="pc-find" id="pcFind" hidden></div><div class="pc-prev" id="pcPrev"></div>' +
      '<div id="pcOut" hidden><label class="pc-l pc-iss" for="pcIss">ประเด็น (ระบบร่างให้ แก้ได้ · ใช้ทั้งในภาพและข้อความ LINE)</label><textarea id="pcIss" class="pc-ta pc-iss" rows="2" maxlength="420"></textarea>' +
      '<div class="rep-row"><button type="button" class="btn pri" id="pcPng">บันทึกภาพ PNG</button><button type="button" class="btn sec" id="pcCopy">คัดลอกข้อความ LINE</button><button type="button" class="btn sec pc-iss" id="pcAuto">ใช้ประเด็นที่ระบบร่าง</button></div>' +
      '<textarea id="pcLine" class="pc-ta" rows="14" readonly aria-label="ข้อความ LINE"></textarea></div>';
    [].forEach.call(host.querySelectorAll('[data-m]'), function (b) { b.onclick = function () { U.mode = b.dataset.m; U.ref = null; save(); load(); }; });
    [].forEach.call(host.querySelectorAll('[data-b]'), function (b) { b.onclick = function () { U.base = b.dataset.b; save(); load(); }; });
    [].forEach.call(host.querySelectorAll('[data-mv]'), function (b) { b.onclick = function (e) { e.preventDefault(); if (!U.ref) return; var n = +b.dataset.mv, r = U.ref; if (U.mode === 'D') { r = n < 0 ? prevWork(r) : addD(r, 1); if (dow(r) === 0) r = addD(r, 1); } else if (U.mode === 'W') r = addD(monday(r), 7 * n); else { var d = pd(r); r = iso(new Date(d.getFullYear(), d.getMonth() + n, 1)); } U.ref = r; load(); }; });
    [].forEach.call(host.querySelectorAll('#pcPage [data-g]'), function (b) { b.onclick = function () { U.page = b.dataset.g; save(); fmtUI(); draw(); }; });
    [].forEach.call(host.querySelectorAll('[data-f]'), function (b) { b.onclick = function () { U.fmt = b.dataset.f; save(); fmtUI(); draw(); }; });
    [].forEach.call(host.querySelectorAll('[data-s]'), function (b) { b.onchange = function () { U.sec[b.dataset.s] = b.checked; save(); draw(); }; });
    $('pcDate').onchange = function () { if (/^\d{4}-\d\d-\d\d$/.test(this.value)) { U.ref = this.value; load(); } };
    $('pcFresh').onclick = function () { ['pickup', 'inbound'].forEach(function (s) { window.HUB_FRAMES.drop(s); }); load(); };
    var tm; $('pcIss').oninput = function () { if (!CUR) return; U.txt[key()] = this.value.replace(/\s*\n\s*/g, ' '); var ks = Object.keys(U.txt); if (ks.length > 40) delete U.txt[ks[0]]; save(); clearTimeout(tm); tm = setTimeout(draw, 350); };
    $('pcAuto').onclick = function () { if (!CUR) return; delete U.txt[key()]; save(); $('pcIss').value = issues(CUR.M); draw(); };
    $('pcPng').onclick = function () { var b = this; if (!CUR || (U.page === 'group' ? !CUR.G : U.fmt === 'long' && !CUR.X)) return; b.disabled = true; var M = CUR.M; X().assets().then(function (A) { return X().svgToPng(image(A, M, txt()), 2); }).then(function (bl) { X().saveBlob(bl, 'NIMEX_Pickup-Cost_' + (U.page === 'group' ? 'Vehicle-Group_' : '') + tag(M.p) + (U.fmt === 'long' ? '_Long.png' : '_16x9.png')); say('บันทึกภาพแล้ว'); if (!$('pcPrev').firstChild) draw(); }).catch(function (e) { say(e.message || 'สร้างภาพไม่สำเร็จ', true); }).then(function () { b.disabled = false; }); };
    $('pcCopy').onclick = function () { var t = $('pcLine'), ok = function () { say('คัดลอกข้อความ LINE แล้ว'); }, old = function () { t.select(); document.execCommand('copy'); ok(); }; if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, old); else old(); };
    load();
  }
  function txt() { var v = U.txt[key()]; return v === undefined ? issues(CUR.M) : v; }
  function fmtUI() { [].forEach.call(document.querySelectorAll('#pcFmt [data-f]'), function (b) { b.classList.toggle('on', b.dataset.f === U.fmt); }); [].forEach.call(document.querySelectorAll('#pcPage [data-g]'), function (b) { b.classList.toggle('on', b.dataset.g === U.page); }); [].forEach.call(document.querySelectorAll('#pcSec [data-pg]'), function (b) { b.hidden = b.dataset.pg !== U.page; }); [].forEach.call(document.querySelectorAll('.pc-iss'), function (b) { b.hidden = U.page === 'group'; }); $('pcSec').hidden = U.fmt !== 'long'; $('pcPrev').classList.toggle('long', U.fmt === 'long'); }
  var URLP = null;
  function draw() {
    if (!CUR) return; var M = CUR.M, t = txt(), grp = U.page === 'group', need = grp ? 'G' : 'X';
    if (!CUR[need] && !CUR['e' + need]) { try { CUR[need] = grp ? groups(CUR.w[0], CUR.w[1], M) : deep(CUR.w[0], CUR.w[1], M.p, M.q); } catch (e) { CUR['e' + need] = e; console.warn('[pickcost]', need, e); } }
    $('pcLine').value = grp ? (CUR.G ? window.HUB_PICKGROUP.line(CUR.G, head(M)) : '') : lineText(M, t);
    var fd = grp ? (CUR.G ? window.HUB_PICKGROUP.find(CUR.G) : []) : CUR.X ? window.HUB_PICKLONG.find(M, CUR.X) : [];
    $('pcFind').hidden = !fd.length; $('pcFind').innerHTML = '<b>เรื่องสำคัญ ' + fd.length + ' เรื่อง</b> <small>เห็นเฉพาะหน้านี้ ไม่อยู่ในภาพและข้อความ LINE</small><ol>' + fd.map(function (f) { return '<li><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></li>'; }).join('') + '</ol>';
    if (grp ? !CUR.G : !CUR.X && U.fmt === 'long') { var er = CUR['e' + need]; $('pcPrev').innerHTML = ''; say('สร้างหน้านี้ไม่สำเร็จ: ' + (er && er.message || '') + ' · หน้าสรุปรวม 16:9 ยังใช้ได้', true); return; }
    return X().assets().then(function (A) { if (!CUR || CUR.M !== M) return; if (URLP) URL.revokeObjectURL(URLP); URLP = URL.createObjectURL(new Blob([image(A, M, t)], { type: 'image/svg+xml' })); $('pcPrev').innerHTML = '<img alt="ตัวอย่างภาพสรุปรถเข้ารับและต้นทุน" src="' + URLP + '">'; });
  }
  function load() {
    var my = ++SEQ, F = window.HUB_FRAMES; CUR = null; $('pcOut').hidden = true; $('pcFind').hidden = true; $('pcPrev').innerHTML = ''; fmtUI();
    [].forEach.call(document.querySelectorAll('#pcMode [data-m]'), function (b) { b.classList.toggle('on', b.dataset.m === U.mode); });
    [].forEach.call(document.querySelectorAll('#pcBase [data-b]'), function (b) { b.classList.toggle('on', b.dataset.b === U.base); }); $('pcBase').hidden = U.mode !== 'D';
    say('กำลังดึงข้อมูลจาก Pickup Vehicle และ Inbound Cost…');
    if (F.old) F.old(['pickup', 'inbound']);
    return Promise.all([F.load('pickup'), F.load('inbound')]).then(function (w) {
      if (my !== SEQ) return; if (!w[0] || !w[1]) throw new Error('โหลด' + (!w[0] ? ' Pickup Vehicle' : '') + (!w[1] ? ' Inbound Cost' : '') + ' ไม่สำเร็จ · กด "ดึงข้อมูลใหม่"');
      var l1 = AD.pickup.latest(w[0]), l2 = AD.inbound.latest(w[1]), lt = l1 < l2 ? l1 : l2; if (!U.ref) U.ref = defRef(U.mode, lt); $('pcDate').value = U.ref;
      var r = build(w[0], w[1], U.mode, U.ref, U.base), M = r.M;
      if (M.on.AB.v == null && M.on.CC.v == null && M.cost.total.v == null) { say('ไม่มีข้อมูลช่วง ' + rng(M.p, 1) + ' · ข้อมูลล่าสุด Pickup ' + dTh(l1) + ' · Inbound ' + dTh(l2), true); return; }
      r.w = w; CUR = r; $('pcOut').hidden = false; $('pcIss').value = txt(); say((M.p.full ? '' : 'ช่วงยังไม่จบ นับถึง ' + dTh(M.p.b) + ' · ') + (r.warn.length ? '⚠ ' + r.warn.join(' · ') : 'ข้อมูลครบทั้ง 2 ระบบ'), r.warn.length > 0); return draw();
    }).catch(function (e) { if (my === SEQ) say(e.message || 'ดึงข้อมูลไม่สำเร็จ', true); });
  }
  /* ---------- ข้อมูลแบบยาว ---------- */
  function back(p) {
    var ps = [p], n = p.mode === 'D' ? 10 : 6; while (ps.length < n) { var f = ps[0]; ps.unshift(p.mode === 'D' ? prevOf(f, 'd') : p.mode === 'W' ? { mode: 'W', a: addD(f.a, -7), b: addD(monday(f.a), -2), full: true } : prevOf({ mode: 'M', a: f.a, b: f.b, full: true })); }
    return ps;
  }
  function split(p) {   /* ช่วงย่อยของตารางสี: วัน → 6 วันทำการล่าสุด · สัปดาห์ → รายวัน · เดือน → รายสัปดาห์ */
    var hs = [], d; if (p.mode === 'D') hs = back(p).slice(-6); else if (p.mode === 'W') for (d = p.a; d <= p.b; d = addD(d, 1)) hs.push({ a: d, b: d }); else for (d = p.a; d <= p.b; d = addD(monday(d), 7)) { var e = addD(monday(d), 6); hs.push({ a: d, b: e < p.b ? e : p.b }); }
    return hs;
  }
  function colsOf(p, hs) { return hs.map(function (x) { return x.a === x.b && p.mode !== 'M' ? TD[dow(x.a)] + ' ' + pd(x.a).getDate() : pd(x.a).getDate() + (x.a === x.b ? '' : '–' + pd(x.b).getDate()); }); }
  function tl(x) { var d = pd(x.a); return x.mode === 'M' ? TM[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(2) : dTh(x.a); }
  function groups(wp, wi, M) {
    var P = AD.pickup, I = AD.inbound, ty = P.typeOf(wp), f = function (x) { return { l: tl(x), i: I.groups(wi, x.a, x.b, ty), o: P.groups(wp, x.a, x.b) }; }, c = f(M.p), q = f(M.q), hs = split(M.p), hp = hs.map(function (x) { return P.groups(wp, x.a, x.b); }), H = { cols: colsOf(M.p, hs), g: {} }, lt = {};
    ['C', 'P', 'X'].forEach(function (k) { H.g[k] = hp.map(function (x) { return x && x[k] ? x[k].AB.slice(0, 2).concat(x[k].CC.slice(0, 2)) : [0, 0, 0, 0]; }); lt[k] = P.deep(wp, M.p.a, M.p.b, k); });
    return window.HUB_PICKGROUP.model({ i: [c.i, q.i], o: [c.o, q.o], heat: H, late: lt, dcs: M.dcs, kpi: M.kpi, trend: back(M.p).map(function (x) { return x === M.p ? c : f(x); }) });
  }
  function deep(wp, wi, p, q) {
    var P = AD.pickup, I = AD.inbound, ty = P.typeOf(wp), D = P.deep(wp, p.a, p.b), D0 = P.deep(wp, q.a, q.b), J = I.deep(wi, p.a, p.b, ty), J0 = I.deep(wi, q.a, q.b, ty);
    var ps = back(p);
    var tr = ps.map(function (x) { var a = P.pack(wp, x.a, x.b), c = I.pack(wi, x.a, x.b), z = function (g) { return c && c.t[g].trips ? c.t[g].pct : null; }, d = pd(x.a); return { l: p.mode === 'M' ? TM[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(2) : dTh(x.a), oAB: a ? pct(a.AB.t) : null, oCC: a ? pct(a.CC.t) : null, cAB: z('AB'), cCC: z('CC') }; });
    while (tr.length > 1 && tr[0].oAB == null && tr[0].oCC == null && tr[0].cAB == null && tr[0].cCC == null) tr.shift();
    var hs = split(p), H = { cols: colsOf(p, hs), dc: {} }, hp = hs.map(function (x) { return P.pack(wp, x.a, x.b); });
    CUR.M.dcs.forEach(function (c) { H.dc[c.c] = hp.map(function (x) { var a = x && x.AB.dc[c.c], b = x && x.CC.dc[c.c]; return [a ? a[0] : 0, a ? a[1] : 0, b ? b[0] : 0, b ? b[1] : 0]; }); });
    var E = { n: 0, over: 0, top: [] };
    return { trend: tr, heat: H, job: [J && J.job, J0 && J0.job], type: [J && J.type, J0 && J0.type], xb: J ? J.xb : 0, route: J ? J.route : E, car: J ? J.car : { C: E, P: E }, grp: [D, D0], late: D };
  }
  function head(M) {
    var p = M.p, n = workDays(p.a, p.b), o = { D: ['วันทำการ', '6 วันทำการล่าสุด', ''], W: ['สัปดาห์', 'รายวัน', 'วันที่ = วันจันทร์ของสัปดาห์'], M: ['เดือน', 'รายสัปดาห์ (วันที่)', p.full ? '' : 'เดือนล่าสุดยังไม่จบ'] }[p.mode];
    return { mode: MODE[p.mode].t, range: rng(p, 1) + ' เทียบ ' + rng(M.q, 1) + (p.mode === 'D' ? '' : ' (' + n + ' วันทำการ)'), unit: o[0], heat: o[1], note: o[2], end: dTh(p.b, 1), opt: U.sec };
  }
  function image(A, M, t) {
    if (U.page === 'group') return window.HUB_PICKGROUP[U.fmt === 'long' ? 'svgLong' : 'svg169'](A, CUR.G, head(M));
    return U.fmt === 'long' ? window.HUB_PICKLONG.svg(A, M, CUR.X, head(M)) : svg(A, M, t); }
  function build(wp, wi, mode, ref, base) {
    var l1 = AD.pickup.latest(wp), l2 = AD.inbound.latest(wi), p = period(mode, ref, l1 < l2 ? l1 : l2), q = prevOf(p, base);
    var a = AD.pickup.pack(wp, p.a, p.b), b = AD.pickup.pack(wp, q.a, q.b), c = AD.inbound.pack(wi, p.a, p.b), d = AD.inbound.pack(wi, q.a, q.b);
    return { M: model(p, q, a, b, c, d, AD.inbound.kpi(wi)), warn: [gaps(p, a ? a.days : [], 'Pickup'), gaps(p, c ? c.days : [], 'Inbound'), gaps(q, b ? b.days : [], 'Pickup (ช่วงก่อน)'), gaps(q, d ? d.days : [], 'Inbound (ช่วงก่อน)')].filter(Boolean) };
  }
  window.HUB_PICKCOST = { render: render, _t: { build: build, svg: svg, issues: issues, line: lineText, period: period, prevOf: prevOf, defRef: defRef } };
})();
