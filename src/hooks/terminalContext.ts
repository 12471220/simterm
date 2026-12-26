import { createContext } from 'react'
import type { Dispatch } from 'react'
import type { Principal, SessionActions } from '../lib/auth/types'
import type { AccessPolicy, CommandRegistry } from '../lib/commands'
import type { TerminalAction, TerminalState } from '../lib/output/reducer'

export type TerminalContextValue = {
  state: TerminalState
  dispatch: Dispatch<TerminalAction>
  registry: CommandRegistry
  principal: Principal
  session?: SessionActions
  policy: AccessPolicy
}

export const TerminalContext = createContext<TerminalContextValue | null>(null)
