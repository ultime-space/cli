/**
 * help.ts — 帮助排版（纯函数）
 * ---------------------------------------------------------------------------
 * 只排版：命令清单、用法、参数、示例与文档入口。
 * 未写元数据时沿用旧输出；写了元数据时按同一套列宽规则对齐。
 */

import type { FlagSpec, ParsedArgs } from './args.ts'
import type { CliFlagHelp, CliSpec, CommandSpec } from './spec.ts'
import { findTopic } from './docs.ts'

const EMPTY_ARGS: ParsedArgs = { command: '', flags: {}, positional: [] }

function pad(text: string, width: number): string {
  return text.length >= width ? text : text + ' '.repeat(width - text.length)
}

function rowsWithNote(cells: readonly (readonly [string, string])[]): string[] {
  const width = Math.max(...cells.map(([label]) => label.length))
  return cells.map(([label, note]) => (note ? `  ${pad(label, width)}  ${note}` : `  ${label}`))
}

function flagNote(help: CliFlagHelp | undefined): string {
  if (!help) return ''
  const parts: string[] = []
  if (help.description) parts.push(help.description)
  if (help.default !== undefined) parts.push(`默认 ${String(help.default)}`)
  if (help.values?.length) parts.push(`可选：${help.values.join(' / ')}`)
  return parts.join('；')
}

function flagLabel(flag: string, type: string | undefined, help: CliFlagHelp | undefined): string {
  if (type !== 'string' && !help?.valueName) return `--${flag}`
  return `--${flag} <${help?.valueName ?? 'value'}>`
}

/** 参数行：先按 flags 声明顺序，再补只有说明的 flag；没有 flagHelp 时整段省略。 */
function flagRows(source: { flags?: FlagSpec; flagHelp?: Record<string, CliFlagHelp> }): string[] {
  if (!source.flagHelp || Object.keys(source.flagHelp).length === 0) return []

  const rows: Array<readonly [string, string]> = []
  const declared = new Set<string>()

  for (const [flag, type] of Object.entries(source.flags ?? {})) {
    declared.add(flag)
    rows.push([flagLabel(flag, type, source.flagHelp[flag]), flagNote(source.flagHelp[flag])])
  }
  for (const [flag, help] of Object.entries(source.flagHelp)) {
    if (declared.has(flag)) continue
    rows.push([flagLabel(flag, undefined, help), flagNote(help)])
  }

  return rowsWithNote(rows)
}

/** 未写 help 时按 flags 声明生成用法；空声明保持旧的 `[options]`。 */
function generatedUsage(name: string, command: string, spec: CommandSpec): string {
  const entries = Object.entries(spec.flags ?? {})
  if (entries.length === 0) return `${name} ${command} [options]`
  const parts = entries.map(([flag, type]) => `[${flagLabel(flag, type, spec.flagHelp?.[flag])}]`)
  return `${name} ${command} ${parts.join(' ')}`
}

function formatGlobal(spec: CliSpec): string {
  const lines = [spec.usage]

  if (spec.description) lines.push('', spec.description)

  const entries = Object.entries(spec.commands)
  const rows = entries.map(([name, command]) => [name, command.summary ?? ''] as const)
  if (rows.some(([, summary]) => summary.length > 0)) {
    const width = Math.max(...rows.filter(([, summary]) => summary).map(([name]) => name.length))
    lines.push('', '命令：')
    for (const [name, summary] of rows) lines.push(summary ? `  ${pad(name, width)}  ${summary}` : `  ${name}`)
  }

  const options = flagRows(spec)
  if (options.length > 0) lines.push('', '选项：', ...options)

  if (spec.docs?.topics.length && Object.hasOwn(spec.commands, 'docs')) {
    lines.push('', `文档：${spec.name} docs [topic]`)
  }

  return lines.join('\n')
}

function formatCommand(spec: CliSpec, name: string, command: CommandSpec, args: ParsedArgs): string {
  const usage =
    typeof command.help === 'function'
      ? command.help(args, spec)
      : (command.help ?? generatedUsage(spec.name, name, command))

  const lines = [usage]

  if (command.description) lines.push('', command.description)

  const flags = flagRows(command)
  if (flags.length > 0) lines.push('', '参数：', ...flags)

  if (command.examples?.length) lines.push('', '示例：', ...command.examples.map((example) => `  ${example}`))

  const topic = command.docs ? findTopic(spec.docs, command.docs) : undefined
  if (topic && Object.hasOwn(spec.commands, 'docs')) {
    lines.push('', `文档：${spec.name} docs ${topic.id}`)
  }

  return lines.join('\n')
}

/** 全局 help（不传命令）或单命令 help；未知命令回落到全局 usage。 */
export function formatHelp(spec: CliSpec, commandName?: string, args: ParsedArgs = EMPTY_ARGS): string {
  if (!commandName || !Object.hasOwn(spec.commands, commandName)) return formatGlobal(spec)
  return formatCommand(spec, commandName, spec.commands[commandName]!, args)
}
