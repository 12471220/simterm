import type { CommandRegistry } from './registry'
import type { AccessPolicy } from './policy'

export type OutputKind = 'command' | 'stdout' | 'stderr' | 'system'

export type OutputLine = {
  id: string
  kind: OutputKind
  text: string
}

export type TerminalIO = {
  write(chunk: string, kind?: OutputKind): void
  clear(): void
}

export type Principal = {
  id: string
  roles: string[]
}

export type CommandContext = {
  args: string[]
  raw: string
  io: TerminalIO
  signal: AbortSignal
  principal: Principal
  registry: CommandRegistry
  policy: AccessPolicy
}

export type Command = {
  name: string
  description?: string
  permissions?: string[]
  execute(ctx: CommandContext): void | Promise<void>
}
