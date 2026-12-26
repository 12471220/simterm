import type { TerminalIO } from '../output/types'
import type { CommandContext } from './types'
import { commandEcho, parseCommand } from './parser.ts'

export type ExecuteOptions = Omit<CommandContext, 'args'>

export async function executeCommand(options: ExecuteOptions): Promise<void> {
  const { raw, registry, io, signal, policy, principal } = options

  io.write(commandEcho(raw), 'command')

  const parsed = parseCommand(raw)
  if (!parsed) return

  const command = registry.get(parsed.name)
  if (!command || !policy.canSee(principal, command)) {
    io.write(`${parsed.name}: command not found`, 'stderr')
    return
  }
  if (!policy.canExecute(principal, command)) {
    io.write(`${parsed.name}: permission denied`, 'stderr')
    return
  }

  const guardedIO: TerminalIO = {
    write(chunk, kind = 'stdout') {
      if (signal.aborted) return
      io.write(chunk, kind)
    },
    writeProgress: io.writeProgress ? (text) => {
      if (!signal.aborted) io.writeProgress?.(text)
    } : undefined,
    writeTable: io.writeTable ? (rows) => {
      if (!signal.aborted) io.writeTable?.(rows)
    } : undefined,
    clear() {
      if (signal.aborted) return
      io.clear()
    },
  }

  try {
    await command.execute({
      ...options,
      args: parsed.args,
      io: guardedIO,
    })
  } catch (error) {
    if (signal.aborted) return
    const message = error instanceof Error ? error.message : String(error)
    io.write(message, 'stderr')
  }
}
