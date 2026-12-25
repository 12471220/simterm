import { useReducer } from 'react'
import { login } from '../lib/login'
import { initialLoginState, loginReducer } from '../lib/loginReducer'
import type { Principal } from '../lib/terminal/types'

export function useLogin(onLogin: (principal: Principal) => void) {
  const [state, dispatch] = useReducer(loginReducer, initialLoginState)

  async function submit(value: string) {
    if (state.step === 'submitting') return
    if (state.step === 'username') {
      dispatch({ type: 'submitUsername', username: value })
      return
    }

    if (state.step === 'guest') {
      const answer = value.trim().toLowerCase()
      if (answer && answer !== 'y') {
        dispatch({ type: 'cancelGuest' })
        return
      }
      dispatch({ type: 'confirmGuest' })
    } else {
      dispatch({ type: 'submitPassword' })
    }

    let principal: Principal | null
    try {
      principal = await login(
        state.step === 'password' ? { username: state.username, password: value } : undefined,
      )
    } catch {
      dispatch({ type: 'loginFailed', error: 'Login unavailable. Try again.' })
      return
    }

    if (principal) onLogin(principal)
    else dispatch({ type: 'loginFailed', error: 'Login incorrect' })
  }

  const pending = state.step === 'submitting'
  return { prompt: pending ? state.prompt : state, pending, submit }
}
