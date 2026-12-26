import type { Command } from '../commands/types'
import { parseUsername } from '../commands/parser.ts'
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

const useradd: Command = {
  name: 'useradd',
  description: 'Create an account with no roles: useradd <username>',
  async execute({ raw, io, session, readPassword, signal }) {
    const username = parseUsername(raw)
    if (!username) throw new Error('Usage: useradd <username>')
    if (username.toLowerCase() === 'guest') throw new Error('Guest is reserved.')
    if (!session?.addUser || !readPassword) throw new Error('User creation unavailable.')
    if (signal.aborted) return
    const password = await readPassword(`Password for ${username}:`)
    if (signal.aborted || password === null) return
    if (!password) throw new Error('Password cannot be empty.')
    const confirmation = await readPassword('Confirm password:')
    if (signal.aborted || confirmation === null) return
    if (confirmation !== password) throw new Error('Passwords do not match.')
    const created = await session.addUser(username, password, signal)
    io.write(`Created user ${created.id}.\n`)
  },
}

const userlist: Command = {
  name: 'userlist',
  description: 'List registered users and their roles (admin)',
  permissions: ['admin'],
  async execute({ args, io, session, signal }) {
    if (args.length) throw new Error('Usage: userlist')
    if (!session?.listUsers) throw new Error('User listing unavailable.')
    const users = await session.listUsers(signal)
    io.write(users.length ? users.map(formatPrincipal).join('\n') + '\n' : 'No users.\n')
  },
}

const userdel: Command = {
  name: 'userdel',
  description: 'Delete another account and end its sessions: userdel <username> (admin)',
  permissions: ['admin'],
  async execute({ raw, io, principal, session, signal }) {
    const username = parseUsername(raw)
    if (!username) throw new Error('Usage: userdel <username>')
    if (username.toLowerCase() === 'guest') throw new Error('Guest is reserved.')
    if (username === principal.id) throw new Error('You cannot delete your own account.')
    if (!session?.deleteUser) throw new Error('User deletion unavailable.')
    if (signal.aborted) return
    await session.deleteUser(username, signal)
    io.write(`Deleted user ${username}.\n`)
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

export const accountCommands: Command[] = [
  whoami, useradd, userlist, userdel, roleCommand('grant'), roleCommand('revoke'),
]
