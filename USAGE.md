# 使用说明

> 定位：`@ultime/cli` 的完整用法：参数声明、默认命令、帮助与文档、错误与退出码。
> 适用版本：0.6.x
> 关系：定位与最小示例见 [README](./README.md)；AI 入口见 [`SKILLS.md`](./SKILLS.md)。

## 声明参数

给命令加 `flags` 后，参数语义由声明决定，未知参数会在执行前被拒绝：

```ts
commands: {
  deploy: {
    flags: { 'dry-run': 'boolean', config: 'string' },
    run: (args, ctx) => 0,
  },
}
```

- `boolean`：永不消费下一个 token，只接受 `--dry-run`；
- `string`：消费下一个 token，支持 `--config path` / `--config=path` / `--config ''`；
- 未声明：传了 schema 时按布尔解析，再由 `runCli` 以 `USAGE` 拒绝；不传 schema 时保持旧的自由解析；
- 同一 flag 在所有命令中的类型必须一致；命令要么全部声明 `flags`，要么全部省略。

## 默认命令

命令面有默认动作时（例如检查工具的 `run`），在 `CliSpec` 设置 `defaultCommand`：

```ts
const spec = {
  name: 'my-cli',
  version: '0.1.0',
  usage: 'my-cli [command]',
  defaultCommand: 'run',
  commands: {
    run: { flags: {}, run: (args, ctx) => 0 },
  },
}
```

无命令时执行默认命令；设置默认命令后，未注册的首个 token 也作为它的 positional（显式注册的命令优先），不再报未知命令。有默认命令时 `--` 之后全部作为 positional。`--help` / `--version` 仍走全局短路，不会误执行默认命令。

## 帮助元数据

`help` 字符串 / 函数仍然有效；需要统一排版时补可选元数据：

| 字段 | 位置 | 作用 |
|---|---|---|
| `summary` | `CommandSpec` | 全局帮助里的命令摘要 |
| `description` | `CliSpec` / `CommandSpec` | usage 后的一段说明 |
| `flagHelp` | `CliSpec` / `CommandSpec` | 按 flag 名给 `description` / `valueName` / `default` / `values`；写在 `CliSpec` 上时渲染成全局「选项」区 |
| `examples` | `CommandSpec` | 示例行，逐条列在参数后 |
| `docs` | `CommandSpec` | 关联文档主题 id，渲染成 `文档：<name> docs <id>` |
| `name` / `version` / `usage` | `CliSpec` | 帮助标题与全局用法 |

`formatHelp(spec, command?)` 是同一套排版的纯函数；`runCli` 的 `--help` 直接调用它。

- 未写任何元数据时，输出与 0.5.x 逐字节一致：全局只有 `usage`，单命令只有 `help` 或生成的 `<name> <command> [options]`。
- 参数区只在提供了 `flagHelp` 时出现；没有说明的命令不列参数。
- 生成用法会带上声明的 flag：`[--check]`、`[--config <path>]`；`flags: {}` 与未声明仍输出 `[options]`。
- 参数列宽按最长标签对齐；`default` / `values` 只做展示，不参与校验。
- `help` 函数收到 `(args, spec)`，可按 positional 生成二级帮助。

## 文档主题

文档内容由调用方提供，本包只负责查找与排版；不读盘、不解析 Markdown：

```ts
import { createDocsCommand, formatDocs, formatDoc } from '@ultime/cli'

const docs = {
  topics: [
    { id: 'config', title: '配置', summary: '配置文件与优先级', body: '第一段\n\n第二段' },
  ],
}

const spec = {
  name: 'my-cli',
  version: '0.1.0',
  usage: 'my-cli <command>',
  docs,
  commands: { docs: createDocsCommand(docs) },
}
```

- `docs` 无参数列出 `id` 与摘要；带 id 输出标题与正文，正文按行输出。
- 未知 id 抛 `CliError`（`USAGE`），提示可用主题。
- `--json` 输出 `{ topics }` 或 `{ topic }`，供脚本与 AI 消费。
- 只有注册了 `docs` 命令时，帮助才会追加文档入口。
- `formatDocs` / `formatDoc` / `findTopic` 可单独复用；`formatDocs` 的 `intro` 可替换首行文案。

## 错误与退出码

命令用 `CliError` 抛机器可读错误；普通异常退化成 `code: 'ERROR'`：

```ts
import { CliError } from '@ultime/cli'

throw new CliError('缺少 --config', {
  code: 'USAGE',
  path: '--config',
  hint: '补上 --config <path>',
})
```

| 情况 | 退出码 |
|---|---|
| 版本 / 帮助 | 0 |
| 命令返回的码 | 原样透传 |
| 命令抛普通异常 | 1，`code: 'ERROR'` |
| `CliError` | `exitCode`，默认 2（用法或配置错误） |
| 未知命令、未知参数、布尔参数带值、带值参数缺值 | 2 |

`runCli` 是异步的：版本 / 帮助 / 无命令等分支也会返回 `Promise<number>`。

- 未知命令给最近候选；没有候选时列出可用命令。
- `--json` 时错误只写 stderr：

```json
{ "error": { "code": "USAGE", "message": "缺少 --config", "path": "--config", "hint": "补上 --config <path>" } }
```

- 人类文案与 JSON 同源，由 `toErrorShape` 统一转换。
- 文本错误首行显示稳定错误码：`✗ [USAGE] 缺少 --config`；普通异常的 `ERROR` 不显示，避免噪音。`details` 只进 JSON，不在文本里猜结构。
- 颜色由 `CliContext.color` 控制；`processContext()` 按 stderr TTY、`FORCE_COLOR`、`NO_COLOR` / `NODE_DISABLE_COLORS` 与 `TERM` 计算，测试和管道输出默认无色。

AI 入口：[`llms.txt`](./llms.txt)（路由）与 [`SKILLS.md`](./SKILLS.md)（能力表）随包发布。
