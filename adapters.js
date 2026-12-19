/* NIMEX Fleet Hub — ตัวเชื่อมตัวเลข KPI จากหน้าเว็บของแต่ละระบบ
   Hub เปิดหน้าระบบย่อยไว้เบื้องหลัง (iframe โดเมนเดียวกัน) แล้วเรียกฟังก์ชันคำนวณเดิมของหน้านั้น
   ไม่มีสูตรใหม่: ทุกตัวเลขมาจากฟังก์ชันของระบบนั้นเอง ถ้าหน้าระบบเปลี่ยนชื่อฟังก์ชัน ตัวเชื่อมของระบบนั้นต้องแก้ตาม
   ช่วงวันที่ a, b เป็น 'YYYY-MM-DD' (รวมทั้งสองวัน)
   ผลของแต่ละตัวชี้วัด: { v, n:[ตัวตั้ง,ตัวหาร]?, region:[[ชื่อ,ค่า,จำนวน?]], dc:[[ชื่อ,ค่า,จำนวน?]], dcr:{ชื่อ DC: ภาค}? }
   v36 · dcr = ภาคของแต่ละ DC (ใช้ในภาพรวมผู้บริหาร exec.html เจาะภาค → DC) ระบบที่หาไม่ได้ไม่ต้องส่ง */
(function () {
  'use strict';
  var DAY = 864e5;
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addD(s, n) { var d = pd(s); d.setDate(d.getDate() + n); return iso(d); }
  function diffD(a, b) { return Math.round((pd(b) - pd(a)) / DAY); }
  function fin(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function ev(w, code) { return w.eval(code); }
  function call(w, args, code) { w.__hubArgs = args; try { return w.eval('(function(A){' + code + '})(window.__hubArgs)'); } finally { w.__hubArgs = null; } }
  function has(w, names) { try { return names.every(function (n) { return w.eval('typeof ' + n) !== 'undefined'; }); } catch (e) { return false; } }


  /* นับเที่ยวรถ CC แบบเดียวกับ ccStats ใน share.js ของหน้า Pickup (ฟังก์ชันนั้นไม่ได้เปิดให้เรียกจากภายนอก)
     เที่ยวที่ลูกค้าทุกรายมีบิลและกล่องเป็น 0 ไม่นับ · ถ้าหน้า Pickup เปลี่ยนกติกา ต้องแก้ตรงนี้ด้วย */
  function ccStats(P, T) {
    /* [ปรับ 19/12/2569 · Hub v40] หน้า Pickup v40 เปิด P.ccStats ให้เรียกตัวเดียวกับหน้า CC แล้ว (รวมคาดการณ์รถที่ยังไม่ถึงคลัง
       ประมาณการบิล/กล่องจากประวัติ และรถเสริม CC ที่ยังไม่สแกน) · ด้านล่างเป็นสำรองกรณีหน้า Pickup ยังเป็นรุ่นเก่า */
    if (typeof P.ccStats === 'function') return P.ccStats(T);
    var L = P.__hubLi, src = P.state.allLineItems || P.state.lineItems; if (!L || L.src !== src) { L = P.__hubLi = { src: src, m: new Map() }; src.forEach(function (l) { L.m.set(l.idx, l); }); }
    var z = { n: 0, on: 0, de: 0, pe: 0 }, R = { all: { t: z }, trips: [] };
    T.forEach(function (t) {
      var st = t.status === 'ontime' ? 'on' : t.status === 'delay' ? 'de' : 'pe', cs = new Map();
      t.lineItemIdx.forEach(function (ix) { var l = L.m.get(ix); if (!l) return; var k = l.customerCode || l.customer, o = cs.get(k) || { name: String(l.customer || '').trim() || 'D2D', b: 0, i: 0, st: st }; o.b += l.dryBills + l.coldBills; o.i += l.dryItems + l.coldItems; cs.set(k, o); });
      var cus = Array.from(cs.values()).filter(function (o) { return o.b || o.i; }); if (!cus.length) return;
      z.n++; z[st]++; R.trips.push({ t: t, st: st, cut: t.cutoffMin, cus: cus });
    });
    return R;
  }
  var A = {};

  /* ---------- Car Performance: index วัน นับจากวันที่ 1 ของเดือนแรก (mInfo[0].m เป็น พ.ศ.) ---------- */
  A.car = {
    repo: 'NIMEX-Car-Performance-Dashboard',
    ready: function (w) { return has(w, ['total', 'mInfo', 'filt', 'M_', 'pfOf', 'dim', 'S']) && ev(w, 'mInfo.length') > 0; },
    base: function (w) { var m = ev(w, 'mInfo[0].m').split('-'); return (+m[0] - 543) + '-' + m[1] + '-01'; },
    latest: function (w) { return addD(this.base(w), ev(w, 'S.day')); },
    idx: function (w, a, b) { var B = this.base(w); return [Math.max(0, diffD(B, a)), diffD(B, b)]; },
    metrics: {
      pf: { name: 'กำไร-ขาดทุนรถบริษัท', unit: 'baht', dir: 1 },
      util: { name: 'อัตราการใช้งานรถบริษัท', unit: '%', dir: 1 },
      pcars: { name: 'อัตราส่วนรถบริษัท (ทำกำไร)', unit: '%', dir: 1 },
      ratio: { name: 'ค่าใช้จ่ายต่อรายได้', unit: '%', dir: -1 },
      fr: { name: 'น้ำมันต่อรายได้', unit: '%', dir: -1 },
      klAB: { name: 'อัตราสิ้นเปลืองน้ำมัน รถ AB (040)', unit: 'num', dir: 1, note: 'กม./ลิตร = ระยะทาง ÷ (ค่าน้ำมัน ÷ ราคาวันจันทร์ของสัปดาห์)' },
      klCC: { name: 'อัตราสิ้นเปลืองน้ำมัน รถ CC (042)', unit: 'num', dir: 1, note: 'กม./ลิตร' },
      repAll: { name: 'บาทซ่อมแซมต่อรายได้ (รถทั้งหมด)', unit: '%', dir: -1, note: 'ค่าซ่อม ÷ รายได้ × 100 · กลุ่มรถทั้งหมด (ไม่ใช่เฉพาะรถใช้งาน)' },
      pfAll: { name: 'กำไร-ขาดทุนรถบริษัท (รถทั้งหมด)', unit: 'baht', dir: 1 },
      utilAll: { name: 'อัตราการใช้งานรถบริษัท (รถทั้งหมด)', unit: '%', dir: 1 },
      pcarsAll: { name: 'อัตราส่วนรถบริษัท ทำกำไร (รถทั้งหมด)', unit: '%', dir: 1 },
      klABAll: { name: 'อัตราสิ้นเปลืองน้ำมัน รถ AB (040) (รถทั้งหมด)', unit: 'num', dir: 1 },
      klCCAll: { name: 'อัตราสิ้นเปลืองน้ำมัน รถ CC (042) (รถทั้งหมด)', unit: 'num', dir: 1 }
    },
    calc: function (w, key, a, b) {
      var r = this.idx(w, a, b); if (r[1] < 0 || r[1] < r[0]) return null;
      return call(w, { r: r, k: key }, [
        /* คีย์ลงท้าย All = "รถทั้งหมด" (group all) เช่น pfAll, utilAll, repAll (KPI Monthly) · คีย์ปกติใช้ตัวกรองเริ่มต้นของหน้า (รถใช้งาน) */
        'var all=/All$/.test(A.k),k=all?A.k.slice(0,-3):A.k,G=all?{group:"all"}:{};',
        'var f=k==="pf"?pfOf:k==="rep"?function(o){return o.rev?o.rep/o.rev*100:NaN}:M_[k];if(!f)return null;',
        'var o=total(A.r,filt(G));if(!o.carsN&&!o.rev)return null;',
        'var Z=dim("zone",A.r,filt(Object.assign({zone:"",dc:""},G))),D=dim("dc",A.r,filt(Object.assign({dc:""},G))).filter(function(x){return x.carsN>0});',
        'var num=function(v){return typeof v==="number"&&isFinite(v)?v:null};',
        'return {v:num(f(o)),cnt:o.carsN,region:Z.map(function(x){return [x.name,num(f(x)),x.carsN]}),dc:D.map(function(x){return [x.name,num(f(x)),x.carsN]})};'
      ].join(''));
    }
  };

  /* ---------- Delivery Driver Performance (window.NX_APP) ---------- */
  A.driver = {
    repo: 'NIMEX-Delivery-Driver-Performance',
    ready: function (w) { return !!(w.NX_APP && w.NX_APP.BYKEY && w.NX_APP.M && w.NX_APP.M.d0); },
    latest: function (w) { var X = w.NX_APP, mx = -1; X.DATA.E.forEach(function (r) { if (r[0] > mx) mx = r[0]; }); X.DATA.C.forEach(function (r) { if (r[0] > mx) mx = r[0]; }); return mx < 0 ? null : addD(X.M.d0, mx); },
    metrics: {
      drive: { name: 'อัตราการขึ้นขับรถบริษัท ทั่วประเทศ', unit: '%', dir: 1 },
      bills: { name: 'อัตราการจัดส่งสำเร็จ (ทุกสาเหตุ) ทั่วประเทศ', unit: '%', dir: 1 },
      billsC: { name: 'อัตราการจัดส่งสำเร็จ (ตัดสาเหตุลูกค้า) ทั่วประเทศ', unit: '%', dir: 1 },
      cost: { name: 'ต้นทุนกระจาย (% ต่อรายได้)', unit: '%', dir: -1 },
      pick: { name: 'ต้นทุนเข้ารับ (% ต่อรายได้)', unit: '%', dir: -1 }
    },
    calc: function (w, key, a, b) {
      var X = w.NX_APP, d0 = X.M.d0, ia = Math.max(0, diffD(d0, a)), ib = Math.min(X.M.nd - 1, diffD(d0, b));
      if (ib < ia) return null;
      var dcs = X.DATA.dcs;
      var one = function (kf) { var mp = X.BYKEY(ia, ib, kf), out = []; mp.forEach(function (o, k) { var r = X.kv(o, 'all'); out.push([k, fin(r[key]), r.n[key] ? r.n[key][1] : null]); }); return out; };
      var all = X.BYKEY(ia, ib, function () { return 'all'; }).get('all'); if (!all) return null;
      var r = X.kv(all, 'all');
      var dcr = {}; try { Object.keys(dcs).forEach(function (i) { var d = dcs[i]; if (d && d.n) dcr[d.n] = d.r; }); } catch (e) {}
      return { v: fin(r[key]), n: r.n[key], region: one(function (x) { return dcs[x[1]] ? dcs[x[1]].r : null; }), dc: one(function (x) { return dcs[x[1]] ? dcs[x[1]].n : null; }), dcr: dcr };
    }
  };

  /* ---------- Fleet Performance: แผน (วันกำหนดส่ง ÷ PA) เทียบเที่ยวที่ปล่อยจริง ---------- */
  A.fleet = {
    repo: 'NIMEX-Fleet-Performance',
    ready: function (w) { return !!(w.MD && w.DATA && w.DATA.months) && has(w, ['ovCalc', 'keepFn', 'ensureMonths']); },
    latest: function (w) { var mx = ''; (w.MD.trips || []).forEach(function (t) { if (t[1] > mx) mx = t[1]; }); return mx || null; },
    prepare: function (w, a, b) {   /* โหลดเดือนที่ยังไม่ได้โหลด (หน้าเดิมโหลดล่วงหน้าแค่ 2 เดือน) */
      var ms = [], d = a.slice(0, 7); while (d <= b.slice(0, 7)) { ms.push(d); var y = +d.slice(0, 4), m = +d.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } d = y + '-' + ('0' + m).slice(-2); }
      return call(w, { ms: ms }, 'return ensureMonths(A.ms);');
    },
    metrics: {
      pa: { name: 'อัตราเที่ยววิ่งตาม PA (แผนเที่ยววิ่ง)', unit: '%', dir: -1, note: 'เที่ยวที่ปล่อยจริง ÷ รถตามแผน (วันกำหนดส่ง ÷ PA) × 100' },
      eff: { name: 'ประสิทธิภาพการจัดส่ง', unit: '%', dir: 1 },
      cAB: { name: 'ต้นทุนกระจาย (AB)', unit: '%', dir: -1, note: 'ต้นทุนขนส่ง ÷ รายได้ค่าขนส่ง (NIMEX06006)' },
      cCC: { name: 'ต้นทุนกระจาย (CC)', unit: '%', dir: -1, note: 'ต้นทุนขนส่ง ÷ รายได้ค่าขนส่ง (NIMEX06006)' }
    },
    calc: function (w, key, a, b) {
      var ds = []; for (var d = a; d <= b; d = addD(d, 1)) ds.push(d);
      if (key === 'cAB' || key === 'cCC') return call(w, { ds: ds, s: key.slice(1) }, [   /* ต้นทุนกระจาย: สูตรเดิมของหน้าต้นทุน (costRows → costAgg → costPick) */
        'var keep=keepFn({group:"all",zone:"",dc:""}),rows=MD.costRows(A.ds,keep,cf());if(!rows.length)return null;',
        'var pk=function(L){var t=MD.costPick(MD.costAgg(L),"dist",A.s);return [t.pct,t.r]};',
        'var t=pk(rows);if(t[0]==null)return null;',
        'var g=function(kf,nf){var m={};rows.forEach(function(r){var k=kf(r[1]);(m[k]=m[k]||[]).push(r)});return Object.keys(m).map(function(k){var x=pk(m[k]);return [nf?nf(k):k,x[0],x[1]]}).filter(function(x){return x[1]!=null})};',
        'var dcr={};try{rows.forEach(function(r){dcr[MD.M.name(r[1])]=MD.M.zoneOf(r[1])})}catch(e){}',
        'return {v:t[0],n:null,region:g(function(k){return MD.M.zoneOf(k)}),dc:g(function(k){return k},function(k){return MD.M.name(k)}),dcr:dcr};'
      ].join(''));
      return call(w, { ds: ds, k: key }, [
        'var keep=keepFn({group:"all",zone:"",dc:""}),D={plan:A.ds,perf:A.ds};',
        'var f=function(o){if(A.k==="pa")return o.plan[0]&&o.act[0]!=null?o.act[0]/o.plan[0]*100:null;return o.eff[0]};',
        'var t=ovCalc("all",keep,D)[0];if(!t||(t.plan[0]==null&&t.act[0]==null))return null;',
        'var num=function(v){return typeof v==="number"&&isFinite(v)?v:null};',
        'var Z=ovCalc("zone",keep,D).filter(function(o){return o.key!=="?"}),C=ovCalc("dc",keep,D).filter(function(o){return o.key!=="?"});',
        'var dcr={};try{C.forEach(function(o){dcr[o.name]=MD.M.zoneOf(o.key)})}catch(e){}',
        'return {v:num(f(t)),n:[t.act[0],t.plan[0]],region:Z.map(function(o){return [o.name,num(f(o)),o.plan[0]]}),dc:C.map(function(o){return [o.name,num(f(o)),o.plan[0]]}),dcr:dcr};'
      ].join(''));
    }
  };

  /* ---------- Inbound Cost: % ค่าจ้างต่อรายได้ (window.NX) ---------- */
  A.inbound = {
    repo: 'NIMEX-Inbound-Cost-Dashboard',
    ready: function (w) { return !!(w.NX && w.NX.between && w.NX.C); },
    latest: function (w) { try { var L = w.eval('LAST'); return L ? iso(L) : null; } catch (e) { return null; } },
    metrics: {
      ab: { name: 'ต้นทุนเข้ารับ (AB) BKK', unit: '%', dir: -1 },
      cc: { name: 'ต้นทุนเข้ารับ (CC) BKK', unit: '%', dir: -1 },
      all: { name: 'ต้นทุนเข้ารับรวม BKK', unit: '%', dir: -1 }
    },
    calc: function (w, key, a, b) {
      var NX = w.NX, A1 = pd(a), B1 = pd(b); B1.setHours(23, 59, 59);
      var rows = NX.between(A1, B1); if (!rows.length) return null;
      var pick = function (agg) { var o = key === 'ab' ? agg.AB : key === 'cc' ? agg.CC : agg.total; return o && o.trips ? [fin(o.pct), o.trips] : [null, 0]; };
      var t = pick(NX.C.aggregate(rows)); if (t[0] == null) return null;
      var by = {}; rows.forEach(function (r) { (by[r.dc] = by[r.dc] || { n: r.dc + ' ' + r.dn, r: [] }).r.push(r); });
      var dc = Object.keys(by).map(function (k) { var p = pick(NX.C.aggregate(by[k].r)); return [by[k].n, p[0], p[1]]; });
      return { v: t[0], cnt: t[1], region: [], dc: dc };
    },
    /* v38 · แยกกลุ่มรถ C บริษัท / P รถร่วม (รวมรถโครงการ) / X รถเสริม / U ไม่ทราบ · AB, CC = [ใบ, รายได้, ค่าจ้าง, จุด, บิล, กล่อง] · vd = คัน-วัน (ทะเบียน × วันที่มีใบ) */
    groups: function (w, a, b, typeOf) {
      var NX = w.NX, B1 = pd(b), K = NX.C.SETTINGS.kpi / 100, G = {}; B1.setHours(23, 59, 59);
      var rows = NX.between(pd(a), B1, { dc: 'all', group: 'all', trip: 'all', work: 'all', route: '', plate: '' }); if (!rows.length) return null;
      ['C', 'P', 'X', 'U'].forEach(function (k) { G[k] = { AB: [0, 0, 0, 0, 0, 0], CC: [0, 0, 0, 0, 0, 0], dc: {}, vd: {}, V: {}, R: {}, IN: { AB: [0, 0, 0], CC: [0, 0, 0] }, DI: { AB: [0, 0, 0], CC: [0, 0, 0] } }; });
      rows.forEach(function (r) {
        var g = G[typeOf(r.i, r.pl) || 'U'], v = [1, r.rv, r.effCost, r.pt, r.bl, r.bx], d = g.dc[r.dc] = g.dc[r.dc] || [0, 0, 0]; v.forEach(function (n, i) { g[r.g][i] += n; if (i < 3) { d[i] += n; g[r.ty === 'DI' ? 'DI' : 'IN'][r.g][i] += n; } }); g.vd[r.pl + '|' + r.dt] = 1;
        var ad = function (m, k, n) { var o = m[k] = m[k] || { n: n, dc: {}, g: {}, s: [0, 0, 0] }; o.dc[r.dc] = 1; o.g[r.g] = 1; for (var i = 0; i < 3; i++) o.s[i] += v[i]; };
        ad(g.V, r.pl, r.pl); ad(g.R, r.dc + '|' + (r.rc || r.rd || 'ไม่ระบุ'), [r.rc, r.rd].filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/เส้นทางเข้ารับ\s*/, '') || 'ไม่ระบุ');
      });
      var top = function (m) { var L = Object.keys(m).map(function (k) { var q = m[k]; return [q.n, Object.keys(q.dc).join('/'), Object.keys(q.g).sort().join('/'), q.s[0], q.s[1], q.s[2], q.s[2] - q.s[1] * K]; }).sort(function (x, y) { return y[6] - x[6]; }), ov = L.filter(function (x) { return x[6] > 0; }); return [L.length, ov.length, ov.slice(0, 5)]; };
      Object.keys(G).forEach(function (k) { var g = G[k]; G[k] = { AB: g.AB, CC: g.CC, dc: g.dc, cars: Object.keys(g.V).length, vd: Object.keys(g.vd).length, V: top(g.V), R: top(g.R), IN: g.IN, DI: g.DI }; });
      return G;
    },
    /* v38 · แบบยาว: แยกงาน (อย่างเดียว/ในสาย) · รถบริษัท/รถร่วม · เส้นทางและทะเบียนที่ค่าจ้างเกิน KPI มากสุด · แต่ละชุด = [ใบ, รายได้, ค่าจ้าง] */
    deep: function (w, a, b, typeOf) {
      var NX = w.NX, B1 = pd(b), K = NX.C.SETTINGS.kpi / 100; B1.setHours(23, 59, 59);
      var rows = NX.between(pd(a), B1, { dc: 'all', group: 'all', trip: 'all', work: 'all', route: '', plate: '' }); if (!rows.length) return null;
      var Z = function () { return { AB: [0, 0, 0], CC: [0, 0, 0] }; }, job = { IN: Z(), DI: Z() }, ty = { C: Z(), P: Z(), U: Z() }, xb = 0, R = {}, V = {};
      var ad = function (o, r) { o[0]++; o[1] += r.rv; o[2] += r.effCost; }, put = function (m, k, r, c) { var o = m[k] = m[k] || { s: [0, 0, 0], d: {}, g: {}, c: {} }; ad(o.s, r); o.d[r.dc] = 1; o.g[r.g] = 1; o.c[c] = (o.c[c] || 0) + 1; return o; };
      rows.forEach(function (r) {
        var t = typeOf(r.i, r.pl), c = t === 'C' ? 'C' : t ? 'P' : 'U'; if (t === 'X') xb++;
        ad(job[r.ty === 'DI' ? 'DI' : 'IN'][r.g], r); ad(ty[c][r.g], r);
        put(R, r.dc + '|' + (r.rc || r.rd || 'ไม่ระบุ'), r, c).n = [r.rc, r.rd].filter(Boolean).join(' ').replace(/\s+/g, ' ') || 'ไม่ระบุ'; put(V, c + '|' + r.pl, r, c).n = r.pl;
      });
      var list = function (m) { return Object.keys(m).map(function (k) { var o = m[k], s = o.s; return { k: k, n: o.n, dc: Object.keys(o.d).join('/'), g: Object.keys(o.g).sort().join('/'), b: s[0], rv: s[1], co: s[2], ex: s[2] - s[1] * K, c: o.c.C && (o.c.P || o.c.U) ? 'M' : o.c.C ? 'C' : o.c.P ? 'P' : 'U' }; }).sort(function (p, q) { return q.ex - p.ex; }); };
      var pack = function (L) { var ov = L.filter(function (x) { return x.ex > 0; }); return { n: L.length, over: ov.length, top: ov.slice(0, 5) }; }, cars = list(V);
      return { job: job, type: ty, xb: xb, route: pack(list(R)), car: { C: pack(cars.filter(function (x) { return x.k[0] === 'C'; })), P: pack(cars.filter(function (x) { return x.k[0] === 'P'; })) } };
    },
    /* v38 · ใช้ในสรุปรถเข้ารับ + ต้นทุน (pickcost.js): ผลรวม AB/CC ทั้งหมดและราย DC จาก NX.C.aggregate เดิม · ไม่ขึ้นกับตัวกรองบนหน้า */
    kpi: function (w) { return w.NX.C.SETTINGS.kpi; },
    pack: function (w, a, b) {
      var NX = w.NX, B1 = pd(b); B1.setHours(23, 59, 59);
      var rows = NX.between(pd(a), B1, { dc: 'all', group: 'all', trip: 'all', work: 'all', route: '', plate: '' }); if (!rows.length) return null;
      var by = {}, days = {}, dc = {}; rows.forEach(function (r) { (by[r.dc] = by[r.dc] || []).push(r); days[iso(r.dateObj)] = 1; });
      Object.keys(by).forEach(function (k) { dc[k] = NX.C.aggregate(by[k]); });
      return { t: NX.C.aggregate(rows), dc: dc, days: Object.keys(days) };
    }
  };

  /* ---------- D2D Operation Report: analyze(filterRecords()) ---------- */
  A.d2d = {
    repo: 'NIMEX-D2D-Operation-Report',
    ready: function (w) { return has(w, ['RECORDS', 'analyze', 'filterRecords']) && ev(w, 'RECORDS.length') > 0; },
    latest: function (w) { return ev(w, 'REPORT_END_DATE||RECORDS.reduce(function(m,r){return r.confirmDateISO>m?r.confirmDateISO:m},"")') || null; },
    metrics: {
      kpi2: { name: 'อัตราบิลที่สามารถจัดรถเข้ารับได้ตรงตามเวลานัดรับ', unit: '%', dir: 1 },
      kpi3: { name: 'อัตรารถเข้ารับสำเร็จ (ตัดสาเหตุลูกค้า) ทั่วประเทศ', unit: '%', dir: 1 },
      kpi1: { name: 'อัตราการเข้ารับ D2D สำเร็จ (ตัดสาเหตุลูกค้า)', unit: '%', dir: 1 }
    },
    calc: function (w, key, a, b) {
      return call(w, { a: a, b: b, k: key }, [
        'var rs=filterRecords({start:A.a,end:A.b});if(!rs.length)return null;',
        'var num=function(v){return typeof v==="number"&&isFinite(v)?v:null};',
        'var t=analyze(rs),gz={},gd={},dcr={};rs.forEach(function(r){(gz[r.zone]=gz[r.zone]||[]).push(r);var dk=r.dcCode+" "+r.dcName;(gd[dk]=gd[dk]||[]).push(r);dcr[dk]=r.zone});',
        'var m=function(g){return Object.keys(g).map(function(k){var x=analyze(g[k]);return [k,num(x[A.k]),x.total]})};',
        'return {v:num(t[A.k]),cnt:t.total,region:m(gz),dc:m(gd),dcr:dcr};'
      ].join(''));
    }
  };

  /* ---------- Pickup Vehicle: computeKPISet(tripsInRange()) — ต้องมี window.__pickupA จาก share.js ---------- */
  A.pickup = {
    repo: 'NIMEX-Pickup-Vehicle-Dashboard',
    ready: function (w) { var P = w.__pickupA; return !!(P && P.state && P.state.trips && P.state.trips.length); },
    latest: function (w) { var mx = ''; w.__pickupA.state.trips.forEach(function (t) { if (t.dateKey && t.dateKey > mx) mx = t.dateKey; }); return mx || null; },
    metrics: {
      ontime: { name: 'เวลาเข้ารับ BKK OnTime', unit: '%', dir: 1 },
      /* v36 · แยกตามช่อง AB / CC ของหน้า Pickup (computeKPISet: ontimeAB/totalAB, ontimeCC/totalCC)
         แผนใหม่ (ค่าที่ Hub ใช้เสมอ): ช่อง AB = ลูกค้ากลุ่มทัน Cut off · CC = กลุ่มตก Cut off (นับเฉพาะสินค้าแห้งในแผน) → ผลมี note บอกชื่อกลุ่ม */
      ontimeAB: { name: 'เวลาเข้ารับ BKK OnTime · AB', unit: '%', dir: 1 },
      ontimeCC: { name: 'เวลาเข้ารับ BKK OnTime · CC', unit: '%', dir: 1 }
    },
    calc: function (w, key, a, b) {
      /* v33: ใช้ "แผนใหม่" เสมอ · v38: นับด้วย planStats ตัวเดียวกับหน้า Pickup (ไม่นับลูกค้าที่บิลและกล่องเป็น 0) ตัวเลขจึงตรงกับหน้า Pickup
         ช่อง AB = กลุ่มทัน Cut off · CC = กลุ่มตก Cut off · ไม่มีแผนลูกค้าใน Sheet → computeKPISet แบบแผนเดิม */
      var P = w.__pickupA, seg = key === 'ontimeAB' ? 'AB' : key === 'ontimeCC' ? 'CC' : '', isNew = !!(P.planStats && P.withPlanMode && P.hasPlan && P.hasPlan());
      var run = function () {
        var ts = P.state.trips.filter(function (t) { return t.dateKey && t.dateKey >= a && t.dateKey <= b; }); if (!ts.length) return null;
        var pick = function (list) {
          var on, n;
          if (isNew) { var z = P.planStats(list)[seg === 'AB' ? 't' : seg === 'CC' ? 'l' : 'all'].t; on = z.on; n = z.n; }
          else { var k = P.computeKPISet(list); on = k['ontime' + seg]; n = k['total' + seg]; }
          return n ? [on / n * 100, on, n] : [null, 0, 0];
        };
        var kp = pick(ts), by = {}; if (kp[0] == null) return null;
        ts.forEach(function (t) { var nm = P.dcShortLabel ? P.dcShortLabel(t.dcCode) : t.dcCode; (by[nm] = by[nm] || []).push(t); });
        var note = isNew ? (seg === 'AB' ? 'แผนใหม่ · กลุ่มทัน Cut off' : seg === 'CC' ? 'แผนใหม่ · กลุ่มตก Cut off' : 'แผนใหม่') : '';
        return { v: kp[0], n: [kp[1], kp[2]], note: note, region: [], dc: Object.keys(by).map(function (nm) { var x = pick(by[nm]); return [nm, x[0], x[2]]; }).filter(function (r) { return r[1] != null; }) };
      };
      return isNew ? P.withPlanMode('new', run) : run();
    },
    /* v38 · แยกกลุ่มรถ: Ontime ตามประเภทรถของเที่ยว · AB = planStats · CC = ccStats (ตัวเดียวกับ pack) */
    cls: function (v) { v = String(v || ''); return /รถบริษัท/.test(v) ? 'C' : /รถเสริม/.test(v) ? 'X' : v ? 'P' : 'U'; },
    groups: function (w, a, b) {   /* ต่อกลุ่ม: AB, CC = [ตรงเวลา, เที่ยว] · dc = ราย DC · t / l = กลุ่มทัน / ตก Cut off ของ AB */
      var P = w.__pickupA, cls = this.cls, inR = function (t) { return t.dateKey && t.dateKey >= a && t.dateKey <= b; };
      return P.withPlanMode('new', function () {
        var A1 = P.state.trips.filter(inR), C1 = P.tripsNoExempt().filter(function (t) { return t.dominantProduct === 'เย็น' && inR(t); }), o = {};
        ['C', 'P', 'X', 'U'].forEach(function (k) {
          var f = function (t) { return cls(t.vehicleType) === k; }, S = P.planStats(A1.filter(f)), K = ccStats(P, C1.filter(f)), g2 = function (x) { return [x.t.on, x.t.n]; }, dc = {};
          var ad = function (T, g) { T.trips.forEach(function (x) { var d = dc[x.t.dcCode] = dc[x.t.dcCode] || { AB: [0, 0], CC: [0, 0] }; d[g][1]++; if (x.st === 'on') d[g][0]++; }); }; ad(S, 'AB'); ad(K, 'CC');
          o[k] = { AB: g2(S.all), CC: g2(K.all), t: g2(S.t), l: g2(S.l), dc: dc };
        });
        return o;
      });
    },
    /* v38 · แบบยาว: กลุ่มทัน/ตก, เที่ยวล่าช้า (นาทีที่สาย · ลูกค้า) และประเภทรถจากใบรายการ
       นาทีที่สาย AB = เวลาเข้าคลัง − เวลาตัดของกลุ่ม (ไม่เกิน 22:00 น. ตามกติกาหน้า Pickup) · CC = delayMinutes เดิม · ไม่มีเวลากลับ = null */
    deep: function (w, a, b, k) {   /* k = C / P / X → เฉพาะกลุ่มรถนั้น */
      var P = w.__pickupA, cls = this.cls;
      return P.withPlanMode('new', function () {
        var inR = function (t) { return t.dateKey && t.dateKey >= a && t.dateKey <= b && (!k || cls(t.vehicleType) === k); }, S = P.planStats(P.state.trips.filter(inR)), K = ccStats(P, P.tripsNoExempt().filter(function (t) { return t.dominantProduct === 'เย็น' && inR(t); }));
        var late = {}, cu = { AB: {}, CC: {} }, g2 = function (x) { return [x.t.on, x.t.n]; };
        var add = function (g, x, m, names) {
          var k = g + x.t.dcCode, seen = {}; (late[k] = late[k] || []).push(m == null ? null : Math.round(m));
          names.forEach(function (n) { n = String(n || '').trim() || 'D2D'; if (seen[n]) return; seen[n] = 1; var o = cu[g][n] = cu[g][n] || { n: 0, d: {} }; o.n++; o.d[x.t.dcCode] = 1; });
        };
        S.trips.forEach(function (x) {
          if (x.st !== 'de') return; var t = x.t, r = t.arriveDC, m = !r || t.arriveSynthetic ? null : r.dateKey === t.dateKey ? r.timeOfDayMin - x.cut : 9999;
          if (m != null) m = Math.max(0, Math.min(m, 1320 - x.cut)); add('AB', x, m, x.cus.filter(function (c) { return c.st === 'de'; }).map(function (c) { return c.name; }));
        });
        K.trips.forEach(function (x) { if (x.st === 'de') add('CC', x, x.t.delayMinutes, x.cus.map(function (c) { return c.name; })); });
        var top = function (g) { return Object.keys(cu[g]).map(function (n) { return [n, cu[g][n].n, Object.keys(cu[g][n].d).join('/')]; }).sort(function (p, q) { return q[1] - p[1]; }); };
        var all = { AB: top('AB'), CC: top('CC') }, d2d = {}; ['AB', 'CC'].forEach(function (g) { d2d[g] = all[g].filter(function (r) { return r[0] === 'D2D'; }).reduce(function (s, r) { return s + r[1]; }, 0); all[g] = all[g].filter(function (r) { return r[0] !== 'D2D'; }).slice(0, 5); });
        return { t: g2(S.t), l: g2(S.l), late: late, cust: all, d2d: d2d };
      });
    },
    /* ประเภทรถของใบรายการ: C = รถบริษัท · X = รถเสริม · P = รถร่วม/รถโครงการ · จับคู่ด้วยเลขใบรายการก่อน ไม่เจอจึงใช้ทะเบียน (ใบล่าสุดของคันนั้น) */
    typeOf: function (w) {
      var S = w.__pickupA.state, L = S.allLineItems || S.lineItems, M = w.__hubType;
      if (!M || M.src !== L) {
        M = w.__hubType = { src: L, e: {}, p: {} }; var pk = function (s) { return String(s || '').replace(/\s/g, ''); }; M.pk = pk;
        L.forEach(function (l) { var v = String(l.vehicleType || ''); if (!v) return; var c = /รถบริษัท/.test(v) ? 'C' : /รถเสริม/.test(v) ? 'X' : 'P'; if (l.e) M.e[String(l.e).trim()] = c; if (l.plate) M.p[pk(l.plate)] = c; });
      }
      return function (inv, plate) { return M.e[String(inv).trim()] || M.p[M.pk(plate)] || ''; };
    },
    /* v38 · ใช้ในสรุปรถเข้ารับ + ต้นทุน (pickcost.js) · AB = หน้า AB แห้ง (planStats) · CC = หน้า CC เย็น (กติกาเดียวกับ ccStats ใน share.js ของหน้า Pickup)
       ค่าแต่ละช่อง = [ตรงเวลา, เที่ยวทั้งหมด, Delay, กำลังเข้าคลัง] */
    pack: function (w, a, b) {
      var P = w.__pickupA; if (!P.planStats || !P.tripsNoExempt) throw new Error('หน้า Pickup Vehicle ในเบราว์เซอร์เป็นรุ่นเก่า · กด Ctrl+F5 แล้วลองใหม่');
      var inR = function (t) { return t.dateKey && t.dateKey >= a && t.dateKey <= b; }, z = function (x) { return x.n ? [x.on, x.n, x.de, x.pe] : null; }, names = {}, days = {};
      var side = function (ts, fn) { var by = {}, dc = {}; ts.forEach(function (t) { (by[t.dcCode] = by[t.dcCode] || []).push(t); names[t.dcCode] = P.dcShort ? P.dcShort(t.dcCode) : t.dcCode; }); Object.keys(by).forEach(function (c) { var v = z(fn(by[c])); if (v) dc[c] = v; }); return { t: z(fn(ts)), dc: dc }; };
      return P.withPlanMode('new', function () {
        var ts = P.state.trips.filter(inR), cc = P.tripsNoExempt().filter(function (t) { return t.dominantProduct === 'เย็น' && inR(t); });
        if (!ts.length && !cc.length) return null;
        ts.concat(cc).forEach(function (t) { days[t.dateKey] = 1; });
        return { AB: side(ts, function (l) { return P.planStats(l).all.t; }), CC: side(cc, function (l) { return ccStats(P, l).all.t; }), names: names, days: Object.keys(days) };
      });
    }
  };

  /* ---------- Fleet Transport Operator: รายเดือนคิดจากผลรวมทั้งเดือน (KPI ที่กรอกเอง = เฉลี่ยงวด) ---------- */
  A.operator = {
    repo: 'NIMEX-Fleet-Transport-Operator',
    ready: function (w) { var P = w.ftoPeriod; return !!(P && P.keys && P.keys.length && P.kval); },
    latest: function (w) { var ks = w.ftoPeriod.keys, k = ks[ks.length - 1], e = w.ftoPeriod.periodEnd(k); return iso(e); },
    metrics: {
      k6: { name: 'อัตราส่วนรถที่มียอดปิดบัญชีคงเหลืองวดละ 7,000 บาทขึ้นไป', unit: '%', dir: 1 },
      k7: { name: 'อัตราความถูกต้องตรงเวลาในการปิดบัญชีรถกระจาย', unit: '%', dir: 1 },
      k8: { name: 'ปิดบัญชีรถเสริม: ถูกต้องและตรงเวลา', unit: '%', dir: 1 }
    },
    calc: function (w, key, a, b) {
      var P = w.ftoPeriod, kp = (P.cfg.kpis || []).filter(function (k) { return k.id === key; })[0]; if (!kp) return null;
      var ks = P.keys.filter(function (k) { var e = iso(P.periodEnd(k)); return e >= a && e <= b; });
      if (!ks.length) return null;
      if (kp.src !== 'net_ge') {   /* KPI ที่ผู้ดูแลกรอกเอง: เฉลี่ยงวดที่มีค่า */
        var vs = ks.map(function (k) { return P.kval(kp, k); }).filter(function (v) { return isFinite(v); });
        return vs.length ? { v: vs.reduce(function (s, v) { return s + v; }, 0) / vs.length, region: [], dc: [], note: vs.length > 1 ? 'เฉลี่ย ' + vs.length + ' งวด' : '' } : null;
      }
      /* คิดจากผลรวมทั้งเดือน: ข้อมูลเดือน (รวมทะเบียน+DC ซ้ำ ตามสูตรเดิมของหน้า) แล้วนับรถที่คงเหลือสุทธิ ≥ เกณฑ์ */
      var SUM = ['revenue', 'adj_revenue', 'total_revenue', 'daily_expense', 'bal_after_daily', 'period_expense', 'bal_after_period', 'adj_expense', 'bal_after_adj', 'rental', 'bal_after_rental', 'tax', 'carry_over', 'net_balance'];
      var seen = {}, units = [];
      ks.forEach(function (k) {
        var m = k.slice(0, 7); if (seen[m]) return; seen[m] = 1;
        var rows = P.dataset(k, 'month', 'all');
        if (P.cfg.dropZero) rows = rows.filter(function (r) { return SUM.some(function (f) { return r[f]; }); });
        if (P.cfg.unit === 'plate') {
          var by = {}; rows.forEach(function (r) { var p = String(r.plate || '').replace(/[\s\-]/g, ''), x = by[p]; if (!x) x = by[p] = { dc: r.dc_name, net: 0, rev: -Infinity }; x.net += r.net_balance; if (r.total_revenue > x.rev) { x.rev = r.total_revenue; x.dc = r.dc_name; } });
          Object.keys(by).forEach(function (p) { units.push(by[p]); });
        } else rows.forEach(function (r) { units.push({ dc: r.dc_name, net: r.net_balance }); });
      });
      if (!units.length) return null;
      var y = units.filter(function (u) { return u.net >= kp.param; }).length, g = {};
      units.forEach(function (u) { var o = g[u.dc] = g[u.dc] || { y: 0, n: 0 }; o.n++; if (u.net >= kp.param) o.y++; });
      return { v: y / units.length * 100, n: [y, units.length], region: [], dc: Object.keys(g).map(function (n) { return [n, g[n].y / g[n].n * 100, g[n].n]; }), note: 'ผลรวมทั้งเดือน · คงเหลือสุทธิ ≥ ' + Number(kp.param).toLocaleString('en-US') + ' บาท' };
    }
  };

  /* ---------- Check-in Performance: getRows / summ (index วันจาก dInfo, ปี พ.ศ.) ---------- */
  A['checkin-perf'] = {
    repo: 'NIMEX-Check-in-Performance-Dashboard',
    ready: function (w) { return has(w, ['getRows', 'summ', 'dInfo', 'dcZone', 'dcName']) && ev(w, 'dInfo.length') > 0; },
    dateOf: function (o) { return (o.y - 543) + '-' + ('0' + o.m).slice(-2) + '-' + ('0' + o.d).slice(-2); },
    latest: function (w) { return this.dateOf(ev(w, 'dInfo[dInfo.length-1]')); },
    metrics: {
      on: { name: 'อัตรา % ตรงเวลา Check-in Performance', unit: '%', dir: 1 },
      fine: { name: 'ค่าปรับรวม (บาท) Check-in Performance', unit: 'baht', dir: -1 },
      late: { name: 'ค่าเฉลี่ยเวลาสาย Check-in Performance', unit: 'min', dir: -1 }
    },
    calc: function (w, key, a, b) {
      var di = ev(w, 'dInfo'), self = this, ia = -1, ib = -1;
      di.forEach(function (o, i) { var s = self.dateOf(o); if (s >= a && ia < 0) ia = i; if (s <= b) ib = i; });
      if (ia < 0 || ib < ia) return null;
      return call(w, { r: [ia, ib], k: key }, [
        'var rows=getRows(A.r[0],A.r[1],true);if(!rows.length)return null;',
        'var f=function(s){return A.k==="on"?(s.n?s.s[0]/s.n*100:null):A.k==="fine"?s.fine:(s.s[1]?s.lateSum/s.s[1]:null)};',
        'var g=function(kf){var m={};rows.forEach(function(r){var k=kf(r);(m[k]=m[k]||[]).push(r)});return Object.keys(m).map(function(k){var s=summ(m[k]);return [k,f(s),s.n]})};',
        'var dcr={};rows.forEach(function(r){dcr[dcName[r[1]]]=dcZone[r[1]]});',
        'var s=summ(rows);return {v:f(s),cnt:s.n,region:g(function(r){return dcZone[r[1]]}),dc:g(function(r){return dcName[r[1]]}),dcr:dcr};'
      ].join(''));
    }
  };

  /* ---------- Vehicle P&L: ข้อมูลรายเดือน (FM) ---------- */
  A.vpl = {
    repo: 'NIMEX-Vehicle-P-L-Dashboard',
    ready: function (w) { return !!(w.FM && w.FM.kpiCalc && w.FX); },
    latest: function (w) { var ms = w.eval('months'), m = ms[ms.length - 1]; var d = new Date(+m.slice(0, 4), +m.slice(5, 7), 0); return iso(d); },
    metrics: {
      net: { name: 'กำไร-ขาดทุนรถบริษัท', unit: 'baht', dir: 1 },
      util: { name: 'อัตราการใช้งานรถบริษัท', unit: '%', dir: 1 },
      pveh: { name: 'อัตราส่วนรถบริษัท (ทำกำไร)', unit: '%', dir: 1 },
      rep: { name: 'บาทซ่อมแซมต่อรายได้', unit: '%', dir: -1, note: 'ค่าซ่อมแซม ÷ รายได้ × 100 (รถบริษัท)' }
    },
    calc: function (w, key, a, b) {
      var FM = w.FM, ms = w.eval('months').filter(function (m) { return m >= a.slice(0, 7) && m <= b.slice(0, 7); });
      if (!ms.length) return null;
      var rows = FM.allData.filter(function (r) { return ms.indexOf(r.date) >= 0; }); if (!rows.length) return null;
      var f = function (k) { return key === 'net' ? k.net : key === 'util' ? k.utilizationPct : key === 'rep' ? (k.revenue > 0 ? k.repair / k.revenue * 100 : null) : (k.vehicles ? k.profitVeh / k.vehicles * 100 : null); };
      var grp = function (kf) { var m = {}; rows.forEach(function (r) { var k = kf(r); (m[k] = m[k] || []).push(r); }); return Object.keys(m).map(function (k) { var x = FM.kpiCalc(m[k]); return [k, fin(f(x)), x.vehicles]; }); };
      var k = FM.kpiCalc(rows);
      var dcr = {}; rows.forEach(function (r) { dcr[r.dcCode + ' ' + r.dcName] = r.zone; });
      return { v: fin(f(k)), cnt: k.vehicles, region: grp(function (r) { return r.zone; }), dc: grp(function (r) { return r.dcCode + ' ' + r.dcName; }), dcr: dcr };
    }
  };

  window.HUB_ADAPTERS = A;
  window.HUB_DATE = { iso: iso, pd: pd, addD: addD, diffD: diffD };
})();
