import type { CommandRegistry } from './registry'
import type { AccessPolicy } from './policy'

/** Visual category of an output line; controls how the line is styled. */
export type OutputKind = 'command' | 'stdout' | 'stderr' | 'system'

/** A single line rendered in the terminal output area. */
export type OutputLine = {
  id: string
  kind: OutputKind
  text: string
}

/** Output sink passed to commands; implemented by the UI layer. */
export type TerminalIO = {
  /** Append a chunk of text; partial lines are merged until a newline arrives. */
  write(chunk: string, kind?: OutputKind): void
  /** Remove all lines from the output area. */
  clear(): void
}

/** Identity of the user running the terminal, used for permission checks. */
export type Principal = {
  id: string
  roles: string[]
}

export type RoleAction = 'grant' | 'revoke'

export type SessionActions = {
  logout(): Promise<void>
  refresh?(signal: AbortSignal): Promise<Principal | null>
  changeRole?(action: RoleAction, username: string, role: string, signal: AbortSignal): Promise<Principal>
}

export type UploadedFile = {
  id: number
  name: string
  size: number
  uploaded_by: string
  uploaded_at: number
  is_lock: boolean
}

export type FileActions = {
  pickFiles(signal: AbortSignal): Promise<File[]>
  uploadFiles(files: File[], signal: AbortSignal): Promise<UploadedFile[]>
  listFiles(signal: AbortSignal): Promise<UploadedFile[]>
  downloadFile(id: number, signal: AbortSignal): Promise<File>
  saveFile(file: File): void
  setFileLock(id: number, locked: boolean, signal: AbortSignal): Promise<void>
  removeFile(id: number, signal: AbortSignal): Promise<void>
}

/** Everything a command needs at execution time. */
export type CommandContext = {
  /** Parsed arguments after the command name. */
  args: string[]
  /** Original input line as typed by the user. */
  raw: string
  /** Output sink for writing results. */
  io: TerminalIO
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
