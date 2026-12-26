import type { KeyboardEvent, RefObject, SubmitEvent } from 'react'
import { useCommandRunner } from '../hooks/useCommandRunner'
import { useTerminal } from '../hooks/useTerminal'
import { commandEcho } from '../lib/commands'

type InputLineProps = {
  inputRef: RefObject<HTMLInputElement | null>
}

export function InputLine({ inputRef }: InputLineProps) {
  const { state, dispatch } = useTerminal()
  const { run, cancel, running, passwordPrompt } = useCommandRunner()
  const hidePrompt = state.progress !== null && !passwordPrompt

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = inputRef.current
    if (!input || (running && !passwordPrompt)) return

    const value = input.value
    input.value = ''
    if (passwordPrompt) {
      passwordPrompt.submit(value)
      return
    }
    const text = value.trim()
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
      const text = passwordPrompt ? '' : commandEcho(event.currentTarget.value.trim())
      event.currentTarget.value = ''
      dispatch({
        type: 'appendLine',
        kind: 'command',
        text: `${text}^C`
      })
    }
  }

  return (
    <form
      className={hidePrompt ? 'terminal-input-form terminal-input-form--hidden' : 'terminal-input-form'}
      onSubmit={handleSubmit}
    >
      {!hidePrompt && <span className="terminal-prompt">{passwordPrompt?.label ?? '$'}</span>}
      <input
        key={passwordPrompt?.label ?? 'command'}
        ref={inputRef}
        autoFocus
        className="terminal-input"
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        readOnly={hidePrompt}
        tabIndex={hidePrompt ? -1 : undefined}
        aria-label={passwordPrompt?.label ?? 'Terminal command input'}
        placeholder={passwordPrompt ? undefined : 'type help to see all available commands.'}
        onKeyDown={handleKeyDown}
      />
    </form>
  )
}
