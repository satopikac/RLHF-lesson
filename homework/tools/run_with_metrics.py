#!/usr/bin/env python3
"""在不修改上游代码的前提下，把 wandb.log 的指标同时落盘成 JSONL。

上游 code/ 里的训练脚本把每步指标（margins、chosen_rewards、accuracy…）
全部交给 wandb，控制台只在结尾打印 loss 和 accuracy。关掉 wandb 就什么
都留不下，开着又要联网和账号。

这个包装器在导入训练模块之前把 wandb.log 换成一个「先落盘、再转发」的
版本，于是 WANDB_MODE=disabled 也能拿到完整的逐步指标曲线。

用法：
    METRICS_JSONL=out.jsonl python run_with_metrics.py direct_alignment.train --config x.yaml

等价于 `python -m direct_alignment.train --config x.yaml`，只是多了一份指标。
"""

import json
import os
import runpy
import sys


def main() -> None:
    if len(sys.argv) < 2:
        print(__doc__)
        raise SystemExit(2)

    out_path = os.environ.get("METRICS_JSONL", "metrics.jsonl")
    sink = open(out_path, "a", buffering=1)

    import wandb

    def install_log_shim():
        """把当前的 wandb.log 换成「先落盘、再转发」的版本。"""
        current_log = wandb.log

        if getattr(current_log, "_is_metrics_shim", False):
            return

        def logging_shim(data=None, step=None, **kwargs):
            if isinstance(data, dict):
                record = {}
                for key, value in data.items():
                    if isinstance(value, bool):
                        record[key] = value
                    elif isinstance(value, (int, float)):
                        record[key] = float(value)
                if step is not None:
                    record["_step"] = step
                if record:
                    sink.write(json.dumps(record) + "\n")
            return current_log(data, step=step, **kwargs)

        logging_shim._is_metrics_shim = True
        wandb.log = logging_shim

    # wandb.init() 会把模块级的 wandb.log 重新绑定到本次 run 上，
    # 因此在 init 之前打的补丁会被覆盖掉。这里包住 init，等它返回后再打。
    original_init = wandb.init

    def init_shim(*args, **kwargs):
        run = original_init(*args, **kwargs)
        install_log_shim()
        return run

    wandb.init = init_shim
    install_log_shim()  # 兼容压根不调用 init 的脚本

    module = sys.argv[1]
    sys.argv = [module] + sys.argv[2:]
    runpy.run_module(module, run_name="__main__", alter_sys=True)


if __name__ == "__main__":
    main()
