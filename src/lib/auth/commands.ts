import type { Command } from '../commands/types'
import type { Principal, RoleAction } from './types'

function formatPrincipal({ id, roles }: Principal) {
  return roles.length ? `${id}, [${roles.join(', ')}]` : id
}

const whoami: Command = {
  name: 'whoami',
  description: 'Refresh and show the current username and roles',
  async execute({ io, principal, session, signal }) {
    const latest = principal.id === 'guest' ? principal : await session?.refresh?.(signal)
    io.write(`${formatPrincipal(latest ?? principal)}\n`)
  },
}

function roleCommand(action: RoleAction): Command {
  return {
    name: action,
    description: `${action} <username> <role> (admin)`,
    permissions: ['admin'],
    async execute({ raw, io, session, signal }) {
      const target = raw.trim().slice(action.length).trim()
      const match = /^(?:"([^"]+)"|([^"\s]+))\s+(?:"([^"]+)"|([^"\s]+))$/.exec(target)
      if (!match) throw new Error(`Usage: ${action} <username> <role>`)
      if (!session?.changeRole) throw new Error('Role management unavailable.')
      if (signal.aborted) return
      const updated = await session.changeRole(action, match[1] ?? match[2], match[3] ?? match[4], signal)
      io.write(`${formatPrincipal(updated)}\n`)
    },
  }
}

export const logout: Command = {
  name: 'logout',
  description: 'End the current session',
  async execute({ session, io }) {
    if (!session) {
      io.write('logout: No active session.', 'stderr')
      return
    }
    try {
      await session.logout()
    } catch {
      io.write('logout: Could not end session. Try again.', 'stderr')
    }
  },
}

export const accountCommands: Command[] = [whoami, roleCommand('grant'), roleCommand('revoke')]
