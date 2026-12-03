import { describe, expect, it } from 'vite-plus/test'
import {
  createDocsCommand,
  EXIT_OK,
  EXIT_USAGE,
  formatDoc,
  formatDocs,
  formatHelp,
  runCli,
  type CliContext,
  type CliSpec,
  type DocsSpec,
} from '../src/index.ts'

function collector(): { ctx: CliContext; out: string[]; err: string[] } {
  const out: string[] = []
  const err: string[] = []
  return { ctx: { cwd: '/demo', out: (line) => out.push(line), err: (line) => err.push(line) }, out, err }
}

const docs: DocsSpec = {
  topics: [
    { id: 'config', title: '配置', summary: '配置文件与优先级', body: '第一段\n\n第二段' },
    { id: 'exit', title: '退出码', body: '0 成功' },
  ],
}

const rich: CliSpec = {
  name: 'demo',
  version: '1.2.3',
  usage: 'demo <command>',
  description: '通用命令行设施示例。',
  docs,
  commands: {
    docs: createDocsCommand(docs),
    build: {
      summary: '生成产物',
      description: '按配置生成产物。',
      flags: { check: 'boolean', config: 'string' },
      flagHelp: {
        check: { description: '只比对不写盘' },
        config: { description: '配置文件', valueName: 'path', default: './config.json', values: ['a.json', 'b.json'] },
      },
      examples: ['demo build --check', 'demo build --config a.json'],
      docs: 'config',
      run: () => EXIT_OK,
    },
    init: { summary: '写一份配置', flags: {}, run: () => EXIT_OK },
  },
}

const plain: CliSpec = {
  name: 'demo',
  version: '1.2.3',
  usage: 'demo <command>',
  commands: {
    echo: { help: 'demo echo [--text]', run: () => EXIT_OK },
    status: { run: () => EXIT_OK },
  },
}

describe('cli · help 兼容', () => {
  it('没有元数据时与 0.5 输出逐字节一致', () => {
    expect(formatHelp(plain)).toBe('demo <command>')
    expect(formatHelp(plain, 'echo')).toBe('demo echo [--text]')
    expect(formatHelp(plain, 'status')).toBe('demo status [options]')
    expect(formatHelp(plain, 'missing')).toBe('demo <command>')
  })

  it('未声明的命令仍然回落到全局 usage', async () => {
    const { ctx, out } = collector()
    expect(await runCli(plain, ['--help'], ctx)).toBe(EXIT_OK)
    expect(await runCli(plain, ['constructor', '--help'], ctx)).toBe(EXIT_OK)
    expect(out).toEqual(['demo <command>', 'demo <command>'])
  })
})

describe('cli · 全局 help', () => {
  it('列出命令摘要、说明与文档入口', () => {
    expect(formatHelp(rich)).toBe(
      [
        'demo <command>',
        '',
        '通用命令行设施示例。',
        '',
        '命令：',
        '  docs   查看文档主题',
        '  build  生成产物',
        '  init   写一份配置',
        '',
        '文档：demo docs [topic]',
      ].join('\n'),
    )
  })

  it('没有 docs 命令时不输出文档入口', () => {
    const withoutDocs: CliSpec = {
      name: 'demo',
      version: '1.2.3',
      usage: 'demo <command>',
      docs,
      commands: { ping: { summary: '连通性检查', run: () => EXIT_OK } },
    }
    expect(formatHelp(withoutDocs)).toBe(['demo <command>', '', '命令：', '  ping  连通性检查'].join('\n'))
  })

  it('顶层 flagHelp 渲染为选项区，排在命令后', () => {
    const spec: CliSpec = {
      name: 'demo',
      version: '1.2.3',
      usage: 'demo [command] [options]',
      flagHelp: {
        config: { description: '配置文件', valueName: 'path' },
        quiet: { description: '只显示错误' },
      },
      commands: { run: { summary: '运行检查', flags: {}, run: () => EXIT_OK } },
    }
    expect(formatHelp(spec)).toBe(
      [
        'demo [command] [options]',
        '',
        '命令：',
        '  run  运行检查',
        '',
        '选项：',
        '  --config <path>  配置文件',
        '  --quiet          只显示错误',
      ].join('\n'),
    )
  })
})

describe('cli · 命令 help', () => {
  it('按 flags 生成用法，并输出说明、参数、示例与文档', () => {
    expect(formatHelp(rich, 'build')).toBe(
      [
        'demo build [--check] [--config <path>]',
        '',
        '按配置生成产物。',
        '',
        '参数：',
        '  --check          只比对不写盘',
        '  --config <path>  配置文件；默认 ./config.json；可选：a.json / b.json',
        '',
        '示例：',
        '  demo build --check',
        '  demo build --config a.json',
        '',
        '文档：demo docs config',
      ].join('\n'),
    )
  })

  it('显式 help 字符串优先于生成用法', () => {
    const spec: CliSpec = {
      name: 'demo',
      version: '1.2.3',
      usage: 'demo <command>',
      commands: {
        deploy: {
          help: 'demo deploy [--force]',
          flags: { force: 'boolean' },
          flagHelp: { force: { description: '跳过确认' } },
          run: () => EXIT_OK,
        },
      },
    }
    expect(formatHelp(spec, 'deploy')).toBe(['demo deploy [--force]', '', '参数：', '  --force  跳过确认'].join('\n'))
  })

  it('没有说明的参数只写标签，不留尾随空格', () => {
    const spec: CliSpec = {
      name: 'demo',
      version: '1.2.3',
      usage: 'demo <command>',
      commands: {
        deploy: {
          flags: { target: 'string', dry: 'boolean' },
          flagHelp: { target: { description: '目标' }, dry: {} },
          run: () => EXIT_OK,
        },
      },
    }
    expect(formatHelp(spec, 'deploy')).toBe(
      ['demo deploy [--target <value>] [--dry]', '', '参数：', '  --target <value>  目标', '  --dry'].join('\n'),
    )
  })

  it('声明了 flags 但没有 flagHelp 时不列参数，保持旧输出', () => {
    const spec: CliSpec = {
      name: 'demo',
      version: '1.2.3',
      usage: 'demo <command>',
      commands: {
        deploy: { flags: { target: 'string' }, run: () => EXIT_OK },
      },
    }
    expect(formatHelp(spec, 'deploy')).toBe('demo deploy [--target <value>]')
  })

  it('help 函数拿到解析结果与 spec', async () => {
    const spec: CliSpec = {
      name: 'demo',
      version: '1.2.3',
      usage: 'demo <command>',
      commands: {
        new: {
          flags: {},
          help: (args, cli) => (args.positional[0] === 'page' ? `${cli.name} new page` : `${cli.name} new`),
          run: () => EXIT_OK,
        },
      },
    }
    const { ctx, out } = collector()
    expect(await runCli(spec, ['new', 'page', '--help'], ctx)).toBe(EXIT_OK)
    expect(out).toEqual(['demo new page'])
  })
})

describe('cli · 文档主题', () => {
  it('列目录与单篇正文', () => {
    expect(formatDocs(docs)).toBe(['可用文档：', '  config  配置文件与优先级', '  exit    退出码'].join('\n'))
    expect(formatDoc(docs.topics[0]!)).toBe('配置\n\n第一段\n\n第二段')
  })

  it('docs 命令逐行输出正文', async () => {
    const { ctx, out } = collector()
    expect(await runCli(rich, ['docs', 'config'], ctx)).toBe(EXIT_OK)
    expect(out).toEqual(['配置', '', '第一段', '', '第二段'])
  })

  it('docs 命令无主题时列目录，--json 输出机器可读结构', async () => {
    const listed = collector()
    expect(await runCli(rich, ['docs'], listed.ctx)).toBe(EXIT_OK)
    expect(listed.out).toEqual(['可用文档：', '  config  配置文件与优先级', '  exit    退出码'])

    const json = collector()
    expect(await runCli(rich, ['docs', '--json'], json.ctx)).toBe(EXIT_OK)
    expect(JSON.parse(json.out.join('\n'))).toEqual({ topics: docs.topics })

    const single = collector()
    expect(await runCli(rich, ['docs', 'exit', '--json'], single.ctx)).toBe(EXIT_OK)
    expect(JSON.parse(single.out.join('\n'))).toEqual({ topic: docs.topics[1] })
  })

  it('未知主题报用法错误并给出可用主题', async () => {
    const { ctx, err } = collector()
    expect(await runCli(rich, ['docs', 'nope'], ctx)).toBe(EXIT_USAGE)
    expect(err.join('\n')).toContain('未知文档：nope')
    expect(err.join('\n')).toContain('config')
  })
})
