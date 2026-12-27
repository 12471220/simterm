import { formatLoginTime } from '../utils/time.ts'
import type { Principal } from './types'

export function formatWelcome({ id, lastLogin, currentIp }: Principal) {
  const details = []
  let welcomeInfo:String
  if ( id != 'guest' )
    welcomeInfo=`Welcome back, ${id}!`
  else
    welcomeInfo=`Welcome to SimTerm, guest!`

  if (lastLogin && id !== 'guest') {
    const time = formatLoginTime(lastLogin.at)
    const from = lastLogin.ip ? ` from ${lastLogin.ip}` : ''
    if (time) details.push(`Last login: ${time}${from}`)
  }
  if (currentIp) details.push(`Current IP: ${currentIp}`)

  return [
    welcomeInfo,
    details.join('\n'),
    'Type `help` to get started.',
  ].filter(Boolean).join('\n\n')
}
