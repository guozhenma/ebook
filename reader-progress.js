(() => {
  const key = 'ebook:position:' + location.pathname.replace(/\/index\.html$/, '/');
  const selector = 'p, h1, h2, h3, h4, li, img, blockquote, pre';
  let blocks;
  let timer;
  let lastY = 0;

  function bookBlocks() {
    return blocks ??= Array.from(document.querySelectorAll(selector));
  }

  // Record a paragraph or page as well as pixels, so reflow doesn't lose the place.
  function save() {
    clearTimeout(timer);
    const height = document.scrollingElement.scrollHeight;
    const y = Math.max(0, Math.min(window.scrollY, height - innerHeight));
    // A quick jump to a chapter and back to the top can end at the initial y.
    if (!timer && y === lastY) return;
    timer = undefined;
    const position = { y, height };
    for (const line of [80, 120, 160]) {
      const block = document.elementFromPoint(innerWidth / 2, line)?.closest(selector);
      if (!block || block.closest('dialog, .reader-toc-root')) continue;
      const rect = block.getBoundingClientRect();
      if (!rect.height) continue;
      position.index = bookBlocks().indexOf(block);
      position.line = line;
      position.fraction = (line - rect.top) / rect.height;
      break;
    }
    try {
      localStorage.setItem(key, JSON.stringify(position));
      lastY = y;
    } catch { /* Reading still works when storage is unavailable. */ }
  }

  function restore() {
    // Respect chapter links, browser history and readers already scrolling during load.
    if (location.hash || window.scrollY || lastY) return;
    let position;
    try {
      position = JSON.parse(localStorage.getItem(key));
    } catch { return; }
    if (!Number.isFinite(position?.y) || position.y <= 0 || !(position.height > 0)) return;

    const height = document.scrollingElement.scrollHeight;
    let y = position.y;
    if (height !== position.height) {
      const rect = Number.isInteger(position.index) && bookBlocks()[position.index]?.getBoundingClientRect();
      y = rect?.height && Number.isFinite(position.fraction) && Number.isFinite(position.line)
        ? rect.top + rect.height * position.fraction - position.line
        : y * height / position.height;
    }
    window.scrollTo({ top: y, behavior: 'instant' });
    lastY = window.scrollY;
  }

  window.addEventListener('load', () => document.fonts.ready.then(restore), { once: true });
  window.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(save, 250);
  }, { passive: true });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
})();
