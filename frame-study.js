(() => {
  const mask = document.getElementById('mask');
  const toggle = document.getElementById('boundary');
  toggle.addEventListener('click', () => {
    mask.hidden = !mask.hidden;
    toggle.setAttribute('aria-pressed', String(!mask.hidden));
  });

  const page = document.querySelector('.paper');
  const readout = document.getElementById('measure');
  const choices = document.querySelectorAll('[data-paper]');
  for (const button of choices) {
    button.addEventListener('click', () => {
      for (const choice of choices) choice.setAttribute('aria-pressed', String(button === choice));
      page.classList.toggle('letter', button.dataset.paper === 'letter');
      readout.textContent = button.dataset.note;
    });
  }

  const save = document.getElementById('save-image');
  const status = document.getElementById('save-status');
  save.addEventListener('click', async () => {
    try {
      const image = document.querySelector('.frame img');
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1200;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const file = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!file) throw Error();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'printsheet-studio-900x1200.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      status.textContent = save.dataset.started;
    } catch {
      status.textContent = save.dataset.error;
    }
  });
  document.querySelectorAll('[data-interactive]').forEach(el => { el.hidden = false; });
})();
