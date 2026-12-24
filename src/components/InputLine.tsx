import { useState } from 'react'
import type { KeyboardEvent, RefObject, SubmitEvent } from 'react'
import { useCommandRunner } from '../hooks/useCommandRunner'
import { useTerminal } from '../hooks/useTerminal'

type InputLineProps = {
  inputRef: RefObject<HTMLInputElement | null>
}

export function InputLine({ inputRef }: InputLineProps) {
  const [value, setValue] = useState('')
  const { dispatch, principal } = useTerminal()
  const { run, cancel, running } = useCommandRunner()

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (running) return

    const text = value.trim()
    setValue('')
    if (!text) {
      dispatch({ type: 'appendLine', kind: 'command', text: '' })
      return
    }
    void run(text)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.ctrlKey && event.key.toLowerCase() === 'c') {
      event.preventDefault()
      if (running) cancel()
      const text = value.trim()
      dispatch({
        type: 'appendLine',
        kind: 'command',
        text: `${text}^C`
      })
      setValue('')
    }
  }

  return (
    <form className="terminal-input-form" onSubmit={handleSubmit}>
      <span className="terminal-prompt">{principal.id}@simterm:~$</span>
      <input
        ref={inputRef}
        autoFocus
        className="terminal-input"
        type="text"
        autoComplete="off"
        spellCheck={false}
        aria-label="Terminal command input"
        placeholder="type help to see all available commands."
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
      />
    </form>
  )
}
