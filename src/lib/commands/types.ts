import type { Principal, SessionActions } from '../auth/types'
import type { FileActions } from '../files/types'
import type { TerminalIO } from '../output/types'
import type { AccessPolicy } from './policy'
import type { CommandRegistry } from './registry'

/** Everything a command needs at execution time. */
export type CommandContext = {
  /** Parsed arguments after the command name. */
  args: string[]
  /** Original input line as typed by the user. */
  raw: string
  /** Output sink for writing results. */
  io: TerminalIO
  /** Read a password without retaining it in terminal output. Null means cancelled. */
  readPassword?(label: string): Promise<string | null>
  /** Aborted when the user presses Ctrl+C or the terminal unmounts. */
  signal: AbortSignal
  /** Current user, forwarded to the access policy. */
  principal: Principal
  /** A terminal with an externally supplied principal may have no managed session. */
  session?: SessionActions
  files?: FileActions
  /** Registry of all commands, e.g. for commands like `help`. */
  registry: CommandRegistry
  /** Access policy for filtering what the current user may see or run. */
  policy: AccessPolicy
}

/** A runnable terminal command, registered under a unique `name`. */
export type Command = {
  name: string
  description?: string
  /** Under the default policy, any one of these roles may run the command. */
  permissions?: string[]
  execute(ctx: CommandContext): void | Promise<void>
}
