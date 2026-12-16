(() => {
  'use strict';
  const root = document.getElementById('trim-grid');
  const el = id => root.querySelector('#grid-' + id);
  const zh = document.documentElement.lang === 'zh-Hans';
  const t = (cn, en) => zh ? cn : en;
  const fields = ['width', 'height', 'usable-w', 'usable-h', 'gap'].map(el);
  const minimum = [50, 50, 1, 1, 0];
  // 统一为十分之一毫米整数。只在相邻成品之间留缝，奇数余量居中后可有 0.05 mm。
  function parse(input, i) {
    const raw = input.value.trim();
    const parts = /^([0-9]{1,3})(?:[.,]([0-9]))?$/.exec(raw);
    const value = parts ? Number(parts[1]) * 10 + Number(parts[2] || 0) : NaN;
    if (value >= minimum[i] && value <= 3500) {
      input.removeAttribute('aria-invalid');
      return value;
    }
    input.setAttribute('aria-invalid', 'true');
    return NaN;
  }

  function layout(w, h, x, y, gap) {
    const count = (length, side) => Math.floor((length + gap) / (side + gap));
    const cols = count(x, w), rows = count(y, h);
    const margin = (length, side, n) => (length - n * side - (n - 1) * gap) / 20;
    return {w, h, cols, rows, total: cols * rows,
      left: cols ? margin(x, w, cols) : null, top: rows ? margin(y, h, rows) : null};
  }

  function detail(a, id, best, x, y) {
    const line = el(id);
    line.classList.toggle('preferred', !!best && a.total === best);
    const size = a.w / 10 + ' × ' + a.h / 10 + ' mm';
    line.querySelector('strong').textContent = size + ' · ' + a.total + t(' 张', a.total === 1 ? ' print' : ' prints');
    const short = [];
    if (!a.cols) short.push(t('宽度差 ', 'width short by ') + (a.w - x) / 10 + ' mm');
    if (!a.rows) short.push(t('高度差 ', 'height short by ') + (a.h - y) / 10 + ' mm');
    line.querySelector('span').textContent = a.total ?
      t(a.cols + ' 列 × ' + a.rows + ' 行。左右各 ' + a.left + ' mm，上下各 ' + a.top + ' mm。',
        a.cols + ' across × ' + a.rows + ' down. Left/right ' + a.left + ' mm each; top/bottom ' + a.top + ' mm each.') :
      short.join(t('，', '; '));
  }

  function refresh() {
    const values = fields.map(parse);
    const invalid = values.findIndex(Number.isNaN);
    const error = el('error');
    el('output').hidden = invalid !== -1;
    error.hidden = invalid === -1;
    el('store').hidden = true;
    if (invalid !== -1) {
      const label = fields[invalid].labels[0].textContent.trim();
      error.textContent = label + t('：请输入 ', ': enter ') + minimum[invalid] / 10 +
        t(' 至 350 mm，最多一位小数。', ' to 350 mm, up to one decimal place.');
      el('headline').textContent = '';
      for (const node of root.querySelectorAll('.grid-option strong, .grid-option span')) node.textContent = '';
      return;
    }
    error.textContent = '';
    const [w, h, x, y, gap] = values;
    const a = layout(w, h, x, y, gap), b = layout(h, w, x, y, gap);
    const best = Math.max(a.total, b.total);
    const choice = !best ? t('两种方向都放不下，请核对可用区或换纸。', 'Neither fits. Check the usable area or change paper.') :
      a.total === b.total ? t('两种方向张数相同', 'Both orientations fit equally many') :
      a.total > b.total ? t('原方向排得更多', 'As entered fits more') : t('全转 90° 排得更多', 'Rotate all 90° for more');
    el('headline').textContent = best ? best + t(' 张 · ', best === 1 ? ' print · ' : ' prints · ') + choice : choice;
    detail(a, 'normal', best, x, y);
    detail(b, 'turned', best, x, y);
    el('store').hidden = !best;
  }

  for (const input of fields) input.addEventListener('input', refresh);
  for (const button of root.querySelectorAll('[data-area]')) {
    button.addEventListener('click', () => {
      const [x, y] = button.dataset.area.split(' ');
      el('usable-w').value = x;
      el('usable-h').value = y;
      refresh();
    });
  }
  window.addEventListener('pageshow', refresh);
  refresh();
  el('tool').hidden = false;
})();

// 只估计双联试样的用纸，不读取或更改上方自定义网格。
(() => {
  const count = document.querySelector('#pair-count');
  if (!count) return;
  const estimate = document.querySelector('#pair-estimate');
  const zh = document.documentElement.lang === 'zh-Hans';
  function update() {
    const raw = count.value.trim().normalize('NFKC');
    if (!/^[0-9]{1,4}$/.test(raw) || Number(raw) < 1) {
      count.setAttribute('aria-invalid', 'true');
      estimate.textContent = zh ? '请输入 1 至 9999 的整数。' : 'Enter a whole number from 1 to 9999.';
      return;
    }
    count.removeAttribute('aria-invalid');
    const pages = Math.ceil(Number(raw) / 2);
    const spare = Number(raw) % 2;
    estimate.textContent = zh
      ? '双联需 ' + pages + ' 张纸' + (spare ? '，末页空 1 格' : '，无空格')
      : pages + (pages === 1 ? ' sheet' : ' sheets') + ' at 2 per sheet' + (spare ? ' · 1 empty slot' : ' · no empty slots');
  }
  count.addEventListener('input', update);
  window.addEventListener('pageshow', update);
  update();
  count.closest('.pair-batch').hidden = false;
})();
