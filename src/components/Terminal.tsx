import { Login } from './Login'
import { useRef } from 'react'
import { useSession } from '../hooks/useSession'
import type { Principal, SessionActions } from '../lib/terminal/types'
import type { AccessPolicy } from '../lib/terminal/policy'
import type { CommandRegistry } from '../lib/terminal/registry'
import { TerminalProvider } from './TerminalProvider'
import { OutputView } from './OutputView'
import { InputLine } from './InputLine'
import '../assets/terminal.css'

type TerminalProps = {
  registry?: CommandRegistry
  principal?: Principal
  session?: SessionActions
  policy?: AccessPolicy
}

export function Terminal(props: TerminalProps) {
  if (props.principal) {
    return (
      <TerminalProvider {...props}>
        <TerminalShell />
      </TerminalProvider>
    )
  }
  return <SessionTerminal {...props} />
}

function SessionTerminal({ registry, policy }: TerminalProps) {
  const { principal, session, signIn } = useSession()
  if (principal === undefined) {
    return <div className="terminal" role="status">Checking session...</div>
  }
  // not login
  if (principal === null)
    return <Login onLogin={signIn} />

  return (
    <TerminalProvider registry={registry} principal={principal} session={session} policy={policy}>
      <TerminalShell />
    </TerminalProvider>
  )
}

function TerminalShell() {
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div ref={rootRef} className="terminal" onDoubleClick={() => inputRef.current?.focus()}>
      <OutputView scrollRef={rootRef} />
      <InputLine inputRef={inputRef} />
    </div>
  )
}
