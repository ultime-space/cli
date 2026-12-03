/**
 * spec.ts — 命令与文档的公开形状
 * ---------------------------------------------------------------------------
 * 只放类型：命令注册（CliSpec / CommandSpec）与由调用方提供的文档主题。
 * 排版在 help.ts / docs.ts，运行在 run.ts；本文件不带任何运行时逻辑。
 */

import type { FlagSpec, ParsedArgs } from './args.ts'
import type { CliContext } from './context.ts'
import type { CliError } from './error.ts'

/** 单个 flag 的说明；只描述声明，不承载业务默认值。 */
export interface CliFlagHelp {
  description?: string
  /** 带值 flag 的占位名，例如 `path` 渲染成 `--config <path>` */
  valueName?: string
  default?: string | number | boolean
  /** 可选取值；只做展示，不做校验 */
  values?: readonly string[]
}

/** 文档主题：正文由调用方提供，逐行输出，不做 Markdown 解析。 */
export interface DocTopic {
  id: string
  title: string
  summary?: string
  body: string
}

export interface DocsSpec {
  topics: readonly DocTopic[]
  /** 无主题参数时的首行；默认「可用文档：」 */
  intro?: string
}

export interface CommandSpec {
  /** 单条命令的 help；可以是函数，按 positional 生成二级帮助 */
  help?: string | ((args: ParsedArgs, spec: CliSpec) => string)
  summary?: string
  description?: string
  examples?: readonly string[]
  /** 关联的文档主题 id；取值须在 CliSpec.docs 中存在 */
  docs?: string
  flagHelp?: Record<string, CliFlagHelp>
  /** 命令级 flag 声明；声明后未知参数会被拒绝 */
  flags?: FlagSpec
  run: (args: ParsedArgs, ctx: CliContext) => number | Promise<number>
}

export interface CliSpec {
  /** 用于错误与帮助文案，例如 `my-cli` */
  name: string
  version: string
  usage: string
  description?: string
  /** 无命令时执行的默认命令；只影响分发，不改变 help / version。 */
  defaultCommand?: string
  /** 顶层选项说明；与命令无关的通用 flag 写这里，只做展示 */
  flagHelp?: Record<string, CliFlagHelp>
  /** 命令共享的文档主题；注册 docs 命令后由它渲染 */
  docs?: DocsSpec
  commands: Record<string, CommandSpec>
  /** 把领域错误转成 CliError；返回 undefined 表示保持原样 */
  mapError?: (error: unknown) => CliError | undefined
}
