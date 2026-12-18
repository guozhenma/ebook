(() => {
  const source = document.currentScript.dataset.source;
  const items = Array.from(document.querySelectorAll(source), (entry) => {
    const href = entry.getAttribute('href');
    const target = href?.startsWith('#') ? document.getElementById(href.slice(1)) : null;
    return { label: entry.textContent.trim(), href, target };
  });
  if (!items.some((item) => item.target)) return;

  const container = document.createElement('div');
  container.innerHTML = `
    <button type="button" class="reader-toc-open" aria-controls="reader-toc" aria-expanded="false">目录</button>
    <dialog id="reader-toc" class="reader-toc" aria-labelledby="reader-toc-title">
      <header class="reader-toc-header">
        <h2 id="reader-toc-title">目录</h2>
        <button type="button" class="reader-toc-close" aria-label="关闭目录">关闭</button>
      </header>
      <div class="reader-toc-search">
        <input type="search" aria-label="搜索章节" placeholder="搜索章节" autocomplete="off" autofocus />
      </div>
      <nav class="reader-toc-nav" aria-label="章节目录">
        <ol class="reader-toc-list"></ol>
        <p class="reader-toc-empty" role="status" hidden>没有找到匹配的章节。</p>
      </nav>
    </dialog>`;
  const [openButton, panel] = container.children;
  const closeButton = panel.querySelector('.reader-toc-close');
  const search = panel.querySelector('input');
  const nav = panel.querySelector('nav');
  const list = panel.querySelector('ol');
  const empty = panel.querySelector('.reader-toc-empty');
  const normalize = (value) => value.toLowerCase().replace(/\s+/g, '');

  for (const item of items) {
    item.row = document.createElement('li');
    item.text = normalize(item.label);
    if (item.target) {
      item.link = document.createElement('a');
      item.link.href = item.href;
      item.link.textContent = item.label;
      item.link.addEventListener('click', (event) => {
        if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) panel.close();
      });
      item.row.append(item.link);
    } else {
      const unavailable = document.createElement('span');
      unavailable.className = 'reader-toc-unavailable';
      unavailable.textContent = `${item.label}（正文无法定位）`;
      item.row.append(unavailable);
    }
    list.append(item.row);
  }
  document.body.append(container);

  let openScrollY;
  openButton.addEventListener('click', () => {
    openScrollY = window.scrollY;
    let current;
    for (const { target, link } of items) {
      link?.removeAttribute('aria-current');
      if (target && target.getBoundingClientRect().top <= 96) current = link;
    }
    current?.setAttribute('aria-current', 'location');
    search.value = '';
    for (const { row } of items) row.hidden = false;
    empty.hidden = true;
    // Keep the on-screen keyboard closed until the reader taps search.
    search.autofocus = !window.matchMedia('(pointer: coarse)').matches;
    panel.showModal();
    openButton.setAttribute('aria-expanded', 'true');
    nav.scrollTop = 0;
    current?.scrollIntoView({ block: 'nearest' });
  });
  closeButton.addEventListener('click', () => panel.close());
  panel.addEventListener('close', () => openButton.setAttribute('aria-expanded', String(panel.open)));
  panel.addEventListener('click', (event) => {
    if (event.target !== panel) return;
    const bounds = panel.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
  });
  window.addEventListener('scroll', () => {
    if (panel.open && window.scrollY !== openScrollY) panel.close();
  }, { passive: true });
  search.addEventListener('input', () => {
    const query = normalize(search.value);
    for (const { row, text } of items) row.hidden = !text.includes(query);
    empty.hidden = items.some(({ row }) => !row.hidden);
    nav.scrollTop = 0;
  });
})();
