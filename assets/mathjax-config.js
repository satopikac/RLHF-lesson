// MathJax 3 配置 —— 必须在加载 MathJax 之前执行
window.MathJax = {
  tex: {
    inlineMath: [['$', '$'], ['\\(', '\\)']],
    displayMath: [['$$', '$$'], ['\\[', '\\]']],
    processEscapes: true,
    processEnvironments: true,
    tags: 'none',
    macros: {
      argmax: '\\operatorname*{arg\\,max}',
      argmin: '\\operatorname*{arg\\,min}',
      E: '\\mathbb{E}',
      R: '\\mathbb{R}',
      softmax: '\\operatorname{softmax}',
      KL: '\\operatorname{KL}',
      diag: '\\operatorname{diag}'
    }
  },
  options: {
    skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
    ignoreHtmlClass: 'no-mathjax'
  },
  chtml: { scale: 1.0, displayAlign: 'left', displayIndent: '0' },
  startup: {
    ready() {
      MathJax.startup.defaultReady();
      MathJax.startup.promise.then(() => document.body.classList.add('math-ready'));
    }
  }
};
