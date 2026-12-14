(() => {
  const $ = id => document.getElementById(id);
  const zh = document.documentElement.lang.startsWith('zh');
  const say = (cn, en) => zh ? cn : en;
  const sheets = JSON.parse($('positions').textContent);
  const controls = [...document.querySelectorAll('#limits input')];
  const results = $('result');
  const shop = $('store');
  const source = shop.href;
  const labels = controls.map(i => i.labels[0].textContent.trim());
  const mm = n => String(n / 100);
  const fields = { a4: ['5','5','5','5'], letter: ['5','5','5','5'] };
  let current = 'a4';

  // 整数表示 0.01 mm，只比较引擎确实排出的单张位置，不虚构任意移位能力。
  function check() {
    const { w, h, positions } = sheets[current];
    const name = current === 'a4' ? 'A4' : 'US Letter';
    const alt = current === 'a4' ? 'US Letter' : 'A4';
    $('paper').style.aspectRatio = w + '/' + h;
    $('paper-name').textContent = name;
    const values = controls.map(i => i.value);
    fields[current] = values;
    const numbers = values.map(v => /^\d{1,3}([.,]\d{1,2})?$/.test(v) ? Math.round(Number(v.replace(',', '.')) * 100) : NaN);
    const invalid = numbers.map(n => !Number.isFinite(n) || n > 10000);
    controls.forEach((input,i) => input.setAttribute('aria-invalid',String(invalid[i])));
    $('box').hidden = $('area').hidden = invalid.some(Boolean);
    if ($('box').hidden) {
      results.dataset.state = 'invalid';
      $('headline').textContent = say('请检查四边数值', 'Check all four edges');
      $('output').textContent = say('每边请输入 0 至 100 mm，最多两位小数。','Enter 0 to 100 mm per edge, with up to two decimal places.');
      $('clearance').textContent = '';
      $('caption').textContent = say('等待有效数值','Waiting for valid margins');
      shop.href = source;
      return;
    }
    const [left,right,top,bottom] = numbers;
    const gaps = ([,,x,y]) => [x, w - x - 20320, y, h - y - 25400];
    const fits = p => gaps(p).every((n,i) => n >= numbers[i]);
    const centered = positions[0];
    const match = fits(centered) ? centered : positions.slice(1).filter(fits).pop();
    const [style, margin, x, y] = match || centered;
    const state = !match ? 'blocked' : style === 'automatic' ? 'center' : 'shift';
    results.dataset.state = state;
    const link = new URL(source);
    link.searchParams.set('utm_content', current + '_' + state);
    shop.href = link.href;
    const pct = (n,d) => (100 * n / d) + '%';
    $('area').style.inset = [pct(top,h),pct(right,w),pct(bottom,h),pct(left,w)].join(' ');
    Object.assign($('box').style,{left:pct(x,w),top:pct(y,h),width:pct(20320,w),height:pct(25400,h)});
    $('box').classList.toggle('clip', !match);
    const mode = state === 'shift' ? say('省纸网格','Paper saver') : say('自动推荐','Automatic');
    const summary = state === 'shift' ? say('改用省纸网格，可保留原尺寸','Fits with Paper saver') :
      state === 'center' ? say('居中可放下','Fits centered') : say('这组设置下会裁边','Frame would be clipped');
    $('headline').textContent = name + ' · ' + summary;
    $('caption').textContent = say('示意：','Diagram: ') + (state === 'shift' ? mode : say('居中','centered'));
    const spaces = gaps(match || centered);
    $('clearance').textContent = say('纸边到框：','Paper to frame: ') + spaces.map((n,i)=>labels[i]+' '+mm(n)).join(' / ') + ' mm';
    const missing = gaps(centered).map((n,i)=>numbers[i]>n ? labels[i]+' '+mm(numbers[i]-n)+' mm' : '').filter(Boolean);
    const failure = missing.length ? say('居中时超出可打印区：','Centered overshoot: ') + missing.join(' / ') + say('。','. ') : '';
    if (match) {
      const close = spaces.some((n,i)=>n-numbers[i]<100);
      $('output').textContent = failure + say(
        '印寸选精确尺寸、竖向、1 份、'+mode+'，纸张边距设 '+margin+' mm。关闭裁切标记。'+(close?'至少一边余量不足 1 mm，先用普通纸试印。':''),
        'In PrintSheet choose Exact size, portrait, one copy, '+mode+' and a '+margin+' mm paper margin. Turn cut marks off.'+(close?' Less than 1 mm to spare on at least one side. Test on plain paper.':''));
    } else {
      const small = w-left-right<20320 || h-top-bottom<25400;
      $('output').textContent = failure + (small ?
        say('可打印区域本身太小。','The printable area is too small. ') :
        say('区域够大，但自动推荐和省纸网格都放不下。','The area is large enough, but neither Automatic nor Paper saver fits. ')) +
        say('可换 '+alt+' 并重新核对四边，或换可打印范围更大的设备。不要缩小照片框。','Try '+alt+' and recheck all four limits, or use a printer with more printable area. Do not shrink the frame.');
    }
  }
  for (const el of controls) el.addEventListener('input',check);
  for (const el of document.querySelectorAll('input[name=paper]')) el.addEventListener('change',() => {
    current = el.value;
    controls.forEach((input,i)=>input.value=fields[current][i]);
    check();
  });
  $('example').addEventListener('click',() => {
    controls.forEach(el=>el.value='5');
    check();
  });
  $('tool').hidden=false;
  check();
})();
