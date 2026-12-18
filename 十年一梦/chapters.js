(() => {
  // This edition stores both the printed contents and the chapter headings as paragraphs.
  const paragraphs = Array.from(document.querySelectorAll('p.calibre_, p.calibre_1'));
  const text = (paragraph) => paragraph.textContent.trim();
  const contentsStart = paragraphs.findIndex((paragraph) => /^目\s*录$/.test(text(paragraph)));
  const chapterStart = paragraphs.findIndex((paragraph) => /^十年一梦\s+第一章\s+命运之门$/.test(text(paragraph)));
  if (contentsStart < 0 || chapterStart <= contentsStart) return;

  const front = paragraphs.slice(0, contentsStart);
  const chapters = paragraphs.slice(chapterStart);
  const numbers = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九'];

  for (const entry of paragraphs.slice(contentsStart + 1, chapterStart)) {
    const label = text(entry).replace(/\s*—{3,}\s*\d+$/, '');
    const numbered = label.match(/^(\d+)\s*、/);
    let id;
    let target;

    if (numbered) {
      const number = Number(numbered[1]);
      const heading = new RegExp(`^(?:十年一梦\\s+)?第(?:${numbers[number - 1]}|${number})\\s*章`);
      id = `chapter-${number}`;
      target = chapters.find((paragraph) => heading.test(text(paragraph)));
    } else if (/^序言[12]$|^前言$/.test(label)) {
      id = { 序言1: 'preface-1', 序言2: 'preface-2', 前言: 'foreword' }[label];
      target = front.find((paragraph) => text(paragraph).replace(/\s/g, '') === label);
    } else if (/^结束语$|^附录：|^(?:第一版|再版)后记$/.test(label)) {
      if (label.startsWith('附录：')) {
        id = 'appendix';
        target = chapters.find((paragraph) => /^十年一梦\s+附录/.test(text(paragraph)));
      } else {
        id = { 结束语: 'conclusion', 第一版后记: 'first-edition-afterword', 再版后记: 'second-edition-afterword' }[label];
        target = chapters.find((paragraph) => text(paragraph) === label);
      }
    } else {
      continue;
    }

    const indexEntry = document.createElement(target ? 'a' : 'span');
    indexEntry.dataset.readerTocEntry = '';
    indexEntry.textContent = label;
    if (target) {
      target.id = id;
      indexEntry.href = `#${id}`;
    }
    const pageNumber = text(entry).slice(label.length);
    entry.replaceChildren(indexEntry, pageNumber);
  }
})();
