import { accountCommands, logout } from '../auth/commands.ts'
import type { Principal } from '../auth/types'
import { fileCommands } from '../files/commands.ts'
import { commonCommands } from './common.ts'
import { anonymousPrincipal, isAvailable, rolePolicy, type AccessPolicy } from './policy.ts'
import { CommandRegistry } from './registry.ts'

export { executeCommand, type ExecuteOptions } from './executor.ts'
export { commandEcho } from './parser.ts'
export { allowAllPolicy, anonymousPrincipal, isAvailable, rolePolicy, type AccessPolicy } from './policy.ts'
export { CommandRegistry }
export type { Command, CommandContext } from './types'

const builtinCommands = [...commonCommands, ...accountCommands, ...fileCommands, logout]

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
