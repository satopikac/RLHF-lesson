# 实测结果记录（权威数据）

本文件记录在本机实际跑出来的数字。**写作业页面时只能引用这里的数据，不得推演或美化。**

## 硬件与环境

- GPU：2 × NVIDIA GeForce RTX 5080（各 16303 MiB），驱动 580.126.20 / CUDA 13.0
- **实际可用显存受限**：另一个进程（RobotAgent）常驻占用 GPU0 约 8.35 GiB、GPU1 约 11.4 GiB，
  所有实验只能在 GPU0 剩余的约 6.9 GiB 内完成
- CPU 内存 125 GiB；磁盘可用约 890 GiB
- Python 3.12，torch **2.11.0+cu128**

### 关键环境坑（已实测确认）

上游 `code/pyproject.toml` 给 x86_64 Linux 钉的是 **cu126** 轮子：

```toml
torch = [{ index = "pytorch-cu126", marker = "platform_system == 'Linux' and platform_machine == 'x86_64'" }]
```

`uv sync` 装出来的是 `torch 2.13.0+cu126`，其 `torch.cuda.get_arch_list()` 为
`['sm_50','sm_60','sm_70','sm_75','sm_80','sm_86','sm_90']`——**不含 sm_120**。
RTX 5080 是 Blackwell（compute capability 12.0），运行时报：

```
NVIDIA GeForce RTX 5080 with CUDA capability sm_120 is not compatible with the current PyTorch installation.
torch.AcceleratorError: CUDA error: no kernel image is available for execution on the device
```

注意 `torch.cuda.is_available()` 返回 **True**，`device_count()` 也正常——只有真正启动 kernel 时才失败。
定位方法：比对 `torch.cuda.get_device_capability(0)` 与 `torch.cuda.get_arch_list()`。

修复：

```bash
uv pip install --index-url https://download.pytorch.org/whl/cu128 --reinstall-package torch torch
```

装完 `torch 2.11.0+cu128`，`get_arch_list()` = `['sm_75','sm_80','sm_86','sm_90','sm_100','sm_120']`，矩阵乘法通过。

> 注意：`uv pip install --index-url ... torch`（不带 `--reinstall-package`）会因为
> "torch 已满足需求" 而被跳过（输出 `Checked 1 package`），必须强制重装。

---

## HW1 · 指令微调（SFT）

配置：`homework/hw1-sft/sft_smol360m.yaml`
命令：`python -m instruction_tuning.train --config homework/hw1-sft/sft_smol360m.yaml`

- 基座 `HuggingFaceTB/SmolLM2-360M`（base），chat template 取自 `SmolLM2-360M-Instruct`
- 数据 `HuggingFaceH4/no_robots`，4000 条，2 epoch，max_length 1024
- batch 2 × grad_accum 8（有效 16），lr 2e-5，bf16 + gradient checkpointing
- 总计 496 个优化步，日志 `homework/hw1-sft/logs/run_sft_360m.log`

### loss 曲线（实测）

| step | 1 | 50 | 99 | 148 | 197 | 246 | 295 | 344 | 393 | 442 | 491 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| loss | 2.1035 | 2.0586 | 1.9849 | 2.3193 | 2.2197 | 2.2627 | 2.4229 | 2.1094 | 2.2559 | 2.2354 | 2.3398 |

末步 loss 2.2383。**loss 全程在 2.0–2.4 之间震荡，没有单调下降**（step 99 的 1.98 是全程最低）。

### 生成质量（实测，这才是真信号）

`step 0`（未训练的 base 模型），prompt "What is the capital of France?"：

```
What is the capital of France?<0xEF><0xBF><0xBD>ctory
<0xEF><0xBF><0xBD>ctoryuser
What is the capital of France?<0xEF><0xBF><0xBD>ctory
<0xEF><0xBF><0xBD>ctoryuser
（如此重复直到 max_tokens 用尽，永不停止）
```

prompt "Explain quantum computing in simple terms."：

```
Explain quantum computing in simple terms.
urbandictionary
urbandictionary
urbandictionary
（重复刷屏直到耗尽预算）
```

`step 450`，同一个 prompt：

```
Paris ikipedia
# The city of Paris is the capital of France.
# It is the largest city in the country and the fourth-largest in Europe.
```

**结论**：答对了、会停了，但仍带 `ikipedia` 这类残留噪声和多余的 markdown `#` 前缀。
360M + 4000 条数据能完成 base→assistant 的形态转变，但离干净助手还有距离。

### 教学要点

**SFT 的 loss 曲线不是进度指标，在环采样才是。** loss 从 2.10 到 2.24 几乎没动
（甚至略升），而同期生成质量发生了质变。原因是 No Robots 各类目样本的长度和难度差异极大，
批间方差淹没了训练进展；而"会不会停"这种离散的行为转变根本不体现在平均交叉熵上。

---

## HW2 · 奖励模型（Bradley-Terry）

命令：`python -m reward_models.train_preference_rm --model-id <M> --samples <N> --epochs <E> --no-wandb`
数据：`argilla/ultrafeedback-binarized-preferences-cleaned`，batch 2，max_length 512

### 两组对照（实测）

| 配置 | 基座 | 样本 | epoch | 最终 val 准确率 | 最终 val margin | demo 是否判对 |
|---|---|---|---|---|---|---|
| A | SmolLM2-**135M** | 2000 | 1 | **0.485** | 0.031 | **✗ 判错** |
| B | SmolLM2-**360M** | 5000 | 2 | **0.568** | 0.235 | ✓ 判对 |

日志：`homework/hw2-rm/logs/run_bt_smol135m.log`、`run_bt_smol360m.log`

### B 组的 val margin 轨迹（实测）

| step | 125 | 150 | 175 | 200 | 225 | 250 | 275 | 300 | 350 | 400 | 450 | 500 | 550 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| margin | 0.126 | 0.146 | 0.163 | 0.172 | 0.188 | 0.196 | 0.204 | 0.210 | 0.223 | 0.229 | 0.235 | 0.232 | 0.234 |

epoch 汇总：

| | 训练 loss | 训练准确率 | val loss | val 准确率 | val margin |
|---|---|---|---|---|---|
| epoch 0 | 0.7276 | 0.530 | 0.7028 | 0.558 | 0.2064 |
| epoch 1 | 0.6502 | 0.596 | 0.6963 | 0.558 | 0.2348 |

### 教学要点

1. **135M 完全学不动。** val 准确率 0.485 就是随机（BT 损失的随机基线是 $\ln 2 = 0.693$，
   A 组训练 loss 全程 0.73–0.76，在基线之上）。demo 里它甚至给差回答打了更高分。
   奖励建模对基座规模的要求，比"能生成通顺句子"高得多。
2. **360M 学到了，但很弱。** 0.568 远低于书里提到的合格 RM 的 0.65–0.75。
3. **第二个 epoch 已在过拟合**：训练 loss 0.728→0.650 明显下降，
   val loss 只从 0.7028 到 0.6963，val 准确率原地不动（0.558→0.558）。
4. **margin 会持续涨，但涨的不一定是判别力**。B 组 margin 从 0.126 一路涨到 0.235，
   而同期 val 准确率只在 0.55–0.57 徘徊。margin 单独看会骗人，必须和准确率一起读。

---

## HW4 · DPO

配置：`homework/hw4-dpo/dpo_smol360m.yaml`（lr 5e-6）与 `dpo_smol360m_lr2e5.yaml`（lr 2e-5）
基座 `SmolLM2-360M-Instruct`（policy 与 reference 同源），UltraFeedback 4000 条，1 epoch，
β=0.1，batch 2 × grad_accum 8，max_length 512，250 个优化步。

### ⚠️ 上游代码 bug（本项目发现并复现）

`direct_alignment/config.py` 的 `__post_init__`：

```python
def __post_init__(self):
    if self.ref_model_name is None:
        self.ref_model_name = self.model_name
```

而 `train.py::main_cli` 是**先构造 `Config()` 再用 setattr 覆盖**：

```python
cfg = Config()                       # __post_init__ 在这里跑完，
                                     # ref_model_name 被定死为默认的 OLMo-2-1B-SFT
for key, value in vars(args).items():
    if value is not None and key != "config":
        setattr(cfg, key, value)     # 只改了 model_name，__post_init__ 不会重跑
```

后果：命令行传 `--model_name X` 时，**参考模型静默停留在 `allenai/OLMo-2-0425-1B-SFT`**。
实测日志确认：

```
Loading policy model: HuggingFaceTB/SmolLM2-360M-Instruct
Loading reference model: allenai/OLMo-2-0425-1B-SFT     ← 没跟着改
```

两个模型分词器都不同，算出的 log-ratio 无意义（那次运行报出的 "Final accuracy: 62.50%" 是垃圾数据）。
而且 `train.py` **根本没有 `--ref_model_name` 这个命令行参数**，无法从 CLI 修正。

规避：换模型时一律走 YAML（`load_config` 路径会用正确的 `model_name` 触发 `__post_init__`），
并把 `ref_model_name` 显式写死。这个坑值得提给上游。

### 学习率对照（实测，两组除 lr 外完全相同）

| | lr=5e-6 首25步 | lr=5e-6 末25步 | lr=2e-5 首25步 | lr=2e-5 末25步 |
|---|---|---|---|---|
| loss | 0.6968 | 0.6835 | 0.7003 | **0.6222** |
| accuracy | 0.287 | 0.330 | 0.245 | **0.537** |
| margin | −0.00016 | +0.02832 | −0.00809 | **+0.20306** |
| chosen_rewards | −0.00581 | +0.03286 | −0.00607 | **+0.20895** |
| rejected_rewards | −0.00566 | +0.00455 | +0.00203 | +0.00583 |

lr=5e-6 全程 loss 范围 0.6353–0.7539，均值贴着 $\ln 2 = 0.6931$。

### 教学要点

1. **学习率是这里的决定性变量，不是模型规模。** 上游 `configs/dpo.yaml` 给 OLMo-2-1B 用 5e-6，
   同样的值放到 360M 上几乎不动（末段 margin 才 +0.028）；提到 2e-5 后 margin 到 +0.203、
   准确率过半、loss 明显跌破 $\ln 2$。**照抄别人的 lr 是 DAA 实验里最常见的失败原因。**
2. **第 0 步所有指标必须恰好为 0**：此时 $\pi_\theta = \pi_{\text{ref}}$，隐式奖励
   $\beta\log(\pi_\theta/\pi_{\text{ref}})$ 逐项为 0。实测 step 1 的
   chosen/rejected/margin/accuracy 全是 0.0——这是验证参考模型接对了的最简单自检。
   （上面那次 ref 模型错配的运行，这个自检就通不过。）
3. **本次观察到的不是经典的"概率位移"**：chosen_rewards 升到 +0.209，
   而 rejected_rewards 基本不动（+0.002→+0.006）。教科书里常说 DPO 会把两边概率一起压低，
   本次实验（360M、1 epoch、on-policy 程度未知的 UltraFeedback）没有复现该现象。
   样本量与训练长度都很小，**不宜据此推翻文献结论**，但值得作为"要自己看指标"的例子。

---

## HW3 / HW5 / HW6 · 未运行

以下三组已备好配置与说明，但**在本次会话中没有实际运行**，页面上不得给出任何"实测数字"：

- **HW3 · 策略梯度（GRPO on `spell_backward`）**：上游默认基座 `Qwen/Qwen3-1.7B`，
  1.7B 全参数 + AdamW + rollout 缓存远超剩余的 6.9 GiB 显存。需要更小的基座或
  等 GPU 空闲后再跑。
- **HW5 · 拒绝采样（GSM8K）**：需要先批量生成再打分，显存与时间预算都比前几组大。
- **HW6 · 自蒸馏（SDPO，字符串反转）**：教师与学生双模型驻留，同样受显存限制。

工具 `homework/tools/run_with_metrics.py` 对这三组同样适用。
