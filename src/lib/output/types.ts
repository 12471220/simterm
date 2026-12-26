/** Visual category of an output line; controls how the line is styled. */
export type OutputKind = 'command' | 'stdout' | 'stderr' | 'system'

/** A single line rendered in the terminal output area. */
export type OutputLine = {
  id: string
  kind: OutputKind
  text: string
  rows?: string[][]
}

/** Output sink passed to commands; implemented by the UI layer. */
export type TerminalIO = {
  /** Append a chunk of text; partial lines are merged until a newline arrives. */
  write(chunk: string, kind?: OutputKind): void
  /** Replace the current status while a command is running. */
  writeProgress?(text: string): void
  /** Remove all lines from the output area. */
  writeTable?(rows: string[][]): void
  clear(): void
}
