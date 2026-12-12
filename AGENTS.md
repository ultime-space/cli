# AGENTS.md — @ultime/cli

> 给在本仓库工作的 AI 与协作者：入口、可写 / 只读、红线与验收。
> 适用版本：0.6.x

## 先读

1. [`README.md`](./README.md) — 通用设施 API 与边界。
2. [`rules/README.md`](./rules/README.md) — 本包开发规范。
3. [`llms.txt`](./llms.txt) — AI 索引；能力表见 [`SKILLS.md`](./SKILLS.md)。
4. [`src/run.ts`](./src/run.ts) — 命令注册与退出码。
5. [`rules/04-release.md`](./rules/04-release.md) — 发布前内容边界、版本、产物与检查清单。

## 可写 / 只读

| 路径 | 条件 |
|---|---|
| `src/args.ts` / `src/context.ts` / `src/run.ts` / `src/help.ts` / `src/docs.ts` / `src/style.ts` | 通用设施；保持零依赖 |
| `src/spec.ts` / `src/index.ts` | 公开形状与出口；新增 API 同步 README / `SKILLS.md` / `USAGE.md` |
| `tests/**` | 与 API 改动同批 |
| `rules/` / `llms.txt` / `SKILLS.md` | 随版本同批更新 |

只读：`node_modules/**`；调用方包的源码与产物。

## 红线

- **零领域依赖**：不 import 任何领域包；不内置具体命令。
- **命令归调用方**：每个产品包自带入口；本包只提供注册与分发的通用设施。
- **IO 归命令**：读盘写盘与配置路径由命令决定。
- **不引第三方解析 / 着色库**：`parseArgs` 与 ANSI 着色都保持零依赖；颜色由 `CliContext.color` 控制。
- **runCli 异步**：命令返回 `number | Promise<number>`；入口必须 `await` 后再赋给 `process.exitCode`。
- **开发方式**：测试先行；文档简洁、机制优先；review 节点与判定见「流程」。
- **API 变化同步**：`runCli` / `ParsedArgs` / `FlagSpec` / `CliContext` 变化，或新增公共出口时，同步 README、`SKILLS.md` 与测试。
- **内容边界**：先按本包定位与受众审内容；发布物不含内部路径 / 内部包名 / 路线图 / 未发布内容 / 其它产品名。
- **只写做什么**：README / DESIGN / features / usage 只写负责范围与归属，不写「不做」清单；没写即不做。
- **代码优先自描述**：注释只补充非显然原因、约束与平台差异，不写流程、日期、内部路径或变更日志。

## 流程

- 分支与合并：一个主题一个分支；合并前 rebase 到 `main`，合并后删除分支。
- review：计划定案、提交前、发布后各一次；交给独立 reviewer（可由子 agent 担任），作者逐条判断真问题与误报，不盲从；结论写入 PR 或 `CHANGELOG`。
- 版本与发布：包版本、tag 与 `CHANGELOG` 一致，tag 指向 `main`，由 CI 发布；发布前检查见 [`rules/04-release.md`](./rules/04-release.md)。

## 验证

```bash
pnpm check
pnpm test
```

没跑或没跑通时，必须说明是哪一条、为什么。
