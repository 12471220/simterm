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
  description: 'List account IDs, usernames and roles (admin)',
  permissions: ['admin'],
  async execute({ args, io, session, signal }) {
    if (args.length) throw new Error('Usage: userlist')
    if (!session?.listUsers) throw new Error('User listing unavailable.')
    const users = await session.listUsers(signal)
    if (!users.length) return io.write('No users.\n')
    const rows = [
      ['ID', 'USERNAME', 'ROLES'],
      ...users.map(({ id, username, roles }) => [String(id), username, roles.join(', ') || '-']),
    ]
    if (io.writeTable) io.writeTable(rows)
    else io.write(rows.map(row => row.join('  ')).join('\n') + '\n')
  },
}

const rolelist: Command = {
  name: 'rolelist',
  description: 'List role IDs, names and descriptions (admin)',
  permissions: ['admin'],
  async execute({ args, io, session, signal }) {
    if (args.length) throw new Error('Usage: rolelist')
    if (!session?.listRoles) throw new Error('Role listing unavailable.')
    const roles = await session.listRoles(signal)
    if (signal.aborted) return
    if (!roles.length) return io.write('No roles.\n')
    const rows = [
      ['ID', 'ROLE NAME', 'DESCRIPTION'],
      ...roles.map(({ id, name, description }) => [String(id), name, description || '-']),
    ]
    if (io.writeTable) io.writeTable(rows)
    else io.write(rows.map(row => row.join('  ')).join('\n') + '\n')
  },
}

const userdel: Command = {
  name: 'userdel',
  description: 'Delete another account: userdel <username> or userdel --id <id> (admin)',
  permissions: ['admin'],
  async execute({ raw, args, io, principal, session, signal }) {
    const usage = 'Usage: userdel <username> or userdel --id <id>'
    let target: string | number
    if (args[0] === '--id') {
      const id = Number(args[1])
      if (args.length !== 2 || !/^\d+$/.test(args[1]) || !Number.isSafeInteger(id) || id < 1) {
        throw new Error(usage)
      }
      target = id
    } else {
      const username = parseUsername(raw)
      if (!username) throw new Error(usage)
      if (username.toLowerCase() === 'guest') throw new Error('Guest is reserved.')
      if (username === principal.id) throw new Error('You cannot delete your own account.')
      target = username
    }
    if (!session?.deleteUser) throw new Error('User deletion unavailable.')
    if (signal.aborted) return
    await session.deleteUser(target, signal)
    const label = typeof target === 'number' ? `ID ${target}` : target
    io.write(`Deleted user ${label}.\n`)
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
  whoami, useradd, userlist, userdel, rolelist, roleCommand('grant'), roleCommand('revoke'),
]
