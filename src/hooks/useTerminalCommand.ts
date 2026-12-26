import { useEffect, useRef } from 'react'
import { isAvailable } from '../lib/terminal/policy'
import type { Command } from '../lib/terminal/types'
import { useTerminal } from './useTerminal'

/** 在组件挂载期间动态注册一个命令，卸载时自动注销 */
export function useTerminalCommand(command: Command) {
  const { registry, policy, principal } = useTerminal()
  const available = isAvailable(policy, principal, command)
  const latest = useRef(command)

  useEffect(() => {
    latest.current = command
  })

  useEffect(() => {
    if (!available) return
    const wrapper: Command = {
      name: command.name,
      get description() {
        return latest.current.description
      },
      get permissions() {
        return latest.current.permissions
      },
      execute: (ctx) => latest.current.execute(ctx),
    }
    return registry.register(wrapper)
  }, [registry, command.name, available])
}
