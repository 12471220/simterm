import { useContext } from 'react'
import { TerminalContext } from './terminalContext'

export function useTerminal() {
  const context = useContext(TerminalContext)
  if (!context) {
    throw new Error('useTerminal must be used within TerminalProvider')
  }
  return context
}
