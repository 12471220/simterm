import { useReducer } from 'react'
import { api } from '@/api'
import { initialLoginState, loginReducer } from '../lib/auth/loginReducer'
import type { Principal } from '../lib/auth/types'

export function useLogin(onLogin: (principal: Principal) => void) {
  const [state, dispatch] = useReducer(loginReducer, initialLoginState)

  async function submit(value: string) {
    if (state.step === 'submitting') return
    if (state.step === 'username') {
      dispatch({ type: 'submitUsername', username: value })
      return
    }

    let principal: Principal | null
    try {
      if (state.step === 'guest') {
        const answer = value.trim().toLowerCase()
        if (answer && answer !== 'y') {
          dispatch({ type: 'cancelGuest' })
          return
        }
        dispatch({ type: 'confirmGuest' })
        principal = await api.loginGuest()
      } else {
        dispatch({ type: 'submitPassword' })
        principal = await api.login({ username: state.username, password: value })
      }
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
