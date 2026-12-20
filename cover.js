(() => {
  const message = document.querySelector('.message');
  let timer;
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        message.textContent = '微信号已复制';
      } catch {
        message.textContent = button.dataset.copy;
        const range = document.createRange();
        range.selectNodeContents(message);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      timer = setTimeout(() => { message.textContent = ''; }, 2800);
    });
  });
  const choices = document.querySelectorAll('.choices button');
  choices.forEach(button => button.addEventListener('click', () => {
    for (const option of choices) {
      option.setAttribute('aria-pressed', String(option === button));
      document.getElementById(option.getAttribute('aria-controls')).hidden = option !== button;
    }
  }));
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  if (!links.length) return;
  const sections = links.map(a => document.querySelector(a.hash));
  const update = () => {
    const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
    let current = -1;
    sections.forEach((section,i) => {
      if (section.getBoundingClientRect().top < innerHeight*.36) current=i;
    });
    if(atEnd) current=sections.length-1;
    links.forEach((a,i) => {
      if (i === current) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', update, {passive:true});
  update();
})();
