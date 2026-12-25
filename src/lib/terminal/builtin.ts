import type { Command } from './types'
import { fileCommands } from './fileCommands.ts'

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
    const commands = registry.list().filter((command) => policy.canSee(principal, command))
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

const whoami: Command = {
  name: 'whoami',
  description: 'Show the current username and groups',
  execute({ io, principal }) {
    const { id, roles } = principal
    const groups = roles.length ? `, [${roles.join(', ')}]` : ''
    io.write(`${id}${groups}\n`, 'stdout')
  },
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

export const builtinCommands: Command[] = [help, clear, echo, whoami, ...fileCommands, logout]
