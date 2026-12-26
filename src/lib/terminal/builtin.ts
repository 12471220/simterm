import type { Command, Principal, RoleAction } from './types'
import { fileCommands } from './fileCommands.ts'
import { isAvailable } from './policy.ts'

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve()
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

const help: Command = {
  name: 'help',
  description: 'List available commands',
  execute({ io, registry, policy, principal }) {
    const commands = registry.list().filter((command) => isAvailable(policy, principal, command))
    if (commands.length === 0) {
      io.write('No commands available', 'system')
      return
    }
    const width = Math.max(...commands.map((command) => command.name.length))
    for (const command of commands) {
      io.write(`${command.name.padEnd(width)}  ${command.description ?? ''}\n`, 'stdout')
    }
  },
}

const clear: Command = {
  name: 'clear',
  description: 'Clear the terminal output',
  execute({ io }) {
    io.clear()
  },
}

const echo: Command = {
  name: 'echo',
  description: 'Print arguments (streamed word by word)',
  async execute({ args, io, signal }) {
    if (args.length === 0) {
      io.write('\n', 'stdout')
      return
    }
    for (let index = 0; index < args.length; index++) {
      await sleep(150, signal)
      if (signal.aborted) return
      const suffix = index === args.length - 1 ? '\n' : ' '
      io.write(args[index] + suffix, 'stdout')
    }
  },
}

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

const logout: Command = {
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

export const builtinCommands: Command[] = [
  help, clear, echo, whoami, roleCommand('grant'), roleCommand('revoke'), ...fileCommands, logout,
]
