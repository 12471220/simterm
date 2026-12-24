import { useRef, useState, type SubmitEvent } from 'react'
import { login } from '../lib/login'
import type { Principal } from '../lib/terminal/types'

const prompts = {
  username: 'simterm login:',
  password: 'Password:',
  guest: 'Log in as guest? [Y/n]',
}

export function Login({ onLogin }: { onLogin: (principal: Principal) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<keyof typeof prompts>('username')
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !input.current) return
    const value = input.current.value
    input.current.value = ''
    setError('')

    if (step === 'username') {
      setUsername(value.trim())
      setStep(value.trim() ? 'password' : 'guest')
      return
    }

    if (step === 'guest') {
      const answer = value.trim().toLowerCase()
      if (answer && answer !== 'y') {
        setStep('username')
        return
      }
    }

    setPending(true)
    try {
      const principal = await login(step === 'guest' ? undefined : { username, password: value })
      if (principal) {
        onLogin(principal)
        return
      }
      setError('Login incorrect')
    } catch {
      setError('Login unavailable. Try again.')
    } finally {
      setPending(false)
    }
    setStep('username')
  }

  return (
    <div className="terminal" onClick={() => input.current?.focus()}>
      <div className="terminal-line--system">SimTerm (tty1)</div>
      {error && <div role="alert" className="terminal-line--stderr">{error}</div>}
      {step !== 'username' && <div>{prompts.username} {username}</div>}
      <form className="terminal-input-form" onSubmit={submit}>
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
