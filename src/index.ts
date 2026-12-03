export {
  flagBool,
  flagValue,
  parseArgs,
  type FlagSpec,
  type FlagType,
  type ParseOptions,
  type ParsedArgs,
} from './args.ts'
export { processContext, type CliContext } from './context.ts'
export { createDocsCommand, findTopic, formatDoc, formatDocs } from './docs.ts'
export {
  CliError,
  EXIT_FAIL,
  EXIT_OK,
  EXIT_USAGE,
  exitCodeOf,
  toErrorShape,
  type CliErrorOptions,
  type CliErrorShape,
} from './error.ts'
export { formatHelp } from './help.ts'
export { reportError, runCli } from './run.ts'
export type { CliFlagHelp, CliSpec, CommandSpec, DocTopic, DocsSpec } from './spec.ts'
export { style, supportsColor, type StyleFormat } from './style.ts'
