type LoginChallenge =
  | { step: 'password'; username: string }
  | { step: 'guest' }

export type LoginState =
  | { step: 'username'; error?: string }
  | LoginChallenge
  | { step: 'submitting'; prompt: LoginChallenge }

export type LoginAction =
  | { type: 'submitUsername'; username: string }
  | { type: 'submitPassword' }
  | { type: 'confirmGuest' }
  | { type: 'cancelGuest' }
  | { type: 'loginFailed'; error: string }

export const initialLoginState: LoginState = { step: 'username' }

export function loginReducer(state: LoginState, action: LoginAction): LoginState {
  switch (action.type) {
    case 'submitUsername': {
      if (state.step !== 'username') return state
      const username = action.username.trim()
      // if username is not null, state to password input, otherwise to guest confirm
      return username ? { step: 'password', username } : { step: 'guest' }
    }
    case 'submitPassword':
      // prevent illegal state transform
      return state.step === 'password' ? { step: 'submitting', prompt: state } : state
    case 'confirmGuest':
      return state.step === 'guest' ? { step: 'submitting', prompt: state } : state
    case 'cancelGuest':
      // if cancel guest login, reset state
      return state.step === 'guest' ? initialLoginState : state
    case 'loginFailed':
      return state.step === 'submitting' ? { step: 'username', error: action.error } : state
  }
}
