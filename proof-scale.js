(() => {
  'use strict';
  const el = id => document.getElementById('proof-' + id);
  const t = (zh, en) => document.documentElement.lang.startsWith('zh') ? zh : en;
  const sample = el('sample'), paper = el('paper'), result = el('result');
  const x = el('width'), y = el('height'), overlap = el('overlap'), step = el('step');
  const query = new URLSearchParams(location.search);
  const isSample = key => Array.from(sample.options).some(o => o.value === key);
  if (isSample(query.get('sample'))) sample.value = query.get('sample');
  if (query.get('paper') === 'letter') paper.value = 'letter';
  let nominal, joined, revision = 0;

  function setup() {
    const key = sample.value, single = key === 'ruler' || key === 'frame';
    paper.disabled = key === 'ruler';
    if (paper.disabled) paper.value = 'a4';
    const letter = paper.value === 'letter';
    // Letter 的纸样方框跨 A1 和 B1，不能当作单页标尺。
    joined = ['poster', 'body'].includes(key) || (key === 'square' && letter);
    const marks = {
      a1: [letter ? [191.9, 251.4] : [186, 269],
        t('第 1 页裁边前，横量上方两根黑竖标的中心距，纵量左侧两根黑横标的中心距。不是纸边。', 'Before trimming page 1, measure between the two vertical black ticks at the top, then the two horizontal ticks on the left. Use their centers, not the paper edges.')],
      square: [[50, 50], letter
        ? t('US Letter 方框跨 A1 与 B1，先拼好再量。纵向误差也可能来自接缝。', 'On US Letter the square spans A1 and B1. Join them first. The seam can affect the height.')
        : t('量 A4 第 1 页袋身内完整方框的线中心距，不是页脚横线。', 'Measure the complete square inside the tote on A4 page 1, center to center, not the footer.')],
      poster: [[320, 400], t('量拼好后的海报图面外沿，不含纸白边。核对山脊与湖岸。', 'Measure the assembled image without white margins. Inspect the ridge and shore.')],
      body: [[320, 400], t('量拼好的袋身黑实线中心距，不是 340 × 420 mm 原稿，也不是虚线。', 'Measure the assembled solid black cut outline, center to center, not the 340 × 420 mm source or dashed lines.')],
      ruler: [[50, 50], t('量 A4 测试尺最下方的方框线中心距。100 mm 横线只验横向。', 'Measure the bottom square on the A4 ruler, center to center. The 100 mm line only checks width.')],
      frame: [[203.2, 254], t('量竖版居中框四边的线中心距。缺边时先检查可打印范围，不量照片内容。', 'Measure the portrait outline between line centers. If clipped, check printable margins first. Do not measure the photo content.')]
    };
    [nominal, el('guide').textContent] = marks[key];
    el('target').textContent = nominal.join(' × ') + ' mm';
    el('join').hidden = !joined;
    el('single').hidden = !single;
    el('tile').hidden = single;
    el('ruler-link').hidden = key !== 'ruler';
    el('frame-links').hidden = key !== 'frame';
    for (const field of [x, y, overlap]) {
      field.value = '';
      field.removeAttribute('aria-invalid');
    }
    step.checked = false;
    render();
  }

  function read(input, min, max) {
    const s = input.value.trim().replace(',', '.');
    const ok = /^\d{1,3}(\.\d{1,2})?$/.test(s) && +s >= min && +s <= max;
    input.setAttribute('aria-invalid', String(!ok && s !== ''));
    return ok ? +s : NaN;
  }

  function render() {
    revision++;
    el('status').textContent = el('list').value = '';
    el('list').hidden = result.hidden = true;
    result.removeAttribute('data-outcome');
    const [w, h] = nominal, a = read(x, 0.01, 999), b = read(y, 0.01, 999);
    const measured = joined && overlap.value.trim() !== '';
    if (!measured) overlap.removeAttribute('aria-invalid');
    const mm = measured ? read(overlap, 0, 99) : null;
    const invalid = [x, y, overlap].some(i => i.getAttribute('aria-invalid') === 'true');
    el('error').textContent = invalid
      ? t('宽高填 0.01 至 999 mm，重叠量填 0 至 99 mm 或留空，最多两位小数。', 'Width and height: 0.01 to 999 mm. Overlap: 0 to 99 mm or blank. Up to two decimal places.')
      : (!a || !b) ? t('请填写横向与纵向实测值。', 'Enter both measurements.') : '';
    if (invalid || !a || !b || Number.isNaN(mm)) return;

    const dx = a / w * 100, dy = b / h * 100;
    const mismatch = Math.abs(dx - dy) > 0.5 + 1e-9;
    const seam = joined && (step.checked || (measured && mm !== 10));
    const same = a === w && b === h;
    let code = 'recheck', title = t('接近目标，复量两边', 'Near target: remeasure both sides');
    if (same) {
      code = 'match'; title = t('两边读数与目标一致', 'Both readings match the target');
    } else if (mismatch || (a - w) * (b - h) < 0) {
      code = 'uneven'; title = t('横纵比例不一致', 'Unequal horizontal and vertical scales');
    } else if (a < w && b < h) {
      code = 'shrink'; title = t('疑似等比缩小', 'Possible uniform shrinkage');
    } else if (a > w && b > h) {
      code = 'grow'; title = t('疑似等比放大', 'Possible uniform enlargement');
    }
    if (seam) {
      title = t('疑似接缝偏移', 'Possible seam offset') + ' · ' + title;
      code = 'seam';
    }
    const retry = t('核对 PDF 与纸型，关闭适合页面和无边距扩印，换能选实际大小的界面按 100% 只复打第 1 页，再量两轴。', 'Match the paper to the PDF. Disable Fit and borderless expansion. Use a dialog with Actual Size (100%), reprint only page 1 and remeasure both axes.');
    let advice = same
      ? t('另核对测试线与四边是否完整。', 'Check the test line and all four edges too.')
      : (mismatch ? t('重对刻线中心并检查走纸。', 'Recheck tick centers and paper feed. ') : '') + retry;
    if (joined) {
      advice = t('拼后读数不能单独确定原因。先核单页 A1 黑角标与各页 50 mm 横线；如不符，', 'Joined measurements cannot isolate the cause. Check A1 marks and each 50 mm footer first. If off: ') + retry +
        t('单页正确时，按黑标裁边，沿蓝标重对 10 mm 重叠，确认图线连续后再粘。', ' If single sheets check out, trim at black marks and realign to blue guides with 10 mm overlap. Tape only when lines meet.');
    }
    const line = (label, value, target, ratio) => label + ' ' + value + ' / ' + target + ' mm · ' + ratio.toFixed(2) + '%';
    const axes = [line(t('横', 'Width'), a, w, dx), line(t('纵', 'Height'), b, h, dy)];
    if (joined) axes.push(t('重叠 ', 'Overlap ') + (measured ? mm + ' / 10 mm' : t('未量', 'not measured')) +
      (step.checked ? t(' · 图线错位', ' · visible step') : ''));
    result.dataset.outcome = code;
    el('title').textContent = title;
    el('ratios').textContent = axes.join('\n');
    el('next').textContent = advice;
    el('list').value = [sample.selectedOptions[0].textContent + ' · ' + paper.selectedOptions[0].textContent,
      ...axes, title, advice, el('limit').textContent].join('\n');
    result.hidden = false;
  }

  el('copy').addEventListener('click', async () => {
    const current = revision;
    try {
      await navigator.clipboard.writeText(el('list').value);
      if (current === revision) el('status').textContent = t('已复制，未发送。', 'Copied, not sent.');
    } catch {
      if (current !== revision) return;
      el('list').hidden = false;
      el('list').focus();
      el('list').select();
      el('status').textContent = t('请手动复制下方检查单。', 'Copy the checklist below manually.');
    }
  });
  for (const input of [x, y, overlap, step]) input.addEventListener('input', render);
  for (const input of [sample, paper]) input.addEventListener('change', setup);
  setup();
  el('fields').hidden = false;
})();
