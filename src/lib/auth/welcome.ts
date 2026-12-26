import { formatUtc8 } from '../utils/time.ts'
import type { Principal } from './types'

export function formatWelcome({ id, lastLogin, currentIp }: Principal) {
  const details = []
  if (lastLogin && id !== 'guest') {
    const time = formatUtc8(lastLogin.at)
    const from = lastLogin.ip ? ` from ${lastLogin.ip}` : ''
    if (time) details.push(`Last login: ${time} (UTC+8)${from}`)
  }
  if (currentIp) details.push(`Current IP: ${currentIp}`)

  return [
    `Welcome to SimTerm, ${id}!`,
    details.join('\n'),
    'Type `help` to get started.',
  ].filter(Boolean).join('\n\n')
}
