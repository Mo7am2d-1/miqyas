/* مقياس — حسابات الكميات. دوال نقية بدون أي اعتماد على الصفحة. */
(function (global) {
  'use strict';

  var CONST = {
    bagVolume: 0.0347,  // م³ في كيس أسمنت 50 كجم (كثافة 1440 كجم/م³)
    bagWeight: 50       // كجم
  };

  function num(v) {
    if (v === '' || v === null || v === undefined) return 0;
    var n = parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : 0;
  }

  function orDefault(v, d) {
    return (v === '' || v === null || v === undefined) ? d : num(v);
  }

  /* 1. خرسانة */
  function concrete(o) {
    var L = num(o.length), W = num(o.width), T = num(o.thickness);
    var dryFactor = orDefault(o.dryFactor, 1.54);
    var c = num(o.cement), s = num(o.sand), a = num(o.agg);
    var parts = c + s + a;
    var volume = L * W * T;
    var dry = volume * dryFactor;
    var cementVol = parts > 0 ? dry * c / parts : 0;
    var sandVol = parts > 0 ? dry * s / parts : 0;
    var aggVol = parts > 0 ? dry * a / parts : 0;
    var bags = cementVol / CONST.bagVolume;
    return {
      length: L, width: W, thickness: T, dryFactor: dryFactor,
      ratio: [c, s, a], parts: parts,
      volume: volume, dry: dry,
      cementVol: cementVol, sandVol: sandVol, aggVol: aggVol,
      bags: bags, bagsUp: Math.ceil(bags - 1e-9),
      cementKg: bags * CONST.bagWeight,
      cementKgUp: Math.ceil(bags - 1e-9) * CONST.bagWeight
    };
  }

  /* 2. حديد التسليح */
  function rebarRow(dia, len, count) {
    var d = num(dia), L = num(len), n = num(count);
    var perMeter = d * d / 162;
    return {
      dia: d, length: L, count: n,
      perMeter: perMeter,
      perBar: perMeter * L,
      total: perMeter * L * n
    };
  }

  function rebar(rows) {
    var out = (rows || []).map(function (r) { return rebarRow(r.dia, r.length, r.count); });
    var totalKg = out.reduce(function (sum, r) { return sum + r.total; }, 0);
    var totalBars = out.reduce(function (sum, r) { return sum + r.count; }, 0);
    return { rows: out, totalKg: totalKg, totalTon: totalKg / 1000, totalBars: totalBars };
  }

  /* 3. طوب */
  function blocks(o) {
    var L = num(o.wallLength), H = num(o.wallHeight);
    var bl = num(o.blockL), bh = num(o.blockH), bt = num(o.blockT); // سم
    var joint = orDefault(o.joint, 1);   // سم
    var dryFactor = orDefault(o.dryFactor, 1.33);

    var area = L * H;
    var effArea = ((bl + joint) * (bh + joint)) / 10000;  // م² للطوبة مع اللحمة
    var countExact = effArea > 0 ? area / effArea : 0;
    var count = Math.ceil(countExact - 1e-9);
    var wallVol = area * (bt / 100);
    var blockVol = countExact * ((bl * bh * bt) / 1000000);
    var mortar = Math.max(0, wallVol - blockVol);
    return {
      wallLength: L, wallHeight: H, area: area,
      blockL: bl, blockH: bh, blockT: bt, joint: joint, dryFactor: dryFactor,
      effArea: effArea, countExact: countExact, count: count,
      wallVol: wallVol, blockVol: blockVol,
      mortar: mortar, dryMortar: mortar * dryFactor,
      perM2: effArea > 0 ? 1 / effArea : 0
    };
  }

  /* 4. محارة */
  function plaster(o) {
    var A = num(o.area), t = num(o.thickness); // سم
    var dryFactor = orDefault(o.dryFactor, 1.33);
    var c = num(o.cement), s = num(o.sand);
    var parts = c + s;
    var wet = A * (t / 100);
    var dry = wet * dryFactor;
    var cementVol = parts > 0 ? dry * c / parts : 0;
    var sandVol = parts > 0 ? dry * s / parts : 0;
    var bags = cementVol / CONST.bagVolume;
    return {
      area: A, thickness: t, dryFactor: dryFactor, ratio: [c, s],
      wet: wet, dry: dry, cementVol: cementVol, sandVol: sandVol,
      bags: bags, bagsUp: Math.ceil(bags - 1e-9),
      cementKg: bags * CONST.bagWeight,
      cementKgUp: Math.ceil(bags - 1e-9) * CONST.bagWeight
    };
  }

  /* 5. دهان */
  function paint(o) {
    var A = num(o.area), coats = num(o.coats);
    var coverage = orDefault(o.coverage, 10);
    var litres = coverage > 0 ? (A * coats) / coverage : 0;
    return {
      area: A, coats: coats, coverage: coverage,
      coatsArea: A * coats,
      litres: litres, litresUp: Math.ceil(litres - 1e-9)
    };
  }

  /* 6. سيراميك */
  function tiles(o) {
    var A = num(o.area), w = num(o.tileW), h = num(o.tileH);
    var wastage = orDefault(o.wastage, 10);
    var tileArea = (w * h) / 10000;  // م²
    var exact = tileArea > 0 ? A / tileArea : 0;
    var withWaste = exact * (1 + wastage / 100);
    var count = Math.ceil(withWaste - 1e-9);
    return {
      area: A, tileW: w, tileH: h, wastage: wastage,
      tileArea: tileArea, perM2: tileArea > 0 ? 1 / tileArea : 0,
      exact: exact, withWaste: withWaste, count: count,
      orderArea: count * tileArea
    };
  }

  global.MIQYAS_CALC = {
    CONST: CONST,
    num: num,
    concrete: concrete,
    rebar: rebar,
    rebarRow: rebarRow,
    blocks: blocks,
    plaster: plaster,
    paint: paint,
    tiles: tiles
  };
}(typeof window !== 'undefined' ? window : globalThis));
