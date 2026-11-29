# 01 · 架构与依赖

> 定位：CLI 设施的职责、依赖方向与目录分工。
> 适用版本：0.5.x
> 关系：规则索引见 [`README`](./README.md)；运行协议见 [`02-runner`](./02-runner.md)。

---

## 职责

| 职责 | 归属 |
|---|---|
| 参数解析、help、版本、未知命令、退出码与错误模型 | 领域命令由调用方包定义 |
| 命令注册与分发 | 读配置、写产物、判断配置合法性归调用方 |
| 提供 `cwd`、`out/err` 与颜色开关 | 日志格式、文件布局与 IO 策略归调用方 |
| 提供 `CliError` / `toErrorShape` 与 `--json` 错误输出 | bin 发布、命令发现与聚合归各产品包 |

依赖方向：

```text
调用方（任何上层包） → @ultime/cli
```

- 依赖单向：调用方（任何上层包）→ `@ultime/cli`；本包只依赖通用设施。
- 各产品包自带 bin；本包只负责通用流程。

## 目录

| 路径 | 职责 |
|---|---|
| `src/args.ts` | `command` / `--flag` / `--key value` 解析、`FlagSpec` 与 flag 读取 |
| `src/context.ts` | `CliContext`、颜色开关与进程实现 |
| `src/error.ts` | `CliError` / `toErrorShape` / 退出码常量 |
| `src/run.ts` | `runCli`：版本 / 帮助 / 未知命令 / flags 校验 / 错误转退出码 |
| `src/style.ts` | 颜色包装：只由 `ctx.color` 决定，自研 ANSI |
| `src/index.ts` | 公共出口 |

## 反例

- 在 `run.ts` 里判断具体项目配置是否合法 —— 这是调用方命令的职责。
- 在 `args.ts` 里内置业务 flag（如 `--check`）—— 业务 flag 由命令自己解释。
