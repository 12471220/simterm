export type ParsedCommand = {
  name: string
  args: string[]
}

export function parseCommand(raw: string): ParsedCommand | null {
  const tokens = raw.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return null
  const [name, ...args] = tokens
  return { name, args }
}
