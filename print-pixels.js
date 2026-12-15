(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (cn, en) => zh ? cn : en;
  const frame = byId('px-frame');
  const zoom = byId('px-zoom');
  const pixels = [byId('px-width'), byId('px-height')];
  const panel = byId('px-inputs');
  // 用 0.1 mm 作单位，缩放存百分数。比较时保持整数，避免 200 PPI 被显示成 199。
  const frames = new Map([
    ['90x120', [900, 1200]], ['4x6', [1016, 1524]],
    ['5x7', [1270, 1778]], ['8x10', [2032, 2540]]
  ]);

  function update() {
    const percent = Number(zoom.value);
    const caption = (percent / 100).toFixed(2) + '×';
    byId('px-magnification').textContent = caption;
    zoom.setAttribute('aria-valuetext', caption);
    for (const input of pixels) {
      const valid = /^\d+$/.test(input.value) && input.validity.valid;
      input.setAttribute('aria-invalid', String(!valid));
    }
    const invalid = pixels.some(el => el.getAttribute('aria-invalid') === 'true');
    byId('px-error').hidden = !invalid;
    byId('px-result').hidden = invalid;
    if (invalid) return;

    const [wide, high] = pixels.map(input => Number(input.value));
    const [short, long] = frames.get(frame.value);
    const [w, h] = byId('px-landscape').checked ? [long, short] : [short, long];
    const goal = byId('px-300').checked ? 300 : 200;
    const ppi = Math.floor(Math.min(wide * 25400 / (w * percent), high * 25400 / (h * percent)));
    const minWidth = Math.ceil(w * percent * goal / 25400);
    const minHeight = Math.ceil(h * percent * goal / 25400);
    const limit = Math.floor(Math.min(wide * 25400 / (w * goal), high * 25400 / (h * goal)));
    const maxZoom = (Math.min(limit, 500) / 100).toFixed(2) + '×';
    const over = Math.max(minWidth, minHeight) > 4096;

    byId('px-density').textContent = ppi === 0 ? '<1 PPI' : ppi + ' PPI';
    byId('px-needed').textContent = minWidth + ' × ' + minHeight + ' px';
    const reached = percent <= limit;
    byId('px-result').classList.toggle('shortfall', !reached);
    byId('px-verdict').textContent = reached
      ? t('达到目标', 'On target')
      : t('低于目标', 'Below target');
    let message;
    if (limit < 100) {
      message = t('这张图在 1× 铺满时也达不到目标。缩小成品尺寸，或选用像素更多的图片。',
        'Even 1× Fill falls short. Choose a smaller print or an image with more pixels.');
    } else if (!reached) {
      message = t('保留当前尺寸时，把放大倍数降到 ' + maxZoom + ' 或更低。',
        'For this size, reduce zoom to ' + maxZoom + ' or less.');
    } else {
      message = t('按当前尺寸，放大至 ' + maxZoom + ' 仍可达到目标。',
        'At this print size, you can zoom up to ' + maxZoom + ' and still meet the target.');
    }
    if (over) message += t(' 当前要求超过工作副本的 4096 px 长边上限，不能只靠换原图解决。',
      ' The current requirement exceeds the 4096 px working limit. A larger original alone will not help.');
    byId('px-advice').textContent = message;
  }

  // 仅识别内部链接的单个已知框型，不从 URL 读取照片尺寸，不传送输入。
  const chosen = new URLSearchParams(location.search).getAll('frame');
  if (chosen.length === 1 && frames.has(chosen[0])) {
    frame.value = chosen[0];
    if (frame.value !== '90x120') {
      zoom.value = '100';
      if (frame.value === '4x6') {
        pixels[0].value = '900';
        pixels[1].value = '1200';
      }
    }
  }
  panel.addEventListener('input', update);
  panel.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
  panel.hidden = false;
  byId('px-status').hidden = false;
})();
