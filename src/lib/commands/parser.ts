export type ParsedCommand = {
  name: string
  args: string[]
}

export function parseAddUserName(raw: string): string | undefined {
  const match = /^adduser\s+(?:"([^"]+)"|([^"\s]+))$/.exec(raw.trim())
  return (match?.[1] ?? match?.[2])?.trim()
}

/** Keep valid commands intact, but never echo an accidental inline password. */
export function commandEcho(raw: string): string {
  return /^\s*adduser\s/.test(raw) && !parseAddUserName(raw) ? 'adduser' : raw
}

export function parseCommand(raw: string): ParsedCommand | null {
  const tokens = raw.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return null
  const [name, ...args] = tokens
  return { name, args }
}
