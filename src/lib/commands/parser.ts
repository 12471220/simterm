export type ParsedCommand = {
  name: string
  args: string[]
}

export function parseUsername(raw: string): string | undefined {
  const match = /^\S+\s+(?:"((?:[^"]|"")+)"|([^"\s]+))$/.exec(raw.trim())
  return match?.[1]?.replaceAll('""', '"').trim() ?? match?.[2]
}

/** Keep valid commands intact, but never echo an accidental inline password. */
export function commandEcho(raw: string): string {
  const registration = /^\s*(useradd|adduser)\s/.exec(raw)
  return registration && !parseUsername(raw) ? registration[1] : raw
}

export function parseCommand(raw: string): ParsedCommand | null {
  const tokens = raw.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return null
  const [name, ...args] = tokens
  return { name, args }
}
