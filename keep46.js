(() => {
  const zh = document.documentElement.lang === 'zh-Hans';
  const el = id => document.getElementById('keep-' + id);
  const fields = [el('w'), el('h')];
  const presets = document.querySelectorAll('[data-ratio]');
  const units = document.querySelectorAll('[data-unit]');
  let mm = true;

  // 极小差值不能显示成零，接近半幅时也不能把保留范围舍入成一条线。
  function fmt(x, digits = 2) {
    const near = Math.round(x * 2) / 2;
    if (x !== near && Math.abs(x - near) < 10 ** -digits) digits = 7;
    return String(Number(x.toFixed(digits)));
  }
  function length(inches) {
    return mm ? fmt(inches * 25.4) + ' mm' : fmt(inches, 3) + ' in';
  }
  function compare(id, w, h, a, b) {
    const box = el(id);
    const text = (name, value) => { box.querySelector('.' + name).textContent = value; };
    // 交叉乘积判断比例及方向。差值先相减再除，避免同比分辨率误报裁切。
    const x = w * b, y = h * a, wide = x > y;
    const diff = Math.abs(x - y);
    const gap = diff / (2 * (wide ? w : h));
    const crop = diff / (2 * (wide ? h : w));
    const pct = 50 * diff / Math.max(x, y);
    const sides = zh ? '左右各 ' : 'left & right, each ';
    const ends = zh ? '上下各 ' : 'top & bottom, each ';
    const axis = wide ? (zh ? '宽' : 'width') : (zh ? '高' : 'height');
    text('size', length(a) + ' × ' + length(b));
    text('gap', diff ? (wide ? ends : sides) + length(gap) : (zh ? '无白边' : 'No borders'));
    text('crop', diff ? (wide ? sides : ends) + length(crop) : (zh ? '不裁切' : 'No crop'));
    const range = fmt(pct) + '% – ' + fmt(100 - pct) + '%';
    text('range', !diff ? (zh ? '保留全图' : 'Full image') : zh
      ? '原图' + axis + '度每侧裁掉 ' + fmt(pct) + '%，保留 ' + range
      : 'Lose ' + fmt(pct) + '% of the original ' + axis + ' per side. Keep ' + range + '.');
    box.style.setProperty('--x', (wide ? 0 : pct) + '%');
    box.style.setProperty('--y', (wide ? pct : 0) + '%');
  }
  function update() {
    const [w, h] = fields.map(input => {
      if (/^[1-9][0-9]{0,5}$/.test(input.value)) {
        input.removeAttribute('aria-invalid');
        return Number(input.value);
      }
      input.setAttribute('aria-invalid', 'true');
      return 0;
    });
    for (const btn of presets) btn.setAttribute('aria-pressed', btn.dataset.ratio === w + ':' + h);
    for (const btn of units) btn.setAttribute('aria-pressed', (btn.dataset.unit === 'mm') === mm);
    const valid = !!(w && h);
    el('error').hidden = valid;
    el('result').hidden = el('store').hidden = !valid;
    el('choice').textContent = '';
    if (!valid) {
      for (const span of el('result').querySelectorAll('span')) span.textContent = '';
      return;
    }
    compare('tall', w, h, 4, 6);
    compare('wide', w, h, 6, 4);
    const best = w === h ? (zh ? '横竖留白面积相同' : 'Either orientation uses the same area')
      : w > h ? (zh ? '建议横向 6×4' : 'Choose landscape 6×4') : (zh ? '建议竖向 4×6' : 'Choose portrait 4×6');
    el('choice').textContent = best + (zh ? '，选完整保留全图。' : '. Use Fit to keep everyone in frame.');
  }
  for (const field of fields) field.addEventListener('input', update);
  for (const btn of presets) btn.addEventListener('click', () => {
    [fields[0].value, fields[1].value] = btn.dataset.ratio.split(':');
    update();
  });
  for (const btn of units) btn.addEventListener('click', () => {
    mm = btn.dataset.unit === 'mm';
    update();
  });
  window.addEventListener('pageshow', update);
  update();
  el('tool').hidden = false;
})();
