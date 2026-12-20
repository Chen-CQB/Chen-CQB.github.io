(() => {
  const cover = document.querySelector('.cover');
  const art = cover.querySelector('.art');
  const replay = cover.querySelector('.replay');
  const wechat = cover.querySelector('.wechat');
  const notice = cover.querySelector('.notice');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let clearNotice;

  cover.classList.add('js', 'play');
  // Decode the large drawing separately so slow connections never delay the name.
  function reveal() {
    cover.classList.remove('waiting');
    cover.classList.add('ink');
  }
  if (art.complete) {
    reveal();
  } else {
    cover.classList.add('waiting');
    art.addEventListener('load', reveal, { once: true });
    art.addEventListener('error', () => cover.classList.remove('waiting'), { once: true });
  }

  replay.addEventListener('click', () => {
    if (reduced.matches || !art.naturalWidth) return;
    cover.classList.remove('play', 'ink');
    // Start the title and illustration on the same animation frame.
    void cover.offsetWidth;
    cover.classList.add('play', 'ink');
  });

  wechat.addEventListener('click', async () => {
    clearTimeout(clearNotice);
    const handle = wechat.textContent;
    try {
      await navigator.clipboard.writeText(handle);
      notice.textContent = '微信号已复制';
    } catch {
      // Keep the exact ID selectable when the browser disables clipboard access.
      notice.textContent = handle;
      const range = document.createRange();
      range.selectNodeContents(notice);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    clearNotice = setTimeout(() => { notice.textContent = ''; }, 2800);
  });
})();
