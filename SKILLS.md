# @ultime/cli · 可调用能力

> 定位：AI 可调用的通用命令设施。领域命令不在这里。
> 适用版本：0.6.x
> 同步基线：0.6.x（手写；API 变化时同批更新）

---

## 入口

```ts
import { createDocsCommand, flagBool, flagValue, formatDoc, formatDocs, formatHelp, findTopic, parseArgs, processContext, reportError, runCli, style, supportsColor, CliError } from '@ultime/cli'
import type {
  CliContext,
  CliFlagHelp,
  CliSpec,
  CommandSpec,
  DocTopic,
  DocsSpec,
  FlagSpec,
  FlagType,
  ParseOptions,
  ParsedArgs,
  CliErrorOptions,
  CliErrorShape,
  StyleFormat,
} from '@ultime/cli'
```

| 能力 | 输入 | 输出 |
|---|---|---|
| `parseArgs(argv, options?)` | 字符串数组 + 可选 `flags` schema | `{ command, flags, positional }` |
| `flagBool(args, name)` | 解析结果 + flag 名 | 是否显式为 `true` |
| `flagValue(args, name)` | 解析结果 + flag 名 | 字符串或 `undefined`；缺值抛 `CliError` |
| `runCli(spec, argv, ctx?)` | `CliSpec` + 参数 | `Promise<退出码>`；版本 / 帮助 / 未知命令 / 校验 / 错误由它处理 |
| `formatHelp(spec, command?, args?)` | `CliSpec` + 命令名 | 全局或单命令帮助文本；未写元数据时与旧输出一致 |
| `createDocsCommand(docs)` | `DocsSpec` | 注册成 `docs` 命令；列目录、看正文、`--json` 输出结构 |
| `formatDocs(spec)` | `DocsSpec` | 主题目录文本 |
| `formatDoc(topic)` | `DocTopic` | 标题 + 正文文本 |
| `findTopic(spec, id)` | `DocsSpec` + id | `DocTopic` 或 `undefined` |
| `reportError(ctx, error, json)` | 上下文 + 任意异常 + 是否 JSON | 统一错误输出 |
| `exitCodeOf(error)` | 任意异常 | `CliError.exitCode` 或 1 |
| `processContext()` | — | `{ cwd, out, err, color }` |
| `style(enabled, format, text)` | 是否着色 + `red` / `yellow` / `dim` + 文案 | 带色或原文 |
| `supportsColor(stream?, env?)` | 输出流 + 环境变量 | 是否启用颜色 |
| `CliError(message, options)` | 文案 + `code` / `path` / `hint` / `details` / `exitCode` | 可被 `runCli` 统一输出的错误 |
| `toErrorShape(error)` | 任意异常 | `{ code, message, path?, hint?, details? }` |

## `CliSpec`

```ts
{
  name: string
  version: string
  usage: string
  description?: string
  defaultCommand?: string
  flagHelp?: Record<string, {
    description?: string
    valueName?: string
    default?: string | number | boolean
    values?: string[]
  }>
  docs?: { topics: Array<{ id: string; title: string; summary?: string; body: string }>; intro?: string }
  commands: Record<string, {
    help?: string | ((args: ParsedArgs, spec: CliSpec) => string)
    summary?: string
    description?: string
    examples?: string[]
    docs?: string
    flagHelp?: Record<string, {
      description?: string
      valueName?: string
      default?: string | number | boolean
      values?: string[]
    }>
    flags?: Record<string, 'boolean' | 'string'>
    run(args, ctx): number | Promise<number>
  }>
  mapError?: (error: unknown) => CliError | undefined
}
```

## 错误语义

- 未知命令：未设置 `defaultCommand` 时 `err` 写错误与候选、`out` 写 usage，返回 2；设置后未注册 token 转入默认命令的 positional；
- 无命令：设置 `defaultCommand` 时执行它；否则 `out` 写 usage，返回 2；
- 未知参数 / 布尔参数带值 / 带值参数缺值：`CliError`（`USAGE`），返回 2；
- 普通异常：`err` 写 message，`code: 'ERROR'`，返回 1；文本不显示 `[ERROR]`；
- `CliError`：带 `code` / `path` / `hint`，返回 `exitCode`（默认 2）；文本首行 `✗ [CODE] message`，`details` 只进 JSON；
- 颜色：只由 `ctx.color` 控制；`processContext()` 按 stderr TTY 与环境变量计算，其余上下文默认无色；
- `--json`：错误以 `{ "error": { … } }` 只写 stderr；
- 版本 / 帮助：返回 0，不执行命令；帮助走 `formatHelp`，元数据缺省时与旧输出一致；
- 文档：`createDocsCommand` 的未知主题报 `USAGE` 并列出可用主题；`--json` 输出 `{ topics }` 或 `{ topic }`。

## 边界

- 参数解析与命令级校验是通用设施；业务 flag 由调用方声明。
- 声明 `flags` 后未知参数会被拒绝；未声明时保持旧的自由解析。
- 帮助与文档只做排版：元数据与正文由调用方提供，本包不读盘、不解析 Markdown。

## 反例

- 把 `--check` 当成 cli 内置 flag：它属于调用方的命令。
- 在 cli 里读具体项目配置：IO 与配置语义属于调用方命令。
- 在 cli 里发现或聚合其他包的 bin：每个包自带入口，本包不发 bin。
- 把产品文档正文写进 cli：正文随产品发布，本包只提供 `DocTopic` 形状与渲染。
