import { useRef } from 'react'
import type { Principal } from '../lib/terminal/types'
import type { AccessPolicy } from '../lib/terminal/policy'
import type { CommandRegistry } from '../lib/terminal/registry'
import { TerminalProvider } from './TerminalProvider'
import { OutputView } from './OutputView'
import { InputLine } from './InputLine'
import '../assets/terminal.css'

type TerminalProps = {
  registry?: CommandRegistry
  principal?: Principal
  policy?: AccessPolicy
}

export function Terminal({ registry, principal, policy }: TerminalProps) {
  return (
    <TerminalProvider registry={registry} principal={principal} policy={policy}>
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
