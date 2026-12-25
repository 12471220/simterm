import { useRef, type SubmitEvent } from 'react'
import { useLogin } from '../hooks/useLogin'
import type { Principal } from '../lib/terminal/types'

const prompts = {
  username: 'simterm login:',
  password: 'Password:',
  guest: 'Log in as guest? [Y/n]',
}

export function Login({ onLogin }: { onLogin: (principal: Principal) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const { prompt, pending, submit } = useLogin(onLogin)
  const { step } = prompt

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !input.current) return
    const value = input.current.value
    input.current.value = ''
    void submit(value)
  }

  return (
    <div className="terminal" onClick={() => input.current?.focus()}>
      <div className="terminal-line--system">
        Hi there, welcome!<br/>
        No account? press enter to login as a guest!
      </div>
      {step === 'username' && prompt.error && (
        <div role="alert" className="terminal-line--stderr">{prompt.error}</div>
      )}
      {step !== 'username' && (
        <div>{prompts.username} {step === 'password' && prompt.username}</div>
      )}
      <form className="terminal-input-form" onSubmit={handleSubmit}>
        <label className="terminal-prompt" htmlFor="login-input">{prompts[step]}</label>
        <input
          key={step}
          ref={input}
          id="login-input"
          className="terminal-input"
          type={step === 'password' ? 'password' : 'text'}
          autoComplete={step === 'password' ? 'current-password' : 'off'}
          autoCapitalize="none"
          spellCheck={false}
          readOnly={pending}
          autoFocus
        />
      </form>
    </div>
  )
}
