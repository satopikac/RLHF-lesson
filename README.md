# RLHF Book 中文精读

> 本项目是 **Nathan Lambert《RLHF Book》的非官方中文演绎作品**，与原作者无隶属关系。
> 原作 © Nathan Lambert，[rlhfbook.com](https://rlhfbook.com/)。
> 本仓库按 [CC-BY-NC-SA 4.0](LICENSE) 发布，**禁止商业使用**。

Nathan Lambert《RLHF Book》([rlhfbook.com](https://rlhfbook.com/)) 的中文精读文档，
覆盖全书 17 章 + 3 个附录，并把作者配套的 11 讲课程稿融进对应章节。附 6 组可运行作业。

直接用浏览器打开 `index.html` 即可阅读，无需构建。

## 这份文档是什么

不是翻译，是**精读**：原书给结论的地方补推导、补直觉、补数值例子；
原书一句带过的地方，对照上游参考实现讲清楚工程细节。
作者授课时的判断（哪些技巧真有用、哪些是论文里好看而已）在正文里显式标出。

全部内容约 **28 万中文字**，每章 1.3 万–2 万字。

## 目录

| 页面 | 内容 |
|---|---|
| `index.html` | 首页：全书导航、课程地图（11 讲 ↔ 17 章）、三条学习路线 |
| `ch01`–`ch03` | 基础：导论、RLHF 简史、训练全景（符号系统在此建立） |
| `ch04`–`ch06` | 三大支柱：指令微调、奖励建模、策略梯度（ch06 是最长一章） |
| `ch07`–`ch09` | 算法家族：推理与 RLVR、直接对齐（DPO）、拒绝采样 |
| `ch10`–`ch12` | 数据：偏好的本质、偏好数据、合成数据与蒸馏 |
| `ch13`–`ch15` | 工程与风险：工具使用、过优化、正则化 |
| `ch16`–`ch17` | 评测、模型性格与产品化 |
| `appendix-a/b/c` | 术语与定义（速查手册）、不只是"文风"、实践问题（排障手册） |
| `homework/` | 6 组配套作业，含实测结果 |

## 配套作业

作业来自书中第 4、5、6、8、9、12 章末尾的 "Suggested Experiments"，
绑定上游 `code/` 的参考实现。其中三组在本机实际跑通并记录了结果：

| 作业 | 状态 | 一句话结果 |
|---|---|---|
| HW1 · 指令微调 | 已跑通 | loss 几乎不降，但生成质量质变——SFT 该看采样不该看 loss |
| HW2 · 奖励模型 | 已跑通 | 135M 完全学不动（0.485≈随机），360M 才有弱信号（0.568） |
| HW3 · 策略梯度 | 未运行 | 显存不足（上游默认 Qwen3-1.7B） |
| HW4 · DPO | 已跑通 | 学习率是决定性变量：5e-6 不动，2e-5 才学得动 |
| HW5 · 拒绝采样 | 未运行 | 显存与时间预算不足 |
| HW6 · 自蒸馏 | 未运行 | 教师学生双模型驻留，显存不足 |

完整数据见 [`homework/RESULTS.md`](homework/RESULTS.md)。

### 运行环境的两个坑（已实测）

1. **RTX 50 系必须换 torch 轮子**。上游 `pyproject.toml` 给 x86_64 钉的是 cu126，
   不含 `sm_120`，Blackwell 显卡上报 `no kernel image is available`。
   麻烦的是 `torch.cuda.is_available()` 仍返回 True，只在启动 kernel 时才失败。
   修复：`uv pip install --index-url https://download.pytorch.org/whl/cu128 --reinstall-package torch torch`
   （不加 `--reinstall-package` 会因"已满足"被跳过）。

2. **`direct_alignment` 换模型时参考模型不会跟着换**。`Config.__post_init__` 在构造时
   就把 `ref_model_name` 定死成默认值，而 CLI 覆盖发生在之后，`__post_init__` 不会重跑；
   `train.py` 又没有 `--ref_model_name` 参数。结果是 `--model_name X` 会静默拿到
   错配的参考模型，算出的 log-ratio 毫无意义。换模型请走 YAML 并显式写死 `ref_model_name`。
   详见 `homework/hw4-dpo/`。

## 目录结构

```
RLHF-lesson/
├── index.html              首页
├── ch01.html … ch17.html   正文 17 章
├── appendix-a/b/c.html     三个附录
├── homework/               配套作业
│   ├── RESULTS.md          实测数据（权威记录）
│   ├── tools/              指标捕获工具
│   └── hw1-sft/ … hw6-distill/
├── assets/                 样式、MathJax 配置、目录生成脚本
├── images/                 书中插图（71 张）
└── _src/                   上游源码归档
    ├── SPEC.md             本项目的写作规范
    ├── chapters/           书章节 Markdown 原文
    ├── course/             作者的 11 讲课程稿
    └── code/               参考实现 + uv 虚拟环境
```

## 来源与许可

本仓库是 Nathan Lambert《RLHF Book》的**中文演绎作品**，不是原创内容。

- 原书：Nathan Lambert, *RLHF Book*, [rlhfbook.com](https://rlhfbook.com/) ·
  [GitHub](https://github.com/natolambert/rlhf-book)
- 本仓库的中文精读文档按 **CC-BY-NC-SA 4.0** 发布（见根目录 [`LICENSE`](LICENSE)）——
  这是原作许可的 share-alike 条款所要求的。**禁止商业使用。**

`_src/` 下归档的是上游原始材料，其许可随附在同目录：

| 内容 | 许可 | 文件 |
|---|---|---|
| `_src/chapters/`、`_src/course/`、`images/` | CC-BY-NC-SA 4.0 | `_src/LICENSE-CHAPTERS` |
| `_src/code/` | 见下方说明 | `_src/LICENSE-CODE` |

关于 `_src/code/` 的许可，**上游自身存在不一致**，本仓库不代为解释：
其仓库根部的 `LICENSE-CODE` 是 **MIT**（Copyright 2025-2026 Nathan Lambert），
而 `code/pyproject.toml` 里声明的是 `license = "Apache-2.0"`；
其中 `policy_gradients/` 又是基于 [zafstojano/policy-gradients](https://github.com/zafstojano/policy-gradients)（Apache-2.0）改写的。
要复用这部分代码请以上游仓库的最新声明为准。

## 环境不入库

`_src/code/.venv/`（7.1 GB）已在 `.gitignore` 中排除，重建方式：

```bash
cd _src/code && uv sync
# RTX 50 系（sm_120）还需换 torch 轮子，见上文「运行环境的两个坑」
uv pip install --index-url https://download.pytorch.org/whl/cu128 --reinstall-package torch torch
```

`homework/**/logs/` 下的日志与 JSONL **保留在库里**——它们是 `RESULTS.md` 里那些数字的原始出处。
