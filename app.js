/* مقياس — ربط الحاسبات بالصفحة، الحفظ المحلي، وتقرير الطباعة. */
(function () {
  'use strict';

  var C = window.MIQYAS_CALC;
  var KEY = 'miqyas.v1';
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var el = $(id); return el ? el.value : ''; };

  /* ---------- تنسيق الأرقام ---------- */
  function nf(x, d) {
    if (!isFinite(x)) x = 0;
    return x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function n2(x) { return nf(x, 2); }
  function n3(x) { return nf(x, 3); }
  function ni(x) { return nf(x, 0); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function positive(list) {
    return list.every(function (v) { return C.num(v) > 0; });
  }

  /* ---------- قراءة نسب الخلط ---------- */
  function mixParts(selectId, customIds) {
    var v = val(selectId);
    if (v === 'custom') {
      return [C.num(val(customIds[0])), C.num(val(customIds[1])), C.num(val(customIds[2]))];
    }
    return v.split(':').map(function (x) { return C.num(x); });
  }

  /* ---------- نماذج الحساب ---------- */
  function modelConcrete() {
    var L = val('cx-len'), W = val('cx-wid'), T = val('cx-thk');
    var mix = mixParts('cx-mix', ['cx-c', 'cx-s', 'cx-a']);
    var r = C.concrete({ length: L, width: W, thickness: T, dryFactor: val('cx-dry'), cement: mix[0], sand: mix[1], agg: mix[2] });
    var m = {
      id: 'concrete', num: '01', title: 'خرسانة',
      ready: positive([L, W, T]) && r.parts > 0,
      empty: 'أدخل الطول والعرض والسُمك لعرض النتيجة.',
      headline: { label: 'حجم الخرسانة الصافي', value: n2(r.volume), unit: 'م³' },
      inputs: [
        { label: 'الطول', value: n2(r.length) + ' م' },
        { label: 'العرض', value: n2(r.width) + ' م' },
        { label: 'السُمك', value: n2(r.thickness) + ' م' },
        { label: 'الخلطة', value: r.ratio.join(':') },
        { label: 'معامل الحجم الجاف', value: n2(r.dryFactor) }
      ],
      lines: [
        { k: 'الحجم الصافي', v: n2(r.volume), unit: 'م³', math: n2(r.length) + ' × ' + n2(r.width) + ' × ' + n2(r.thickness) },
        { k: 'الحجم الجاف للمواد', v: n2(r.dry), unit: 'م³', math: n2(r.volume) + ' × ' + n2(r.dryFactor) },
        { k: 'حجم الأسمنت', v: n3(r.cementVol), unit: 'م³', math: n2(r.dry) + ' × ' + r.ratio[0] + ' ÷ ' + r.parts },
        { k: 'عدد شكاير الأسمنت', v: n2(r.bags), unit: 'كيس', math: n3(r.cementVol) + ' ÷ 0.0347' },
        { k: 'وزن الأسمنت', v: ni(r.cementKg), unit: 'كجم', math: n2(r.bags) + ' × 50' },
        { k: 'حجم الرمل', v: n2(r.sandVol), unit: 'م³', math: n2(r.dry) + ' × ' + r.ratio[1] + ' ÷ ' + r.parts },
        { k: 'حجم الزلط', v: n2(r.aggVol), unit: 'م³', math: n2(r.dry) + ' × ' + r.ratio[2] + ' ÷ ' + r.parts }
      ],
      callout: 'اطلب ' + ni(r.bagsUp) + ' كيس أسمنت (' + ni(r.cementKgUp) + ' كجم)، و' + n2(r.sandVol) + ' م³ رمل، و' + n2(r.aggVol) + ' م³ زلط.'
    };
    return m;
  }

  function modelRebar() {
    var rows = rebarRows.filter(function (r) {
      return C.num(r.dia) > 0 && C.num(r.length) > 0 && C.num(r.count) > 0;
    });
    var r = C.rebar(rows);
    var lines = [];
    r.rows.forEach(function (x) {
      lines.push({ k: 'وزن المتر — قطر ' + ni(x.dia) + ' مم', v: n3(x.perMeter), unit: 'كجم/م', math: ni(x.dia) + '² ÷ 162' });
      lines.push({ k: 'وزن السيخ — طول ' + n2(x.length) + ' م', v: n3(x.perBar), unit: 'كجم', math: n3(x.perMeter) + ' × ' + n2(x.length) });
      lines.push({ k: 'إجمالي ' + ni(x.count) + ' سيخ', v: n2(x.total), unit: 'كجم', math: n3(x.perBar) + ' × ' + ni(x.count) });
    });
    return {
      id: 'rebar', num: '02', title: 'حديد تسليح',
      ready: rows.length > 0,
      empty: 'أدخل القطر والطول والعدد في صف واحد على الأقل.',
      headline: { label: 'الوزن الكلي', value: n3(r.totalTon), unit: 'طن' },
      inputs: rows.map(function (x) {
        return { label: 'قطر ' + ni(x.dia) + ' مم', value: n2(x.length) + ' م × ' + ni(x.count) + ' سيخ' };
      }),
      lines: lines,
      callout: r.rows.length
        ? 'الإجمالي ' + n2(r.totalKg) + ' كجم = ' + n3(r.totalTon) + ' طن، لعدد ' + ni(r.totalBars) + ' سيخ.'
        : ''
    };
  }

  function modelBlocks() {
    var L = val('bk-len'), H = val('bk-hgt');
    var bl = val('bk-bl'), bh = val('bk-bh'), bt = val('bk-bt');
    var r = C.blocks({
      wallLength: L, wallHeight: H,
      blockL: bl, blockH: bh, blockT: bt,
      joint: val('bk-joint'), dryFactor: val('bk-dry')
    });
    return {
      id: 'blocks', num: '03', title: 'طوب',
      ready: positive([L, H, bl, bh, bt]),
      empty: 'أدخل أبعاد الجدار ومقاس الطوبة لعرض النتيجة.',
      headline: { label: 'عدد الطوب المطلوب', value: ni(r.count), unit: 'طوبة' },
      inputs: [
        { label: 'الجدار', value: n2(r.wallLength) + ' × ' + n2(r.wallHeight) + ' م' },
        { label: 'الطوبة', value: ni(r.blockL) + '×' + ni(r.blockH) + '×' + ni(r.blockT) + ' سم' },
        { label: 'سُمك اللحمة', value: n2(r.joint) + ' سم' },
        { label: 'معامل المونة الجافة', value: n2(r.dryFactor) }
      ],
      lines: [
        { k: 'مساحة الجدار', v: n2(r.area), unit: 'م²', math: n2(r.wallLength) + ' × ' + n2(r.wallHeight) },
        { k: 'مساحة الطوبة مع اللحمة', v: nf(r.effArea, 4), unit: 'م²', math: '(' + ni(r.blockL) + '+' + n2(r.joint) + ') × (' + ni(r.blockH) + '+' + n2(r.joint) + ') ÷ 10,000' },
        { k: 'العدد النظري', v: n2(r.countExact), unit: 'طوبة', math: n2(r.area) + ' ÷ ' + nf(r.effArea, 4) },
        { k: 'العدد بالجبر', v: ni(r.count), unit: 'طوبة', math: n2(r.countExact) + ' → أقرب عدد صحيح أعلى' },
        { k: 'حجم الجدار', v: n3(r.wallVol), unit: 'م³', math: n2(r.area) + ' × ' + n2(r.blockT / 100) },
        { k: 'حجم الطوب', v: n3(r.blockVol), unit: 'م³', math: n2(r.countExact) + ' × ' + nf((r.blockL * r.blockH * r.blockT) / 1000000, 4) },
        { k: 'حجم المونة', v: n3(r.mortar), unit: 'م³', math: n3(r.wallVol) + ' − ' + n3(r.blockVol) },
        { k: 'المونة الجافة', v: n3(r.dryMortar), unit: 'م³', math: n3(r.mortar) + ' × ' + n2(r.dryFactor) }
      ],
      callout: 'اطلب ' + ni(r.count) + ' طوبة، ومعاها ' + n3(r.mortar) + ' م³ مونة رطبة.'
    };
  }

  function modelPlaster() {
    var A = val('pl-area'), T = val('pl-thk');
    var mix = mixParts('pl-mix', ['pl-c', 'pl-s', null]);
    var r = C.plaster({
      area: A, thickness: T, dryFactor: val('pl-dry'),
      cement: mix[0], sand: mix[1]
    });
    return {
      id: 'plaster', num: '04', title: 'محارة',
      ready: positive([A, T]) && (r.ratio[0] + r.ratio[1]) > 0,
      empty: 'أدخل مساحة المحارة والسُمك لعرض النتيجة.',
      headline: { label: 'عدد شكاير الأسمنت', value: ni(r.bagsUp), unit: 'كيس' },
      inputs: [
        { label: 'المساحة', value: n2(r.area) + ' م²' },
        { label: 'السُمك', value: n2(r.thickness) + ' سم' },
        { label: 'المونة', value: r.ratio.join(':') },
        { label: 'معامل الحجم الجاف', value: n2(r.dryFactor) }
      ],
      lines: [
        { k: 'حجم المونة الرطب', v: n3(r.wet), unit: 'م³', math: n2(r.area) + ' × ' + n2(r.thickness) + ' ÷ 100' },
        { k: 'الحجم الجاف', v: n3(r.dry), unit: 'م³', math: n3(r.wet) + ' × ' + n2(r.dryFactor) },
        { k: 'حجم الأسمنت', v: nf(r.cementVol, 4), unit: 'م³', math: n3(r.dry) + ' × ' + r.ratio[0] + ' ÷ ' + (r.ratio[0] + r.ratio[1]) },
        { k: 'شكاير الأسمنت', v: n2(r.bags), unit: 'كيس', math: nf(r.cementVol, 4) + ' ÷ 0.0347' },
        { k: 'وزن الأسمنت', v: ni(r.cementKg), unit: 'كجم', math: n2(r.bags) + ' × 50' },
        { k: 'حجم الرمل', v: n3(r.sandVol), unit: 'م³', math: n3(r.dry) + ' × ' + r.ratio[1] + ' ÷ ' + (r.ratio[0] + r.ratio[1]) }
      ],
      callout: 'اطلب ' + ni(r.bagsUp) + ' كيس أسمنت (' + ni(r.cementKgUp) + ' كجم) و' + n3(r.sandVol) + ' م³ رمل.'
    };
  }

  function modelPaint() {
    var A = val('pt-area'), K = val('pt-coats'), COV = val('pt-cov');
    var r = C.paint({ area: A, coats: K, coverage: COV });
    return {
      id: 'paint', num: '05', title: 'دهان',
      ready: positive([A, K]),
      empty: 'أدخل مساحة الدهان وعدد الأوجه لعرض النتيجة.',
      headline: { label: 'كمية الدهان', value: n2(r.litres), unit: 'لتر' },
      inputs: [
        { label: 'المساحة', value: n2(r.area) + ' م²' },
        { label: 'عدد الأوجه', value: ni(r.coats) },
        { label: 'تغطية اللتر', value: n2(r.coverage) + ' م²/لتر' }
      ],
      lines: [
        { k: 'مساحة الأوجه', v: n2(r.coatsArea), unit: 'م²', math: n2(r.area) + ' × ' + ni(r.coats) },
        { k: 'اللترات المطلوبة', v: n2(r.litres), unit: 'لتر', math: n2(r.coatsArea) + ' ÷ ' + n2(r.coverage) },
        { k: 'بالجبر', v: ni(r.litresUp), unit: 'لتر', math: n2(r.litres) + ' → أقرب لتر كامل' }
      ],
      callout: 'اطلب ' + ni(r.litresUp) + ' لتر دهان (تغطية ' + n2(r.coverage) + ' م²/لتر × ' + ni(r.coats) + ' وجه).'
    };
  }

  function modelTiles() {
    var A = val('tl-area'), W = val('tl-w'), H = val('tl-h');
    var r = C.tiles({ area: A, tileW: W, tileH: H, wastage: val('tl-waste') });
    return {
      id: 'tiles', num: '06', title: 'سيراميك',
      ready: positive([A, W, H]),
      empty: 'أدخل المساحة ومقاس البلاطة لعرض النتيجة.',
      headline: { label: 'عدد البلاطات المطلوب', value: ni(r.count), unit: 'بلاطة' },
      inputs: [
        { label: 'المساحة', value: n2(r.area) + ' م²' },
        { label: 'مقاس البلاطة', value: ni(r.tileW) + '×' + ni(r.tileH) + ' سم' },
        { label: 'الهالك', value: n2(r.wastage) + '%' }
      ],
      lines: [
        { k: 'مساحة البلاطة', v: nf(r.tileArea, 4), unit: 'م²', math: ni(r.tileW) + ' × ' + ni(r.tileH) + ' ÷ 10,000' },
        { k: 'عدد البلاطات في المتر', v: n2(r.perM2), unit: 'بلاطة/م²', math: '1 ÷ ' + nf(r.tileArea, 4) },
        { k: 'العدد النظري', v: n2(r.exact), unit: 'بلاطة', math: n2(r.area) + ' ÷ ' + nf(r.tileArea, 4) },
        { k: 'بعد إضافة الهالك', v: n2(r.withWaste), unit: 'بلاطة', math: n2(r.exact) + ' × (1 + ' + n2(r.wastage) + '÷100)' },
        { k: 'العدد بالجبر', v: ni(r.count), unit: 'بلاطة', math: n2(r.withWaste) + ' → أقرب عدد صحيح أعلى' },
        { k: 'المساحة المطلوبة', v: n2(r.orderArea), unit: 'م²', math: ni(r.count) + ' × ' + nf(r.tileArea, 4) }
      ],
      callout: 'اطلب ' + ni(r.count) + ' بلاطة، تغطي ' + n2(r.orderArea) + ' م² بهامش الهالك.'
    };
  }

  var BUILDERS = [modelConcrete, modelRebar, modelBlocks, modelPlaster, modelPaint, modelTiles];
  var OUT = { concrete: 'cx-out', rebar: 'rb-out', blocks: 'bk-out', plaster: 'pl-out', paint: 'pt-out', tiles: 'tl-out' };

  /* ---------- الرسم على الشاشة ---------- */
  function renderOut(m) {
    var el = $(OUT[m.id]);
    if (!el) return;
    if (!m.ready) {
      el.innerHTML = '<div class="out__empty"><span class="out__emptyMark">؟</span><p>' + m.empty + '</p></div>';
      return;
    }
    var h = '<div class="out__head"><span class="out__label">' + m.headline.label + '</span>' +
      '<span class="out__value">' + m.headline.value + '<em>' + m.headline.unit + '</em></span></div>';
    h += '<ul class="out__list">';
    m.lines.forEach(function (l) {
      h += '<li class="out__row"><span class="out__k">' + l.k + '</span>' +
        '<span class="out__v">' + l.v + (l.unit ? ' <em>' + l.unit + '</em>' : '') + '</span>' +
        '<span class="out__f"><bdi dir="ltr">' + l.math + '</bdi></span></li>';
    });
    h += '</ul>';
    if (m.callout) h += '<p class="out__callout">' + m.callout + '</p>';
    el.innerHTML = h;
  }

  function renderReport(models) {
    var body = $('reportBody');
    if (!body) return;
    var html = '';
    models.forEach(function (m) {
      if (!m.ready) return;
      html += '<section class="rep-sec">';
      html += '<h3 class="rep-sec__h"><span>' + m.num + '</span>' + m.title + '</h3>';
      html += '<p class="rep-sec__in">' + m.inputs.map(function (i) {
        return '<span>' + i.label + ': <b><bdi dir="ltr">' + i.value + '</bdi></b></span>';
      }).join('') + '</p>';
      html += '<table class="rep-table"><thead><tr><th>البند</th><th>القيمة</th><th>المعادلة</th></tr></thead><tbody>';
      html += '<tr class="rep-table__hl"><td>' + m.headline.label + '</td><td><b>' + m.headline.value + ' ' + m.headline.unit + '</b></td><td></td></tr>';
      m.lines.forEach(function (l) {
        html += '<tr><td>' + l.k + '</td><td>' + l.v + ' ' + (l.unit || '') + '</td><td class="rep-table__fx"><bdi dir="ltr">' + l.math + '</bdi></td></tr>';
      });
      html += '</tbody></table></section>';
    });
    if (!html) html = '<p class="rep-empty">لا توجد بيانات بعد. املأ حاسبة واحدة على الأقل قبل الطباعة.</p>';
    body.innerHTML = html;

    var name = val('projectName').trim();
    $('rep-project').textContent = name || 'بدون اسم';
    var d = val('projectDate');
    $('rep-date').textContent = d ? d.split('-').reverse().join('/') : '—';
  }

  /* ---------- الحالة ---------- */
  var rebarRows = [];

  function readRebarRows() {
    rebarRows = [];
    var body = $('rb-body');
    if (!body) return;
    Array.prototype.forEach.call(body.querySelectorAll('tr'), function (tr) {
      rebarRows.push({
        dia: tr.querySelector('.rb-dia').value,
        length: tr.querySelector('.rb-len').value,
        count: tr.querySelector('.rb-cnt').value
      });
    });
  }

  function addRebarRow(data) {
    var body = $('rb-body');
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td><input class="rb-dia" type="number" min="0" step="1" inputmode="numeric" placeholder="16" aria-label="القطر بالمليمتر"></td>' +
      '<td><input class="rb-len" type="number" min="0" step="0.1" inputmode="decimal" placeholder="12" aria-label="طول السيخ بالمتر"></td>' +
      '<td><input class="rb-cnt" type="number" min="0" step="1" inputmode="numeric" placeholder="50" aria-label="عدد الأسياخ"></td>' +
      '<td><button class="rowx" type="button" aria-label="حذف الصف">×</button></td>';
    if (data) {
      tr.querySelector('.rb-dia').value = data.dia || '';
      tr.querySelector('.rb-len').value = data.length || '';
      tr.querySelector('.rb-cnt').value = data.count || '';
    }
    body.appendChild(tr);
    tr.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('input', function () { readRebarRows(); update(); });
    });
    tr.querySelector('.rowx').addEventListener('click', function () {
      if (body.querySelectorAll('tr').length === 1) {
        tr.querySelectorAll('input').forEach(function (i) { i.value = ''; });
      } else {
        tr.remove();
      }
      readRebarRows(); update();
    });
  }

  function update() {
    var models = BUILDERS.map(function (f) { return f(); });
    models.forEach(renderOut);
    renderReport(models);
    save();
  }

  /* ---------- الحفظ ---------- */
  function save() {
    var data = {};
    document.querySelectorAll('[data-store]').forEach(function (el) { data[el.id] = el.value; });
    data.__rebar = rebarRows;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* التخزين قد يكون مغلقًا */ }
  }

  function load() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  /* ---------- أمثلة محسوبة مسبقًا ---------- */
  var EXAMPLES = {
    concrete: function () {
      $('cx-len').value = '5'; $('cx-wid').value = '4'; $('cx-thk').value = '0.2';
      $('cx-mix').value = '1:2:4'; $('cx-dry').value = '1.54';
    },
    rebar: function () {
      var body = $('rb-body');
      body.innerHTML = '';
      addRebarRow({ dia: '16', length: '12', count: '50' });
    },
    blocks: function () {
      $('bk-len').value = '5'; $('bk-hgt').value = '4';
      $('bk-bl').value = '40'; $('bk-bh').value = '20'; $('bk-bt').value = '20';
      $('bk-joint').value = '1'; $('bk-dry').value = '1.33';
    },
    plaster: function () {
      $('pl-area').value = '30'; $('pl-thk').value = '1.5';
      $('pl-mix').value = '1:4'; $('pl-dry').value = '1.33';
    },
    paint: function () {
      $('pt-area').value = '120'; $('pt-coats').value = '2'; $('pt-cov').value = '10';
    },
    tiles: function () {
      $('tl-area').value = '25'; $('tl-w').value = '60'; $('tl-h').value = '60'; $('tl-waste').value = '10';
    }
  };

  function syncCustoms() {
    var cm = $('cx-mix'), cc = $('cx-custom');
    if (cm && cc) cc.hidden = cm.value !== 'custom';
    var pm = $('pl-mix'), pc = $('pl-custom');
    if (pm && pc) pc.hidden = pm.value !== 'custom';
  }

  /* ---------- التهيئة ---------- */
  function init() {
    var stored = load();
    if (stored) {
      Object.keys(stored).forEach(function (k) {
        if (k === '__rebar') return;
        var el = $(k);
        if (el) el.value = stored[k];
      });
    }
    if (!val('projectDate')) {
      var d = new Date();
      $('projectDate').value = d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    addRebarRow();  // صف فارغ مبدئي
    var body = $('rb-body');
    body.innerHTML = '';
    if (stored && Array.isArray(stored.__rebar) && stored.__rebar.length) {
      stored.__rebar.forEach(function (r) { addRebarRow(r); });
    } else {
      addRebarRow();
    }

    document.querySelectorAll('[data-store]').forEach(function (el) {
      el.addEventListener('input', function () { syncCustoms(); update(); });
      el.addEventListener('change', function () { syncCustoms(); update(); });
    });

    $('rb-add').addEventListener('click', function () {
      addRebarRow(); readRebarRows(); update();
    });

    document.querySelectorAll('[data-example]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        EXAMPLES[btn.getAttribute('data-example')]();
        syncCustoms();
        readRebarRows();
        update();
      });
    });

    $('printBtn').addEventListener('click', function () {
      update();
      window.print();
    });

    $('resetBtn').addEventListener('click', function () {
      if (!window.confirm('هل تمسح كل البيانات المدخلة؟')) return;
      try { localStorage.removeItem(KEY); } catch (e) { /* لا شيء */ }
      document.querySelectorAll('[data-store]').forEach(function (el) {
        if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else if (el.type === 'number' && el.defaultValue) el.value = el.defaultValue;
        else el.value = '';
      });
      $('projectName').value = '';
      var d = new Date();
      $('projectDate').value = d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      $('rb-body').innerHTML = '';
      addRebarRow();
      syncCustoms();
      readRebarRows();
      update();
    });

    window.addEventListener('beforeprint', function () {
      renderReport(BUILDERS.map(function (f) { return f(); }));
    });

    syncCustoms();
    readRebarRows();
    update();

    var y = $('year');
    if (y) y.textContent = new Date().getFullYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
