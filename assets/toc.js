// 自动生成侧边目录 + 滚动高亮
(function () {
  function slug(t, i) {
    return (
      t.trim().toLowerCase()
        .replace(/[^\w一-龥]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'sec'
    ) + '-' + i;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var nav = document.querySelector('nav.toc');
    var main = document.querySelector('main');
    if (!nav || !main) return;

    var heads = main.querySelectorAll('h2, h3');
    if (!heads.length) return;

    var frag = document.createDocumentFragment();
    var title = document.createElement('div');
    title.className = 'toc-title';
    title.textContent = '本讲目录';
    frag.appendChild(title);

    var links = [];
    heads.forEach(function (h, i) {
      if (!h.id) h.id = slug(h.textContent, i);
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent.replace(/^\d+[.、]\s*/, '');
      if (h.tagName === 'H3') a.className = 'lv3';
      frag.appendChild(a);
      links.push({ a: a, h: h });
    });
    nav.appendChild(frag);

    // 滚动高亮
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY + 90;
      var cur = links[0];
      for (var i = 0; i < links.length; i++) {
        if (links[i].h.offsetTop <= y) cur = links[i];
        else break;
      }
      links.forEach(function (l) { l.a.classList.toggle('active', l === cur); });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  });
})();
