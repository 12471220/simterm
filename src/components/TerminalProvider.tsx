import { useMemo, useReducer } from 'react'
import type { PropsWithChildren } from 'react'
import type { Principal, SessionActions } from '../lib/auth/types'
import { formatWelcome } from '../lib/auth/welcome'
import { anonymousPrincipal, createRegistry, rolePolicy } from '../lib/commands'
import type { AccessPolicy, CommandRegistry } from '../lib/commands'
import { TerminalContext } from '../hooks/terminalContext'
import { initialTerminalState, terminalReducer } from '../lib/output/reducer'

type TerminalProviderProps = PropsWithChildren<{
  registry?: CommandRegistry
  principal?: Principal
  session?: SessionActions
  policy?: AccessPolicy
}>

function initializeTerminal(principal: Principal) {
  return terminalReducer(initialTerminalState, {
    type: 'appendLine',
    kind: 'system',
    text: formatWelcome(principal),
  })
}

export function TerminalProvider({
  children,
  registry: externalRegistry,
  principal = anonymousPrincipal,
  session,
  policy = rolePolicy,
}: TerminalProviderProps) {
  const [state, dispatch] = useReducer(terminalReducer, principal, initializeTerminal)
  const registry = useMemo(
    () => externalRegistry ?? createRegistry(principal, policy),
    [externalRegistry, principal, policy],
  )

  // 使用useMemo管理value
  const value = useMemo(
    () => ({ state, dispatch, registry, principal, session, policy }),
    [state, registry, principal, session, policy],
  )

  return <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>
}
