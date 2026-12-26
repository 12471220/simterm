import type { Command, Principal } from './types'
import { builtinCommands } from './builtin.ts'
import { anonymousPrincipal, isAvailable, rolePolicy, type AccessPolicy } from './policy.ts'

export class CommandRegistry {
  private readonly commands = new Map<string, Command>()
  private readonly listeners = new Set<() => void>()
  private snapshot: readonly Command[] = []

  register(command: Command): () => void {
    if (this.commands.has(command.name)) {
      throw new Error(`Command "${command.name}" is already registered`)
    }
    this.commands.set(command.name, command)
    this.notify()
    return () => {
      if (this.commands.get(command.name) === command) {
        this.commands.delete(command.name)
        this.notify()
      }
    }
  }

  get(name: string): Command | undefined {
    return this.commands.get(name)
  }

  list = (): readonly Command[] => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private notify() {
    this.snapshot = [...this.commands.values()]
    for (const listener of [...this.listeners]) listener()
  }
}

export function createRegistry(
  principal: Principal = anonymousPrincipal,
  policy: AccessPolicy = rolePolicy,
): CommandRegistry {
  const registry = new CommandRegistry()
  for (const command of builtinCommands) {
    if (isAvailable(policy, principal, command)) registry.register(command)
  }
  return registry
}
