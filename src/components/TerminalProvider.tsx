import { useMemo, useReducer, useState } from 'react'
import type { PropsWithChildren } from 'react'
import type { Principal } from '../lib/terminal/types'
import type { AccessPolicy } from '../lib/terminal/policy'
import { allowAllPolicy, anonymousPrincipal } from '../lib/terminal/policy'
import { createRegistry } from '../lib/terminal/registry'
import type { CommandRegistry } from '../lib/terminal/registry'
import { TerminalContext } from '../hooks/terminalContext'
import { initialTerminalState, terminalReducer } from '../lib/terminal/terminalReducer'

type TerminalProviderProps = PropsWithChildren<{
  registry?: CommandRegistry
  principal?: Principal
  policy?: AccessPolicy
}>

export function TerminalProvider({
  children,
  registry: externalRegistry,
  principal = anonymousPrincipal,
  policy = allowAllPolicy,
}: TerminalProviderProps) {
  // dispatch: input action to terminalReducer
  // terminalReducer: accept dispatch's action, hold state
  const [state, dispatch] = useReducer(terminalReducer, initialTerminalState)
  const [fallbackRegistry] = useState(createRegistry)
  const registry = externalRegistry ?? fallbackRegistry

  // 使用useMemo管理value
  const value = useMemo(
    () => ({ state, dispatch, registry, principal, policy }),
    [state, registry, principal, policy],
  )

  return <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>
}
