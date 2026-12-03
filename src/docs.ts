/**
 * docs.ts — 文档主题的渲染与 docs 命令
 * ---------------------------------------------------------------------------
 * 内容由调用方提供，本包只做统一排版；不读盘、不解析 Markdown、不内置任何文档。
 */

import { flagBool } from './args.ts'
import { CliError, EXIT_OK } from './error.ts'
import type { CommandSpec, DocTopic, DocsSpec } from './spec.ts'

export function findTopic(spec: DocsSpec | undefined, id: string): DocTopic | undefined {
  return spec?.topics.find((topic) => topic.id === id)
}

/** 主题目录：id 与摘要按列对齐。 */
export function formatDocs(spec: DocsSpec): string {
  if (spec.topics.length === 0) return spec.intro ?? '暂无文档。'

  const lines = [spec.intro ?? '可用文档：']
  const width = Math.max(...spec.topics.map((topic) => topic.id.length))
  for (const topic of spec.topics) {
    const note = topic.summary ?? topic.title
    lines.push(`  ${topic.id.padEnd(width)}  ${note}`)
  }
  return lines.join('\n')
}

/** 单篇正文：标题、空行、正文；正文原样输出。 */
export function formatDoc(topic: DocTopic): string {
  const body = topic.body.trimEnd()
  return body ? `${topic.title}\n\n${body}` : topic.title
}

function topicIds(spec: DocsSpec): string {
  return spec.topics.map((topic) => topic.id).join(' / ')
}

/** 注册成 `docs` 命令：无参数列目录，带 id 看正文，`--json` 输出机器可读结构。 */
export function createDocsCommand(spec: DocsSpec): CommandSpec {
  return {
    summary: '查看文档主题',
    help: (_args, cli) => `${cli.name} docs [topic]`,
    flags: {},
    run: (args, ctx) => {
      const id = args.positional[0]
      const json = flagBool(args, 'json')

      if (!id) {
        if (json) {
          ctx.out(JSON.stringify({ topics: spec.topics }))
          return EXIT_OK
        }
        for (const line of formatDocs(spec).split('\n')) ctx.out(line)
        return EXIT_OK
      }

      const topic = findTopic(spec, id)
      if (!topic) {
        throw new CliError(`未知文档：${id}`, {
          code: 'USAGE',
          path: id,
          hint: `可用文档：${topicIds(spec)}`,
        })
      }

      if (json) {
        ctx.out(JSON.stringify({ topic }))
        return EXIT_OK
      }
      for (const line of formatDoc(topic).split('\n')) ctx.out(line)
      return EXIT_OK
    },
  }
}
