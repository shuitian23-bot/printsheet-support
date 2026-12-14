(() => {
  const root = document.getElementById('mixed-proof');
  if (!root) return;
  const el = id => root.querySelector('#proof-' + id);
  const zh = root.lang === 'zh-Hans';
  const paper = el('paper'), cards = el('cards'), view = el('view');
  const page2 = view.querySelector('[value="second"]');
  function render() {
    const sheet = paper.value === 'letter' ? 'letter' : 'a4';
    const n = cards.value === '5' ? 5 : 4;
    const label = sheet === 'a4' ? 'A4' : 'US Letter';
    page2.disabled = n !== 5;
    view.parentElement.hidden = page2.disabled;
    if (page2.disabled) view.value = 'first';
    const second = view.value === 'second';
    const img = el('image');
    img.src = 'mixed-' + sheet + (second ? '-back' : '-front') + '.png';
    const caption = zh
      ? (second ? '第二页：第 5 张小卡单独占一页' : '第一页：左上为大图，右侧一张小卡，下面三张')
      : (second ? 'Sheet 2: the fifth small print starts a new sheet' : 'Sheet 1: large print at top left, one card beside it and three below');
    img.alt = label + ' · ' + caption;
    el('caption').textContent = img.alt;
    el('total').textContent = zh
      ? label + ' · 1 张大图 + ' + n + ' 张小卡，共 ' + (n - 3) + ' 页照片'
      : label + ' · 1 large print + ' + n + ' cards on ' + (n === 5 ? '2 photo sheets' : '1 photo sheet');
    for (const kind of ['photo','cuts']) {
      const a = el(kind);
      const url = new URL(a.href);
      const file = 'mixed-' + sheet + '-' + n + (kind === 'cuts' ? '-cuts' : '') + '.pdf';
      url.pathname = url.pathname.replace(/[^/]+$/, file);
      url.searchParams.set('utm_content', kind + '_' + sheet + '_' + n);
      a.href = url.href;
      a.download = file;
    }
    const shop = el('store');
    const url = new URL(shop.href);
    url.searchParams.set('utm_content', sheet + '_' + n);
    shop.href = url.href;
  }
  for (const field of [paper,cards,view]) field.addEventListener('change', render);
  window.addEventListener('pageshow', render);
  render();
  el('choices').hidden = false;
})();
