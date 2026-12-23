import type { AccessPolicy } from './policy'
import type { CommandRegistry } from './registry'
import type { Principal, TerminalIO } from './types'
import { parseCommand } from './parser'

export type ExecuteOptions = {
  raw: string
  registry: CommandRegistry
  io: TerminalIO
  signal: AbortSignal
  policy: AccessPolicy
  principal: Principal
}

export async function executeCommand(options: ExecuteOptions): Promise<void> {
  const { raw, registry, io, signal, policy, principal } = options

  io.write(raw, 'command')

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
    clear() {
      if (signal.aborted) return
      io.clear()
    },
  }

  try {
    await command.execute({
      args: parsed.args,
      raw,
      io: guardedIO,
      signal,
      principal,
      registry,
      policy,
    })
  } catch (error) {
    if (signal.aborted) return
    const message = error instanceof Error ? error.message : String(error)
    io.write(message, 'stderr')
  }
}
