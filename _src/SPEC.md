# RLHF Book 中文精读文档 · 写作规范（所有章节通用）

## 目标读者

有 Python + 深度学习基础、**主攻大模型后训练**的自学者。读者手上没有英文原书，
这份 HTML 必须能**独立替代读原章节**——不是摘要，是加了推导、直觉和实践注解的精读版。

## 材料来源（都在本仓库内，必须实际读过再写）

| 用途 | 路径 |
|---|---|
| 书章节原文（Markdown） | `_src/chapters/NN-*.md` |
| 配套讲座稿（作者本人授课用） | `_src/course/lecN-*.md` |
| 课程问答 / 讨论记录 | `_src/course/qa-01.md`, `qa-02.md`, `conversation-01.md` |
| 参考实现代码 | `_src/code/<module>/` |
| 图片（已就位） | `images/*.png|jpeg`，页面里写 `images/xxx.png` |

**章节 ↔ 讲座对应表**（写某章时必须把对应讲座稿一并读完并融合进去）：

| 章 | 讲座稿 |
|---|---|
| 1, 2, 3 | `lec1-chap1-3.md`（另见 `lec0-prereq-review.md` 的 RL 预备知识） |
| 4, 5, 9 | `lec2-chap4-5-9.md` |
| 6 | `lec3-chap6-p1.md` + `lec4-chap6-p2.md` |
| 7 | `lec5-chap7.md` |
| 8 | `lec6-chap8-dpo.md` |
| 10, 11 | `lec8-chap10-11-preferences.md` |
| 12 | `lec7-chap12-synthetic-data.md` |
| 14 | `lec9-chap14-appb-overoptimization.md`（+ `lec9-plan.md`） |
| 15 | `lec10-chap15-regularization.md` |
| 13, 16, 17, 附录 A/C | 无对应讲座，仅依据章节原文 + 代码 |

## 硬性要求

1. **语言**：简体中文正文。术语首次出现写「中文（English, 缩写）」，之后用缩写。
   保留不译的：token、prompt、rollout、logits、batch、KL、on-policy/off-policy。
2. **篇幅**：正文 **8000–15000 中文字**。原章节短的（如第 9、13 章）取下限，
   第 6 章（policy gradients，原文 14000 词）必须取上限并可超出。
3. **忠实 + 扩展**：
   - 覆盖原章节**每一个小节**，顺序基本对齐。
   - 原文给结论的地方补**推导、直觉、数值例子**。原文列公式的地方，
     把每个符号的含义、量纲、shape 讲清楚。
   - **讲座稿里作者的判断和吐槽是本书最值钱的部分**（哪些技巧真有用、哪些是论文里好看）。
     这些必须显式写进来，用 `<div class="box tip">` 或正文标注「Lambert 的判断：…」。
   - 不要编造原文没有的实验数字。不确定时描述趋势。
4. **公式**：LaTeX。行内 `$...$`；行间独立成段 `$$...$$`，**前后各空一行，不要包在 `<p>` 里**。
   已定义宏：`\argmax \argmin \E \R \softmax \KL \diag`。
   策略梯度类公式要写清楚：期望对谁取、哪个分布采样、梯度对哪些参数。
5. **代码**：关键算法给**可读的最小 PyTorch 实现**，放 `<pre><code>`。
   优先改写自 `_src/code/` 的真实实现（注明来源文件），而不是凭空写。
   `<pre>` 内 MathJax 不生效；`&lt; &gt; &amp;` 必须转义。
6. **表格**：对比性内容（DPO 变体、PG 算法族、RM 类型…）一律表格，外层 `<div class="table-wrap">`。
7. **图片**：只引用 `images/` 下**确实存在**的文件（写前先 `ls images/` 确认）。
   有 `-dark` 后缀的是暗色版，正文用不带后缀的那个。
   每张图配 `<figcaption>` 说明**图在讲什么**，不是复述标题。
   格式：`<figure><img src="images/x.png" alt="..."><figcaption>…</figcaption></figure>`
8. **链接**：论文引用给 arXiv 链接。原文用 `[@key]` 引用，对应条目在 `_src/chapters/bib.bib`，
   可从中查出准确标题和年份再给链接。**查不到就只写论文名，不要编 arXiv 号。**

## 页面结构（严格遵守 `_src/TEMPLATE.html`）

```
<header class="doc-head">
<section><h2>0. 本章导读</h2>   ← 本章回答什么问题 + 在全书中的位置 + 「核心结论」box
<section><h2>1. …</h2> … <h2>N. …</h2>   ← 主体，6–12 个大节
<section><h2>本章小结</h2>       ← 速查表 / 要点清单
<section><h2>动手实验</h2>       ← 有对应作业的章节：指向 homework/，说明能观察到什么
<section><h2>延伸阅读</h2>       ← 分类论文清单，每条一句话说明为什么值得读
<div class="pager">              ← 上下章导航
```

- `<h2>` 用「数字. 标题」编号；`<h3>` 不编号。除 `<h1>` 外不写其它顶层标题。
- 侧边目录由 `assets/toc.js` 自动生成，**不要手写 TOC**。

## 提示框

```html
<div class="box key"><span class="box-title">核心结论</span> … </div>
<div class="box tip"><span class="box-title">直觉</span> … </div>
<div class="box math"><span class="box-title">推导</span> … </div>
<div class="box warn"><span class="box-title">注意</span> … </div>
<div class="box pitfall"><span class="box-title">常见误区</span> … </div>
```

克制使用：平均每大节 1–2 个。`tip` 也用来装「Lambert 的判断」。

## 写作风格

- 讲**为什么**，不只讲**是什么**。引入一个设计先说它解决什么问题、不用会怎样。
- 后训练是**工程学科**：能给具体数字就给（batch size、KL 系数量级、学习率、GPU 时、数据条数）。
- 保留作者的取舍判断与行业观察，这是本书区别于论文综述的地方。
- 不写「本文将介绍」这类空话。不在正文提「讲座第几页」。

## 输出：必须分段增量写入（重要）

单次工具调用输出上万字会**超时失败**，整篇文章会丢失。因此必须按下面的协议分多次写：

**第 1 步**：用 `Write` 创建文件，内容 = 完整的 HTML 头部 + `<header class="doc-head">` + 第 0 节导读，
正文位置放一个占位标记，然后是页尾（pager + footer + `</main></div></body></html>`）：

```html
...第 0 节 </section>

<!--SECTIONS-->

<section>
<h2>本章小结</h2>
...
```

**第 2 步起**：反复用 `Edit`，每次把 `<!--SECTIONS-->` 替换成「一个新大节 + `<!--SECTIONS-->`」：

- `old_string`: `<!--SECTIONS-->`
- `new_string`: `<section>\n<h2>N. 标题</h2>\n…本节内容…\n</section>\n\n<!--SECTIONS-->`

**每次 Edit 只写 1 个大节**（约 1500–2500 中文字）。写完一节再写下一节。

**最后一步**：把 `<!--SECTIONS-->` 替换成空字符串，删掉占位标记。

这样每次调用的输出都很小，不会超时。**不要图省事一次性写完整篇。**

写完回报一句话：文件路径 + 中文字数 + 覆盖的大节标题。
