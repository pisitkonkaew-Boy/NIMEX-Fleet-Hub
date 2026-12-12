/* NIMEX Fleet Hub — ภาพรวมผู้บริหาร: แชร์ / ส่งออก (ตามสกิล nimex-export-infographic-169)
   เลือกหัวข้อเอง → Excel (1 ชีตต่อหัวข้อ) · PowerPoint · PNG ยาว · ข้อความ LINE · อินโฟกราฟิก 16:9 (3840×2160)
   ราย DC ทุกตัวชี้วัด (ตารางสี ทุก DC หน้าเดียว ดี → แย่) A4 แนวตั้ง / 16:9 / Excel = เฉพาะผู้ดูแล (มีรหัสผู้ดูแลในเบราว์เซอร์นี้)
   ภาพสร้างจาก SVG ล้วน ฝังฟอนต์ Prompt + โลโก้ (ไม่ใช้ html2canvas) · ไม่แสดงชื่อระบบต้นทาง · ผ่าน/ดีขึ้น = น้ำเงิน แย่ลง = แดง */
(function () {
  'use strict';
  var X = window.HUB_EXEC; if (!X) return;
  var S = X.state, esc = X.esc, $ = function (id) { return document.getElementById(id); };
  var CDN = { xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', pptx: 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js' };
  var C = { bg: '#0E2A47', pn: '#14355A', pn2: '#102D4C', ln: '#2B4A6E', gold: '#C8A24A', ink: '#FFFFFF', mut: '#AFC0D4', good: '#4C9BFF', warn: '#F2B84B', bad: '#F2705E', grey: '#8A9BB0', soft: '#D5DFEA' };
  var SC = { ok: C.good, up: C.good, warn: C.warn, bad: C.bad, down: C.bad, flat: C.grey, n: '#5E7895' };
  var FILL = { ok: 'rgba(76,155,255,0.24)', up: 'rgba(76,155,255,0.24)', warn: 'rgba(242,184,75,0.24)', bad: 'rgba(242,112,94,0.28)', down: 'rgba(242,112,94,0.28)', flat: 'rgba(255,255,255,0.06)', n: '#102D4C' };
  var TXT = { ok: '#B8D6FF', up: '#B8D6FF', warn: '#F8D58A', bad: '#FFB3AA', down: '#FFB3AA', flat: '#D5DFEA', n: '#5E7895' };

  function loadLib(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('lib')); }; document.head.appendChild(s); }); }
  function dataUrl(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.blob(); }).then(function (b) { return new Promise(function (res) { var f = new FileReader(); f.onload = function () { res(f.result); }; f.readAsDataURL(b); }); }); }
  var ASSET = null;
  function assets() {
    if (ASSET) return ASSET;
    var F = ['thai-400', 'latin-400', 'thai-600', 'latin-600', 'thai-700', 'latin-700'];
    ASSET = Promise.all([dataUrl('logo.png')].concat(F.map(function (f) { return dataUrl('fonts/prompt-' + f + '.woff2'); }))).then(function (r) {
      return { logo: r[0], css: F.map(function (f, i) { return '@font-face{font-family:Prompt;font-weight:' + f.split('-')[1] + ';src:url(' + r[i + 1] + ')}'; }).join('') };
    });
    return ASSET;
  }
  function svgToPng(svg, scale) {
    return new Promise(function (res, rej) {
      var m = svg.match(/width="(\d+)" height="(\d+)"/), W = +m[1], H = +m[2], img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      img.onload = function () { setTimeout(function () { var c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale; var x = c.getContext('2d'); x.scale(scale, scale); x.drawImage(img, 0, 0, W, H); URL.revokeObjectURL(url); c.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png'); }, 60); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('svg')); };
      img.src = url;
    });
  }
  function saveBlob(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  function b64(blob) { return new Promise(function (res) { var f = new FileReader(); f.onload = function () { res(f.result); }; f.readAsDataURL(blob); }); }
  function tag() { var r = S.M.rec; return ({ D: 'Daily', W: 'Weekly', M: 'Monthly' })[r.mode] + '_' + (r.mode === 'M' ? r.a.slice(0, 7) : r.mode === 'W' ? r.a + '_to_' + r.b.slice(5) : r.a); }
  function title() { var r = S.M.rec; return ({ D: 'รายงาน Daily', W: 'รายงาน Weekly', M: 'รายงาน Monthly' })[r.mode] + ' · ' + X.perLabel(r.mode, r.a, r.b); }

  /* ---------- SVG ---------- */
  function T(x, y, s, size, w, fill, anchor, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + (w || 400) + '" fill="' + (fill || C.ink) + '" text-anchor="' + (anchor || 'start') + '"' + (extra ? ' ' + extra : '') + '>' + esc(s) + '</text>'; }
  function fit(s, size, w) { s = String(s); var max = Math.floor(w / (size * 0.56)); return s.length > max ? s.slice(0, Math.max(1, max - 1)) + '…' : s; }
  function R(x, y, w, h, r, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function open(W, H, A) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><style>' + A.css + 'text{font-family:Prompt,sans-serif}</style>' + R(0, 0, W, H, 0, C.bg); }
  function head(A, W, h, t1, t2, chips, bare) {
    var cw = (chips || []).reduce(function (t, c) { return t + c[0].length * 11 + 52; }, 0), room = W - 146 - 40 - cw - 24;
    var s = '<image href="' + A.logo + '" x="40" y="' + (h / 2 - 30) + '" width="88" height="60" preserveAspectRatio="xMidYMid meet"/>' + T(146, h / 2 - 8, fit((bare ? '' : 'NIMEX Fleet Hub · ') + t1, 18, room), 18, 400, '#D9C38A') + T(146, h / 2 + 28, fit(t2, 34, room), 34, 600) + R(0, h - 4, W, 4, 0, C.gold);
    var x = W - 40; (chips || []).slice().reverse().forEach(function (c) { var w = c[0].length * 11 + 40; x -= w; s += R(x, h / 2 - 22, w, 44, 10, 'none', 'stroke="' + c[1] + '" stroke-width="1.5"') + T(x + w / 2, h / 2 + 7, c[0], 18, 600, c[1], 'middle'); x -= 12; });
    return s;
  }
  function stChips(M) { var c = X.counts(M.top); return [['ผ่าน/ดีขึ้น ' + c.g, C.good], ['เฝ้าระวัง ' + c.w, C.warn], ['ไม่ผ่าน/แย่ลง ' + c.b, C.bad]]; }
  var PRI = ['drv-drive', 'drv-bills', 'flt-pa', 'd2d-k1', 'pk-ontime', 'car-util', 'd2d-k2', 'ci-on', 'to-k6', 'car-pf', 'inb-ab'];
  function keyKpis(M, n) { var o = PRI.map(function (id) { return M.byId[id]; }).filter(Boolean); M.top.forEach(function (k) { if (o.length < n && o.indexOf(k) < 0) o.push(k); }); return o.slice(0, n); }

  function svgInfo(A, M) {
    var W = 1920, H = 1080, s = open(W, H, A) + head(A, W, 120, 'ภาพรวมผู้บริหาร', title(), stChips(M));
    var ks = keyKpis(M, 6), cw = (W - 96 - 18 * (ks.length - 1)) / Math.max(ks.length, 1);
    ks.forEach(function (k, i) {
      var x = 48 + i * (cw + 18), y = 148, sub = k.id === 'pk-ontime' ? (function () { var B = X.bkk(M); return B && B.ab && B.cc ? B.ab.seg + ' ' + B.ab.v.toFixed(1) + ' · ' + B.cc.seg + ' ' + B.cc.v.toFixed(1) : 'เทียบช่วงก่อน'; })() : 'เทียบช่วงก่อน';
      s += R(x, y, cw, 150, 14, C.pn) + T(x + 20, y + 34, fit(X.nameOf(k), 17, cw - 120), 17, 400, C.soft) + R(x + cw - 104, y + 16, 88, 28, 14, 'none', 'stroke="' + SC[k.st] + '" stroke-width="1.5"') + T(x + cw - 60, y + 36, X.STT[k.st], 14, 600, SC[k.st], 'middle') +
        T(x + 20, y + 94, X.fmt(k, k.v), cw > 260 ? 44 : 36, 700, C.gold) + T(x + 20, y + 130, (X.fmtD(k, k.d0) || '–') + '  ', 16, 600, k.b > 0 ? C.good : k.b < 0 ? C.bad : C.mut) + T(x + 20 + (X.fmtD(k, k.d0) || '–').length * 9 + 20, y + 130, fit(sub, 15, cw - 140), 15, 400, C.mut);
    });
    var top = 322, ph = (H - top - 60 - 24) / 2, pw = (W - 96 - 24) / 2, P = [[48, top], [48 + pw + 24, top], [48, top + ph + 24], [48 + pw + 24, top + ph + 24]];
    P.forEach(function (p) { s += R(p[0], p[1], pw, ph, 14, C.pn); });
    /* 1 ไฟสถานะตามด้าน */
    var dims = [], by = {}; M.top.forEach(function (k) { if (!by[k.dim]) { by[k.dim] = { g: 0, w: 0, b: 0, f: 0 }; dims.push(k.dim); } var o = by[k.dim]; if (k.st === 'ok' || k.st === 'up') o.g++; else if (k.st === 'warn') o.w++; else if (k.st === 'bad' || k.st === 'down') o.b++; else o.f++; });
    var mx = Math.max.apply(null, dims.map(function (d) { var o = by[d]; return o.g + o.w + o.b + o.f; }).concat([1]));
    s += T(P[0][0] + 24, P[0][1] + 42, 'ไฟสถานะตามด้าน', 21, 600) + T(P[0][0] + 210, P[0][1] + 42, 'จำนวนตัวชี้วัด', 15, 400, C.mut);
    var rh = Math.min(44, (ph - 80) / Math.max(dims.length, 1));
    dims.forEach(function (d, i) { var y = P[0][1] + 72 + i * rh, o = by[d], x = P[0][0] + 250, bw = pw - 290; s += T(P[0][0] + 24, y + rh / 2 + 6, fit(X.dimName(d), 17, 220), 17, 400, C.soft); [[o.g, C.good], [o.w, C.warn], [o.b, C.bad], [o.f, C.grey]].forEach(function (q) { if (!q[0]) return; var w = q[0] / mx * bw; s += R(x, y + 6, w - 3, rh - 14, 4, q[1]) + T(x + w / 2, y + rh / 2 + 5, q[0], 15, 700, C.bg, 'middle'); x += w; }); });
    /* 2 รายภาค 2 ตัวชี้วัด */
    var rc = X.regionCols(M).filter(function (k) { return k.unit === '%'; }).slice(0, 2);
    s += T(P[1][0] + 24, P[1][1] + 42, 'รายภาค', 21, 600);
    if (rc.length) {
      var regs = Object.keys(M.reg).filter(function (key) { return rc.some(function (k) { return k.rv[key]; }); });
      var vals = []; rc.forEach(function (k) { regs.forEach(function (r) { if (k.rv[r]) vals.push(k.rv[r][1]); }); });
      var lo = Math.max(0, Math.floor((Math.min.apply(null, vals) - 5) / 5) * 5), hi = Math.ceil(Math.max.apply(null, vals) / 5) * 5 + (rc.some(function (k) { return k.dir < 0; }) ? 5 : 0);
      var lx = P[1][0] + 100, cols = [C.good, C.gold];
      rc.forEach(function (k, j) { s += R(lx, P[1][1] + 30, 12, 12, 2, cols[j]) + T(lx + 18, P[1][1] + 41, X.mini(k), 15, 400, cols[j]); lx += X.mini(k).length * 9 + 50; });
      s += T(P[1][0] + pw - 24, P[1][1] + 41, 'แกนเริ่มที่ ' + lo + '%', 13, 400, C.mut, 'end');
      var rh2 = Math.min(46, (ph - 80) / Math.max(regs.length, 1)), bx = P[1][0] + 220, bw2 = pw - 320;
      regs.slice(0, 8).forEach(function (r, i) { var y = P[1][1] + 66 + i * rh2; s += T(P[1][0] + 24, y + rh2 / 2 + 5, fit(M.reg[r].name, 16, 190), 16, 400, C.soft); rc.forEach(function (k, j) { var v = k.rv[r] ? k.rv[r][1] : null; if (v == null) return; var w = Math.max(2, (v - lo) / (hi - lo) * bw2), yy = y + 6 + j * (rh2 / 2 - 4); s += R(bx, yy, w, rh2 / 2 - 8, 3, cols[j]) + T(bx + w + 8, yy + rh2 / 2 - 10, v.toFixed(1) + '%', 13, 400, C.ink); }); });
    } else s += T(P[1][0] + 24, P[1][1] + 90, 'ไม่มีผลรายภาคในช่วงนี้', 16, 400, C.mut);
    /* 3 แนวโน้ม 3 ตัวชี้วัด */
    var tk = keyKpis(M, 8).filter(function (k) { return k.unit === '%' && (k.t || []).filter(function (v) { return v != null; }).length > 1; }).slice(0, 3), tc = [C.gold, '#7FB3F0', '#F28C6B'];
    s += T(P[2][0] + 24, P[2][1] + 42, 'แนวโน้ม', 21, 600);
    if (tk.length) {
      var all = []; tk.forEach(function (k) { k.t.forEach(function (v) { if (v != null) all.push(v); }); });
      var lo3 = Math.floor(Math.min.apply(null, all) / 5) * 5, hi3 = Math.ceil(Math.max.apply(null, all) / 5) * 5; if (hi3 === lo3) hi3 += 5;
      var gx = P[2][0] + 80, gw = pw - 140, gy = P[2][1] + 70, gh = ph - 130, n = M.rec.tl.length;
      var Xp = function (i) { return gx + (n > 1 ? i * gw / (n - 1) : gw / 2); }, Yp = function (v) { return gy + (hi3 - v) / (hi3 - lo3) * gh; };
      var lx3 = P[2][0] + 130; tk.forEach(function (k, j) { s += T(lx3, P[2][1] + 42, '— ' + X.mini(k), 15, 400, tc[j]); lx3 += X.mini(k).length * 9 + 40; });
      s += T(P[2][0] + pw - 24, P[2][1] + 42, 'แกนเริ่มที่ ' + lo3 + '%', 13, 400, C.mut, 'end');
      for (var g = 0; g <= 4; g++) { var v = lo3 + (hi3 - lo3) * g / 4; s += '<line x1="' + gx + '" x2="' + (gx + gw) + '" y1="' + Yp(v) + '" y2="' + Yp(v) + '" stroke="' + C.ln + '"/>' + T(gx - 10, Yp(v) + 5, v.toFixed(0) + '%', 13, 400, C.mut, 'end'); }
      M.rec.tl.forEach(function (l, i) { if (n > 8 && i % 2 && i !== n - 1) return; s += T(Xp(i), gy + gh + 24, l, 13, 400, C.mut, 'middle'); });
      var ends = [];
      tk.forEach(function (k, j) { var pts = []; k.t.forEach(function (v, i) { if (v != null) pts.push(Xp(i).toFixed(1) + ',' + Yp(v).toFixed(1)); }); s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + tc[j] + '" stroke-width="3"/>'; var lv = k.t[k.t.length - 1]; if (lv != null) { s += '<circle cx="' + Xp(n - 1) + '" cy="' + Yp(lv) + '" r="6" fill="' + tc[j] + '"/>'; ends.push([Yp(lv), lv, j]); } });
      ends.sort(function (a, b) { return a[0] - b[0]; }); var lastY = -99; ends.forEach(function (e) { var y = Math.max(e[0] - 10, lastY + 22); lastY = y; s += T(Xp(n - 1) - 14, y, e[1].toFixed(1) + '%', 16, 600, C.ink, 'end'); });
    } else s += T(P[2][0] + 24, P[2][1] + 90, 'ยังมีข้อมูลไม่พอสำหรับแนวโน้ม', 16, 400, C.mut);
    /* 4 DC แย่สุด 5 ของตัวชี้วัดที่ไม่ผ่านมากสุด */
    var wk = X.watch(M).map(function (w) { return w.k; }).filter(function (k) { return (k.d || []).length >= 5; })[0] || M.top.filter(function (k) { return (k.d || []).length >= 5; })[0];
    if (wk) {
      var dd = X.sortGood((wk.d || []).filter(function (x) { return x[1] != null && (x[2] == null || x[2] >= 5); }), wk).reverse().slice(0, 5);
      s += T(P[3][0] + 24, P[3][1] + 42, 'DC แย่สุด 5 · ' + X.nameOf(wk), 21, 600);
      var cx = [P[3][0] + 28, P[3][0] + 70, P[3][0] + pw - 240, P[3][0] + pw - 28];
      s += T(cx[0], P[3][1] + 84, '#', 15, 400, C.mut) + T(cx[1], P[3][1] + 84, 'DC', 15, 400, C.mut) + T(cx[2], P[3][1] + 84, 'ผล', 15, 400, C.mut, 'end') + T(cx[3], P[3][1] + 84, 'เกณฑ์ / บริษัท', 15, 400, C.mut, 'end');
      var rh4 = (ph - 110) / 5;
      dd.forEach(function (x, i) { var y = P[3][1] + 100 + i * rh4, st = X.stU(wk, x[1], wk.v); s += '<line x1="' + cx[0] + '" x2="' + cx[3] + '" y1="' + y + '" y2="' + y + '" stroke="' + C.ln + '"/>' + T(cx[0], y + rh4 / 2 + 6, i + 1, 17, 400, C.ink) + T(cx[1], y + rh4 / 2 + 6, fit(x[0], 17, cx[2] - cx[1] - 120), 17, 400, C.ink) + T(cx[2], y + rh4 / 2 + 6, X.fmt(wk, x[1]), 17, 700, SC[st], 'end') + T(cx[3], y + rh4 / 2 + 6, wk.target != null ? X.fmtT(wk) : X.fmt(wk, wk.v), 16, 400, C.mut, 'end'); });
    }
    s += T(48, H - 24, 'ผลต่าง: น้ำเงิน = ดีขึ้น · แดง = แย่ลง · ' + X.cmpLabel(M.rec) + ' · แสดงเฉพาะตัวชี้วัดที่มีผล', 15, 400, C.mut) + T(W - 48, H - 24, 'Fleet Planning', 18, 700, C.gold, 'end', 'font-style="italic"');
    return s + '</svg>';
  }

  /* ---------- PNG ยาว (หัวข้อที่เลือก) ---------- */
  function svgLong(A, M, pick) {
    var W = 1080, y = 150, parts = [], ln = function (h, f) { parts.push([y, f]); y += h; };
    var c = X.counts(M.top), mv = X.movers(M);
    if (pick.sum) ln(190, function (y0) { var s = R(40, y0, W - 80, 170, 16, C.pn) + T(64, y0 + 42, 'สรุปผล ' + M.top.length + ' ตัวชี้วัด', 20, 600); [['ผ่าน/ดีขึ้น', c.g, C.good], ['เฝ้าระวัง', c.w, C.warn], ['ไม่ผ่าน/แย่ลง', c.b, C.bad]].forEach(function (q, i) { var x = 64 + i * 230; s += R(x, y0 + 64, 210, 84, 12, 'none', 'stroke="' + q[2] + '" stroke-width="1.5"') + T(x + 20, y0 + 116, q[1], 40, 700, q[2]) + T(x + 80, y0 + 112, q[0], 17, 400, C.soft); }); s += T(W - 64, y0 + 100, 'ดีขึ้น ' + mv.up + ' · แย่ลง ' + mv.down, 20, 600, C.ink, 'end'); return s; });
    if (pick.watch) { var w = X.watch(M); if (w.length) ln(56 + w.length * 84, function (y0) { var s = T(48, y0 + 30, 'เรื่องที่ต้องดู', 22, 600); w.forEach(function (x, i) { var yy = y0 + 50 + i * 84; s += R(40, yy, W - 80, 74, 12, C.pn) + '<circle cx="66" cy="' + (yy + 37) + '" r="7" fill="' + C.bad + '"/>' + T(88, yy + 28, x.tag, 14, 600, '#FF8F82') + T(88, yy + 56, fit(x.title + ' · ' + x.text, 17, W - 160), 17, 400, C.ink); }); return s; }); }
    if (pick.bkk) { var B = X.bkk(M); if (B) ln(170, function (y0) { var s = R(40, y0, W - 80, 150, 16, C.pn2, 'stroke="#5C4E2A"') + T(W / 2, y0 + 36, 'เวลาเข้ารับ BKK OnTime' + (B.p.target != null ? ' · เกณฑ์ ' + X.fmtT(B.p) : ''), 20, 600, C.ink, 'middle'); var g = B.ab && B.cc ? [[B.ab, X.segName(B.ab)], [B.p, 'ภาพรวม'], [B.cc, X.segName(B.cc)]] : [[B.p, 'ภาพรวม']]; g.forEach(function (q, i) { var x = W / (g.length + 1) * (i + 1); s += T(x, y0 + 70, q[1], 15, 400, C.mut, 'middle') + T(x, y0 + 112, X.fmt(q[0], q[0].v), 36, 700, SC[q[0].st], 'middle') + T(x, y0 + 138, X.fmtD(q[0], q[0].d0) || '–', 15, 600, q[0].b > 0 ? C.good : q[0].b < 0 ? C.bad : C.mut, 'middle'); }); return s; }); }
    if (pick.kpi) { var dims = [], by = {}; M.top.forEach(function (k) { if (k.sys === 'pickup') return; if (!by[k.dim]) { by[k.dim] = []; dims.push(k.dim); } by[k.dim].push(k); }); dims.forEach(function (d) { ln(60 + by[d].length * 52 + 16, function (y0) { var s = R(40, y0, W - 80, 44 + by[d].length * 52 + 16, 16, C.pn) + T(64, y0 + 34, X.dimName(d), 20, 600); by[d].forEach(function (k, i) { var yy = y0 + 52 + i * 52; s += '<line x1="64" x2="' + (W - 64) + '" y1="' + yy + '" y2="' + yy + '" stroke="' + C.ln + '"/>' + T(64, yy + 33, fit(X.nameOf(k), 17, 430), 17, 400, C.ink) + T(560, yy + 33, k.target != null ? 'เกณฑ์ ' + X.fmtT(k) : '', 14, 400, C.mut) + T(830, yy + 34, X.fmt(k, k.v), 20, 700, C.ink, 'end') + T(940, yy + 33, X.fmtD(k, k.d0), 15, 600, k.b > 0 ? C.good : k.b < 0 ? C.bad : C.mut, 'end') + T(W - 64, yy + 33, X.STT[k.st], 15, 600, SC[k.st], 'end'); }); return s; }); }); }
    if (pick.reg) { var cols = X.regionCols(M); if (cols.length) { var regs = Object.keys(M.reg).filter(function (key) { return cols.some(function (k) { return k.rv[key]; }); }); ln(80 + regs.length * 44 + 20, function (y0) { var s = R(40, y0, W - 80, 64 + regs.length * 44 + 20, 16, C.pn) + T(64, y0 + 36, 'ผลรายภาค', 20, 600), cw = (W - 128 - 260) / cols.length; cols.forEach(function (k, j) { s += T(64 + 260 + cw * j + cw / 2, y0 + 66, fit(X.mini(k), 13, cw - 6), 13, 400, C.mut, 'middle'); }); regs.forEach(function (r, i) { var yy = y0 + 78 + i * 44; s += T(64, yy + 28, fit(M.reg[r].name, 16, 250), 16, 400, C.ink); cols.forEach(function (k, j) { var v = k.rv[r], st = v ? X.stU(k, v[1], k.v) : 'n', x = 64 + 260 + cw * j; s += R(x + 3, yy + 6, cw - 6, 34, 8, FILL[st]) + T(x + cw / 2, yy + 29, v ? X.fmt(k, v[1]) : '–', 14, 600, TXT[st], 'middle'); }); }); return s; }); } }
    (pick.bw || []).forEach(function (id) { var k = M.byId[id]; if (!k) return; var dcs = X.sortGood((k.d || []).filter(function (x) { return x[1] != null; }), k), rs = X.sortGood((k.r || []).filter(function (x) { return x[1] != null; }), k); var nd = dcs.length >= 10 ? 5 : Math.floor(dcs.length / 2), nr = rs.length >= 6 ? 3 : Math.floor(rs.length / 2); if (!nd && !nr) return; var rows = Math.max(nd, nr); ln(110 + rows * 34 * 2, function (y0) { var s = R(40, y0, W - 80, 90 + rows * 68, 16, C.pn) + T(64, y0 + 36, 'ดีสุด / แย่สุด · ' + X.nameOf(k), 20, 600); var col = function (x, head, list, good) { var t = T(x, y0 + 66, head, 14, 600, good ? C.good : C.bad); list.forEach(function (q, i) { t += T(x, y0 + 94 + i * 30, fit(q[0], 15, 300), 15, 400, C.ink) + T(x + 400, y0 + 94 + i * 30, X.fmt(k, q[1]), 15, 600, good ? C.good : C.bad, 'end'); }); return t; }; if (nd) { s += col(64, 'DC ดีสุด ' + nd, dcs.slice(0, nd), 1) + col(64, '', [], 1) + col(540, 'DC แย่สุด ' + nd, dcs.slice(-nd).reverse(), 0); } if (nr) { var yo = y0 + 94 + nd * 30 + 10; s += '<g transform="translate(0,' + (yo - y0 - 30) + ')">' + col(64, 'ภาคดีสุด ' + nr, rs.slice(0, nr), 1) + col(540, 'ภาคแย่สุด ' + nr, rs.slice(-nr).reverse(), 0) + '</g>'; } return s; }); });
    var H = y + 70, s = open(W, H, A) + head(A, W, 120, 'ภาพรวมผู้บริหาร', fit(title(), 30, W - 200), []);
    parts.forEach(function (p) { s += p[1](p[0]); });
    return s + T(48, H - 28, X.cmpLabel(M.rec) + ' · แสดงเฉพาะตัวชี้วัดที่มีผล', 14, 400, C.mut) + T(W - 48, H - 28, 'Fleet Planning', 16, 700, C.gold, 'end', 'font-style="italic"') + '</svg>';
  }

  /* ---------- ราย DC ทุกตัวชี้วัด (ตารางสี) ---------- */
  function matrix(M) {
    var cols = M.ks.filter(function (k) { return (!k.parent || true) && Object.keys(k.dv).length; });
    var rows = M.dcOrder.map(function (key) { var o = M.dc[key]; return { key: key, rank: o.rank, name: o.name, reg: o.reg && M.reg[o.reg] ? M.reg[o.reg].name.replace(/^ภาค/, '') : '', ok: o.ok, n: o.n, c: cols.map(function (k) { var r = k.dv[key]; return r ? { v: r[1], st: X.stU(k, r[1], k.v) } : null; }) }; });
    return { cols: cols, rows: rows };
  }
  function cellTxt(k, v) { if (v == null) return '–'; if (k.unit === '%') return v.toFixed(1); if (k.unit === 'baht') { var t = Math.round(v / 1000); return (t === 0 ? '0' : t.toLocaleString('en-US').replace('-', '−')) + 'k'; } return v.toFixed(1); }
  function svgMatrix(A, M, kind) {
    var mt = matrix(M), n = mt.rows.length, c = X.counts(M.top), allok = mt.rows.filter(function (r) { return r.ok === r.n; }).length;
    var bad3 = mt.rows.filter(function (r) { return r.c.filter(function (x) { return x && x.st === 'bad'; }).length >= 3; }).length;
    var W = kind === 'a4' ? 1240 : 1920, H = kind === 'a4' ? 1754 : 1080, s = open(W, H, A);
    s += head(A, W, kind === 'a4' ? 130 : 104, title().replace(/^รายงาน /, ''), 'ผลราย DC ทุกตัวชี้วัด', [['DC ' + n + ' แห่ง', C.mut], ['ผ่านทุกตัว ' + allok, C.good], ['ไม่ผ่าน ≥ 3 ตัว ' + bad3, C.bad]], true);
    var groups = kind === 'a4' ? [mt.rows] : [mt.rows.slice(0, Math.ceil(n / 2)), mt.rows.slice(Math.ceil(n / 2))];
    var top = kind === 'a4' ? 160 : 132, foot = 44, gap = 32, gw = (W - 96 - gap * (groups.length - 1)) / groups.length;
    var avail = H - top - foot - 46, per = Math.max(groups[0].length, 1), rh = Math.min(kind === 'a4' ? 22 : 26, avail / per), fs = Math.max(8, Math.min(13, rh * 0.58));
    groups.forEach(function (g, gi) {
      var x0 = 48 + gi * (gw + gap), nameW = kind === 'a4' ? 150 : 120, rankW = 34, passW = 48, cw = (gw - nameW - rankW - passW) / mt.cols.length;
      if (groups.length > 1) s += T(x0, top - 6, gi ? 'อันดับ ' + (groups[0].length + 1) + ' – ' + n + ' · ควรดู' : 'อันดับ 1 – ' + g.length + ' · ดีที่สุด', 15, 600, gi ? '#FF9A8E' : '#8EC0FF');
      s += R(x0, top, gw, 40, 6, C.pn) + T(x0 + rankW / 2, top + 25, '#', 12, 600, C.soft, 'middle') + T(x0 + rankW + 6, top + 25, 'DC', 12, 600, C.soft);
      mt.cols.forEach(function (k, j) { var lbl = X.mini(k), xx = x0 + rankW + nameW + cw * j + cw / 2; if (lbl.length * 6.5 > cw - 4 && lbl.indexOf(' ') > 0) { var sp = lbl.lastIndexOf(' '); s += T(xx, top + 17, fit(lbl.slice(0, sp), 11, cw - 4), 11, 600, C.soft, 'middle') + T(xx, top + 32, fit(lbl.slice(sp + 1), 11, cw - 4), 11, 600, C.soft, 'middle'); } else s += T(xx, top + 25, fit(lbl, 11, cw - 4), 11, 600, C.soft, 'middle'); });
      s += T(x0 + gw - passW / 2, top + 25, 'ผ่าน', 12, 600, C.soft, 'middle');
      g.forEach(function (r, i) {
        var y = top + 44 + i * rh;
        if (r.rank <= 3) s += R(x0, y, rankW - 2, rh - 2, 3, C.gold);
        s += T(x0 + rankW / 2, y + rh * 0.68, r.rank, fs, r.rank <= 3 ? 700 : 400, r.rank <= 3 ? C.bg : C.mut, 'middle') + T(x0 + rankW + 6, y + rh * 0.68, fit(r.name + (kind === 'a4' && r.reg ? ' · ' + r.reg : ''), fs, nameW - 8), fs, 500, C.ink);
        r.c.forEach(function (cl, j) { var st = cl ? cl.st : 'n', xx = x0 + rankW + nameW + cw * j; s += R(xx + 1, y + 1, cw - 2, rh - 2, 3, FILL[st]) + T(xx + cw / 2, y + rh * 0.68, cl ? cellTxt(mt.cols[j], cl.v) : '–', fs, st === 'bad' ? 700 : 400, TXT[st], 'middle'); });
        s += R(x0 + gw - passW + 1, y + 1, passW - 2, rh - 2, 3, C.pn2) + T(x0 + gw - passW / 2, y + rh * 0.68, r.ok + '/' + r.n, fs, 700, C.gold, 'middle');
      });
    });
    s += T(48, H - 18, 'เรียงจากดีไปแย่ (สัดส่วนที่ผ่าน → ระยะห่างจากเกณฑ์เฉลี่ย) · ', 14, 400, C.mut) + T(470, H - 18, '■ ผ่าน', 14, 600, '#8EC0FF') + T(540, H - 18, '■ ห่างเกณฑ์ ≤ 2 pt', 14, 600, '#F8D58A') + T(690, H - 18, '■ ไม่ผ่าน', 14, 600, '#FF9A8E') + T(770, H - 18, '· ↓ ต่ำดี · – ไม่มีผล · ไม่มีเกณฑ์ = เทียบค่ารวมบริษัท · DC ที่มีผลไม่ถึงครึ่งเรียงท้าย', 14, 400, C.mut);
    return s + '</svg>';
  }

  /* ---------- Excel ---------- */
  function excel(M, pick, withDc) {
    return (window.XLSX ? Promise.resolve() : loadLib(CDN.xlsx)).then(function () {
      var XL = window.XLSX, wb = XL.utils.book_new(), add = function (name, rows, w) { var ws = XL.utils.aoa_to_sheet(rows); ws['!cols'] = (w || []).map(function (x) { return { wch: x }; }); XL.utils.book_append_sheet(wb, ws, name.slice(0, 31)); };
      var r2 = function (v) { return v == null ? '' : Math.round(v * 100) / 100; };
      if (pick.sum || pick.kpi) add('สรุปตัวชี้วัด', [[title()], [X.cmpLabel(M.rec)], [], ['ด้าน', 'ตัวชี้วัด', 'ผล', 'ช่วงก่อน', 'ผลต่าง', 'เกณฑ์', 'สถานะ', 'หน่วย', 'ทิศทาง']].concat(M.ks.map(function (k) { return [X.dimName(k.dim), X.nameOf(k), r2(k.v), r2(k.pv), r2(k.d0), k.target == null ? '' : k.target, X.STT[k.st], k.unit, k.dir < 0 ? 'ต่ำ = ดี' : 'สูง = ดี']; })), [22, 36, 12, 12, 12, 10, 12, 8, 10]);
      if (pick.watch) add('เรื่องที่ต้องดู', [['ประเด็น', 'ตัวชี้วัด', 'รายละเอียด']].concat(X.watch(M).map(function (w) { return [w.tag, w.title, w.text]; })), [18, 34, 80]);
      if (pick.bkk) { var B = X.bkk(M); if (B) add('BKK OnTime', [['ส่วน', 'ผล %', 'ช่วงก่อน %', 'ผลต่าง pt', 'เที่ยวทัน', 'เที่ยวทั้งหมด', 'สถานะ']].concat([B.p, B.ab, B.cc].filter(Boolean).map(function (k) { return [k.parent ? X.segName(k) : 'ภาพรวม', r2(k.v), r2(k.pv), r2(k.d0), k.n ? k.n[0] : '', k.n ? k.n[1] : '', X.STT[k.st]]; })), [20, 10, 10, 10, 10, 12, 10]); }
      if (pick.reg) { var rows = [['ตัวชี้วัด', 'ภาค', 'ผล', 'จำนวน', 'สถานะ']]; M.ks.forEach(function (k) { X.sortGood((k.r || []).filter(function (x) { return x[1] != null; }), k).forEach(function (x) { rows.push([X.nameOf(k), M.reg[X.rkey(x[0])] ? M.reg[X.rkey(x[0])].name : x[0], r2(x[1]), x[2] == null ? '' : x[2], X.STT[X.stU(k, x[1], k.v)]]); }); }); add('ผลรายภาค', rows, [36, 26, 12, 10, 12]); }
      (pick.bw || []).forEach(function (id) { var k = M.byId[id]; if (!k) return; var dcs = X.sortGood((k.d || []).filter(function (x) { return x[1] != null; }), k), nd = dcs.length >= 10 ? 5 : Math.floor(dcs.length / 2); add('ดีแย่ ' + X.mini(k), [['อันดับ', 'DC', 'ผล', 'จำนวน', 'ป้าย']].concat(dcs.map(function (x, i) { return [i + 1, x[0], r2(x[1]), x[2] == null ? '' : x[2], i < nd ? 'ดีสุด' : i >= dcs.length - nd ? 'แย่สุด' : '']; })), [8, 30, 12, 10, 10]); });
      if (withDc) { var mt = matrix(M); add('ราย DC ทุกตัวชี้วัด', [['อันดับ', 'DC', 'ภาค'].concat(mt.cols.map(function (k) { return X.nameOf(k); })).concat(['ผ่าน', 'ที่มีผล'])].concat(mt.rows.map(function (r) { return [r.rank, r.name, r.reg].concat(r.c.map(function (c) { return c ? r2(c.v) : ''; })).concat([r.ok, r.n]); })), [8, 30, 16].concat(mt.cols.map(function () { return 14; })).concat([8, 8])); }
      XL.writeFile(wb, 'NIMEX_ภาพรวม_' + (withDc && !pick.sum ? 'ราย_DC_' : '') + tag() + '.xlsx');
    });
  }
  /* ---------- PowerPoint (ภาพ 16:9 ต่อหัวข้อ) ---------- */
  function pptx(A, M, pick, admin) {
    return (window.PptxGenJS ? Promise.resolve() : loadLib(CDN.pptx)).then(function () {
      var P = new window.PptxGenJS(); P.layout = 'LAYOUT_WIDE';
      var list = [svgInfo(A, M)]; if (admin && pick.dc) list.push(svgMatrix(A, M, '169'));
      return list.reduce(function (ch, svg) { return ch.then(function () { return svgToPng(svg, 1.5).then(b64).then(function (d) { P.addSlide().addImage({ data: d, x: 0, y: 0, w: 13.333, h: 7.5 }); }); }); }, Promise.resolve()).then(function () {
        var sl = P.addSlide(); sl.background = { color: '0E2A47' };
        sl.addText(title(), { x: 0.4, y: 0.2, w: 12.5, h: 0.5, fontFace: 'Prompt', fontSize: 20, bold: true, color: 'FFFFFF' });
        var rows = [[{ text: 'ตัวชี้วัด' }, { text: 'ผล' }, { text: 'ผลต่าง' }, { text: 'เกณฑ์' }, { text: 'สถานะ' }].map(function (c) { c.options = { bold: true, color: 'D5DFEA', fill: { color: '14355A' } }; return c; })];
        M.top.slice(0, 22).forEach(function (k) { rows.push([{ text: X.nameOf(k) }, { text: X.fmt(k, k.v), options: { bold: true } }, { text: X.fmtD(k, k.d0) || '–', options: { color: k.b > 0 ? '4C9BFF' : k.b < 0 ? 'F2705E' : 'AFC0D4' } }, { text: X.fmtT(k) || '–' }, { text: X.STT[k.st], options: { color: SC[k.st].slice(1) } }]); });
        var rh = Math.min(0.3, 6.4 / rows.length);
        sl.addTable(rows, { x: 0.4, y: 0.85, w: 12.5, colW: [5.3, 2.2, 1.9, 1.6, 1.5], rowH: rh, fontFace: 'Prompt', fontSize: Math.max(8, Math.min(12, (rh - 0.04) * 72 / 1.35)), color: 'FFFFFF', fill: { color: '102D4C' }, border: { type: 'solid', color: '0E2A47', pt: 1 } });
        return P.writeFile({ fileName: 'NIMEX_ภาพรวม_' + tag() + '.pptx', compression: true });
      });
    });
  }
  /* ---------- ข้อความ LINE ---------- */
  function lineText(M) {
    var c = X.counts(M.top), mv = X.movers(M), L = ['📊 NIMEX ภาพรวมผู้บริหาร', '🗓 ' + title(), X.cmpLabel(M.rec), '', '🔵 ผ่าน/ดีขึ้น ' + c.g + ' · 🟡 เฝ้าระวัง ' + c.w + ' · 🔴 ไม่ผ่าน/แย่ลง ' + c.b, ''];
    var w = X.watch(M); if (w.length) { L.push('⚠️ เรื่องที่ต้องดู'); w.forEach(function (x) { L.push('• ' + x.title + ' (' + x.tag + ')'); }); L.push(''); }
    var B = X.bkk(M); if (B) { L.push('🚚 BKK OnTime ' + X.fmt(B.p, B.p.v) + (B.ab && B.cc ? ' · ' + X.segName(B.ab) + ' ' + X.fmt(B.ab, B.ab.v) + ' · ' + X.segName(B.cc) + ' ' + X.fmt(B.cc, B.cc.v) : '')); L.push(''); }
    var dims = [], by = {}; M.top.forEach(function (k) { if (k.sys === 'pickup') return; if (!by[k.dim]) { by[k.dim] = []; dims.push(k.dim); } by[k.dim].push(k); });
    dims.forEach(function (d) { L.push('▸ ' + X.dimName(d)); by[d].forEach(function (k) { var ic = k.st === 'ok' || k.st === 'up' ? '🔵' : k.st === 'warn' ? '🟡' : k.st === 'bad' || k.st === 'down' ? '🔴' : '⚪'; L.push(ic + ' ' + X.nameOf(k) + ' ' + X.fmt(k, k.v) + (k.d0 != null ? ' (' + X.fmtD(k, k.d0) + ')' : '')); }); });
    L.push('', 'ดูรายละเอียด: ' + location.href.split('#')[0]);
    return L.join('\n');
  }

  /* ---------- หน้าต่าง ---------- */
  var ADMIN = null;
  function isAdmin() {
    if (ADMIN !== null) return Promise.resolve(ADMIN);
    var key = null; try { key = localStorage.getItem('nimex-hub-key') || sessionStorage.getItem('nimex-admin-key'); } catch (e) {}
    if (!key || !window.HUB_API) return Promise.resolve(ADMIN = false);
    return fetch(window.HUB_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ a: 'auth', key: key }) }).then(function (r) { return r.json(); }).then(function (d) { return (ADMIN = !!(d && d.ok)); }).catch(function () { return (ADMIN = false); });
  }
  var BW_DEF = ['drv-drive', 'drv-bills', 'flt-pa', 'd2d-k1', 'car-util', 'd2d-k2', 'ci-on'];
  function dlg(admin) {
    var M = S.M, d = $('exDlg');
    var bw = M.top.filter(function (k) { return (k.d || []).length >= 2; });
    var ck = function (id, label, on) { return '<label class="ck"><input type="checkbox" data-o="' + id + '"' + (on ? ' checked' : '') + '>' + esc(label) + '</label>'; };
    d.innerHTML = '<div class="dlg"><div class="dlg-h"><div><h3 id="exDlgT">แชร์ / ส่งออก</h3><div class="small" style="color:var(--gold)">' + esc(title()) + '</div></div><button type="button" class="x" data-x aria-label="ปิด">✕</button></div><div class="dlg-b">' +
      '<div class="g2" style="gap:0 24px"><div><div class="small mut">หัวข้อ</div>' + ck('sum', 'สรุปผล ดีขึ้น / แย่ลง', 1) + ck('watch', 'เรื่องที่ต้องดู', 1) + (X.bkk(M) ? ck('bkk', 'BKK OnTime รวม · AB · CC', 1) : '') + ck('kpi', 'ตัวชี้วัดทุกด้าน', 1) + ck('reg', 'ผลรายภาค', 1) + '</div>' +
      '<div><div class="small mut">ดีสุด / แย่สุด (DC 5+5 · ภาค 3+3)</div>' + bw.map(function (k) { return '<label class="ck"><input type="checkbox" data-bw="' + esc(k.id) + '">' + esc(X.nameOf(k)) + '</label>'; }).join('') + '</div></div>' +
      '<div class="g2" style="gap:10px"><button type="button" class="bt" data-do="xlsx">Excel · 1 ชีตต่อหัวข้อ</button><button type="button" class="bt" data-do="pptx">PowerPoint</button><button type="button" class="bt" data-do="long">PNG ยาว</button><button type="button" class="bt" data-do="line">คัดลอกข้อความ LINE</button><button type="button" class="bt pri span2" data-do="info">อินโฟกราฟิก 16:9 · 3840×2160</button></div>' +
      (admin ? '<div class="adm"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px"><b>ราย DC ทุกตัวชี้วัด</b><span class="small" style="color:var(--gold)">เฉพาะผู้ดูแล · ทุก DC หน้าเดียว · ดี → แย่</span></div><div class="g3" style="gap:10px"><button type="button" class="bt" data-do="dca4">PNG · A4 แนวตั้ง</button><button type="button" class="bt" data-do="dc169">PNG · 16:9</button><button type="button" class="bt" data-do="dcx">Excel ราย DC</button></div>' + (M.unmatched.length ? '<div class="small mut" style="margin-top:8px">ชื่อ DC ที่จับคู่รหัสไม่ได้ ' + M.unmatched.length + ' ชื่อ (แสดงแยกแถว): ' + esc(M.unmatched.slice(0, 8).join(', ')) + (M.unmatched.length > 8 ? ' …' : '') + '</div>' : '') + '</div>' : '') +
      '<div class="small mut">ใช้ช่วงรายงานที่เลือกอยู่บนหน้า · ไม่แสดงตัวชี้วัดที่ยังไม่มีผล · ผ่าน/ดีขึ้น = น้ำเงิน แย่ลง = แดง</div></div></div>';
    d.hidden = false;
    d.querySelector('[data-x]').onclick = close; d.onclick = function (e) { if (e.target === d) close(); };
    [].forEach.call(d.querySelectorAll('[data-do]'), function (b) { b.onclick = function () { run(b, b.dataset.do, admin); }; });
    d.querySelector('[data-x]').focus();
  }
  function opts() { var d = $('exDlg'), o = { bw: [] }; [].forEach.call(d.querySelectorAll('[data-o]'), function (c) { o[c.dataset.o] = c.checked; }); [].forEach.call(d.querySelectorAll('[data-bw]'), function (c) { if (c.checked) o.bw.push(c.dataset.bw); }); return o; }
  function close() { $('exDlg').hidden = true; }
  function run(btn, what, admin) {
    var M = S.M, o = opts(), lbl = btn.textContent; btn.disabled = true; btn.textContent = 'กำลังสร้าง…';
    var done = function (msg) { btn.disabled = false; btn.textContent = lbl; if (msg) X.toast(msg); };
    var p;
    if (what === 'line') { var t = lineText(M); p = (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { done('คัดลอกข้อความแล้ว วางใน LINE ได้เลย'); }, function () { done(); window.prompt('คัดลอกข้อความนี้', t); }); return; }
    if (what === 'xlsx') p = excel(M, o, false);
    else if (what === 'dcx') p = excel(M, {}, true);
    else p = assets().then(function (A) {
      if (what === 'pptx') return pptx(A, M, o, admin);
      var svg = what === 'info' ? svgInfo(A, M) : what === 'long' ? svgLong(A, M, o) : svgMatrix(A, M, what === 'dca4' ? 'a4' : '169');
      return svgToPng(svg, 2).then(function (b) { saveBlob(b, 'NIMEX_' + ({ info: 'Infographic', long: 'ภาพรวม', dca4: 'ราย_DC_A4', dc169: 'ราย_DC_16x9' })[what] + '_' + tag() + '.png'); });
    });
    p.then(function () { done('สร้างไฟล์แล้ว'); }).catch(function (e) { console.warn(e); done(); X.toast('สร้างไฟล์ไม่สำเร็จ', true); });
  }
  function openDlg() { if (!S.M) { X.toast('ยังไม่มีผลให้ส่งออก', true); return; } isAdmin().then(dlg); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('exDlg').hidden) close(); });
  window.HUB_EXEC_EXPORT = { open: openDlg, _t: { svgInfo: svgInfo, svgLong: svgLong, svgMatrix: svgMatrix, lineText: lineText, assets: assets, matrix: matrix } };
})();
