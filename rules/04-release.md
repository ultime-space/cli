# 04 · 版本与发布

> 定位：CLI 设施的编译 ESM 形态、发布顺序与检查。
> 适用版本：0.6.x
> 关系：测试见 [`03-testing`](./03-testing.md)。

---

## 形态

- **编译 ESM**：`exports` 的 `import` 指向 `dist/index.js`，由 `vp pack` 生成；类型来自 `dist/index.d.ts`，包体不含 `src`。
- `engines.node >= 22.18`；浏览器侧需要打包器。
- 零第三方运行时依赖。

## 顺序

先发 `@ultime/cli`，再由依赖它的包各自发布；顺序由各自仓库执行。

## 发布前内容与边界

- 对外发布物只写做什么与归属；不写「不做」清单，没写即不做。
- 不含内部目录 / 内部路径 / 内部包名 / 路线图 / 未发布内容 / 其它产品名。
- 公开文档只写当前可用能力，不写计划、进度或内部决策。
- 代码注释只补充非显然原因、约束与平台差异，不写流程、日期、内部路径或变更日志。
- `CHANGELOG` 只写本产品；版本条目正文不重复日期。
- 新增内容逐项核对：参数、注册、上下文与退出码归本包；领域命令、IO、配置与 bin 归调用方。

## 发布前检查

- [ ] `pnpm check` / `pnpm test` 全绿
- [ ] `npm pack --dry-run` 只带 `dist` / `README.md` / `llms.txt` / `SKILLS.md` / 附属文件（不含 `tests/` / `rules/` / `evals` / `src`）
- [ ] `package.json` 版本、tag、`CHANGELOG.md` 一致
- [ ] README 的 API 与退出码表与实际一致
- [ ] AI 文档同步：`rules/` / `llms.txt` / `SKILLS.md` / `AGENTS.md` 的版本戳已更新
- [ ] 包内配套设施：`npm pack --dry-run` 含 `llms.txt` / `SKILLS.md`，且与 `exports` 对齐
- [ ] 对外内容审计：无内部路径 / 内部包名 / 路线图 / 未发布内容 / 其它产品名；无「不做」清单

## 兼容

- 0.x 阶段 API 仍可能调整；破坏性变更写进 README「版本与兼容」。
- 0.3 起 `runCli` 为异步；依赖包发布前先确认入口已 `await`。
- 不内置命令；命令归属变化不影响本包 API。
