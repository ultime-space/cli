# cli

**通用命令行设施**：参数解析、命令注册、上下文与退出码。零领域依赖，不内置任何具体命令。

[![license](https://img.shields.io/badge/license-MIT-black)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D22.18-black)](./package.json)

```bash
pnpm add @ultime/cli
```

需要 Node >= 22.18；包发的是编译后的 ESM（`dist/`），类型来自 `dist/*.d.ts`。

## 用它做什么

包作者只写自己的命令，参数、help、未知命令与退出码交给本包：

```ts
import { flagBool, flagValue, processContext, runCli } from '@ultime/cli'

const spec = {
  name: 'my-cli',
  version: '0.1.0',
  usage: 'my-cli <command>',
  commands: {
    build: {
      help: 'my-cli build [--check] [--config <path>]',
      flags: { check: 'boolean', config: 'string' },
      run: (args, ctx) => {
        ctx.out(`check=${flagBool(args, 'check')} config=${flagValue(args, 'config') ?? '-'}`)
        return 0
      },
    },
  },
}

process.exitCode = await runCli(spec, process.argv.slice(2), processContext())
```

命令可以返回 `number`，也可以返回 `Promise<number>`；`runCli` 会等待结果。

## 帮助与文档

命令可以只给 `help` 字符串；也可以给 `summary` / `description` / `flagHelp` / `examples` / `docs`，由 `formatHelp` 统一排版，所有产品共用同一套列宽与顺序：

```ts
import { createDocsCommand, formatHelp } from '@ultime/cli'

const docs = { topics: [{ id: 'config', title: '配置', body: '配置文件与优先级。' }] }

const spec = {
  name: 'my-cli',
  version: '0.1.0',
  usage: 'my-cli <command>',
  docs,
  commands: {
    docs: createDocsCommand(docs),
    build: {
      summary: '生成产物',
      flags: { check: 'boolean', config: 'string' },
      flagHelp: { config: { description: '配置文件', valueName: 'path', default: './config.json' } },
      docs: 'config',
      run: () => 0,
    },
  },
}

formatHelp(spec) // 命令清单 + 摘要 + 文档入口
formatHelp(spec, 'build') // 用法 + 参数 + 文档入口
```

文档内容由调用方提供，`createDocsCommand` 只负责查找与排版；正文按纯文本逐行输出，`--json` 时输出 `{ topics }` 或 `{ topic }`。

## 出口

| 入口 | 提供 |
|---|---|
| `@ultime/cli` | `parseArgs` / `flagBool` / `flagValue` / `runCli` / `reportError` / `processContext` / `formatHelp` / `formatDocs` / `formatDoc` / `findTopic` / `createDocsCommand` / `CliError` / `toErrorShape` / `exitCodeOf` / `style` / `supportsColor` / `EXIT_OK` / `EXIT_FAIL` / `EXIT_USAGE` / `CliContext` / `CliSpec` / `CommandSpec` / `CliFlagHelp` / `DocTopic` / `DocsSpec` / `FlagType` / `FlagSpec` / `ParseOptions` / `ParsedArgs` / `CliErrorOptions` / `CliErrorShape` / `StyleFormat` |

`parseArgs` 只认 `command`、`--flag`、`--key value` / `--key=value`；`-h/--help`、`-v/--version` 与 `--json` 是保留 flag。`--` 之后全部按 positional 处理，`--key ""` 保留空字符串。

## 文档

| 文件 | 回答什么 |
|---|---|
| 本页 | 定位、最小示例、出口、边界与版本 |
| [USAGE](./USAGE.md) | 参数声明、默认命令、错误与退出码、目录约定 |
| [SKILLS](./SKILLS.md) | AI 可调用的入口、类型与退出码 |
| [llms.txt](./llms.txt) | AI 索引：能力、入口与文档路由 |

## 边界

- **零领域依赖**：不 import 任何领域包，也不认识具体业务对象。
- **不引第三方解析 / 着色库**：解析用零依赖实现，着色用自研 ANSI；颜色由 `CliContext.color` 决定，不在输出时二次探测终端。Node 内置 `util.parseArgs` 表达不了自由 `--key value` 与命令级 flag schema，暂不切换。
- **命令归调用方**：具体命令由调用方包注册并各自发布 bin；本包只提供注册与分发的通用设施。
- **IO 归命令**：读盘写盘与配置路径由命令决定；本包只提供 `cwd` 与 `out/err`。

## 目录

```text
src/
  args.ts      参数解析（纯函数）、flag schema 与读取
  context.ts   命令上下文（cwd / out / err / color）与进程实现
  docs.ts      文档主题渲染与 docs 命令
  error.ts     机器可读错误、退出码与统一转换
  help.ts      帮助排版（命令清单、用法、参数、示例、文档入口）
  run.ts       命令注册、flags 校验、help、未知命令与退出码
  spec.ts      命令与文档的公开形状
  style.ts     颜色包装（自研 ANSI，三个语义色）
  index.ts     公共出口
tests/         参数、运行时、帮助与文档、声明校验与包内容边界
```

## 版本与兼容

- 0.6.0：新增 `formatHelp` 与结构化 help 元数据（`summary` / `description` / `flagHelp` / `examples` / `docs`）；新增文档主题 `DocTopic` / `DocsSpec` 与 `createDocsCommand` / `formatDocs` / `formatDoc` / `findTopic`。不写元数据时帮助输出与 0.5.x 逐字节一致；`help` 函数可拿到第二个参数 `CliSpec`。
- 0.5.3：发布前检查与对外内容边界同步到包内规范；API 与退出码不变。
- 0.5.2：包内脚本改用 `vp run` 入口，去掉对 pnpm 二进制的硬依赖；API 与退出码不变。
- 0.5.1：README 改为入口卡，参数与错误细节下沉到 [USAGE.md](./USAGE.md)；API 与退出码不变。
- 当前 `0.6.x`；0.x 阶段 API 仍可能调整。
- 0.5 新增：文本错误显示 `[CODE]`，新增 `CliContext.color` 与 `style` / `supportsColor` 导出；`--json` 结构不变。
- 退出码语义：0 成功 / 1 命令执行失败 / 2 用法或配置错误；这是 0.2 起的新约定，升级时按本节目迁移。
- 0.4 新增 `CliSpec.defaultCommand`：无命令时执行默认命令；未注册的首个 token 转为它的 positional，显式命令优先；有默认命令时 `--` 之后全部按 positional 处理。
- 0.3 的破坏性变更：`runCli` 改为异步；声明 `flags` 后未知参数与缺值会被拒绝。迁移方式：入口改成 `process.exitCode = await runCli(...)`，并给命令补 `flags`；不补 `flags` 的命令仍按旧规则解析。
- 破坏性变更写进 [CHANGELOG](./CHANGELOG.md)，并在本节目说明迁移方式。
- 发布顺序：本包是基础设施，先于依赖它的包。

## 许可

MIT，见 [LICENSE](./LICENSE)。
