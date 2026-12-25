import { createContext } from 'react'
import type { Dispatch } from 'react'
import type { Principal, SessionActions } from '../lib/terminal/types'
import type { AccessPolicy } from '../lib/terminal/policy'
import type { CommandRegistry } from '../lib/terminal/registry'
import type { TerminalAction, TerminalState } from '../lib/terminal/terminalReducer'

export type TerminalContextValue = {
  state: TerminalState
  dispatch: Dispatch<TerminalAction>
  registry: CommandRegistry
  principal: Principal
  session?: SessionActions
  policy: AccessPolicy
}

export const TerminalContext = createContext<TerminalContextValue | null>(null)
