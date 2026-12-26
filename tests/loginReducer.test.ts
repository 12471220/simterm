import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialLoginState, loginReducer } from '../src/lib/auth/loginReducer.ts'

test('a trimmed username leads to a password prompt that stays visible during submission', () => {
  const prompt = loginReducer(initialLoginState, { type: 'submitUsername', username: ' alice ' })
  assert.deepEqual(prompt, { step: 'password', username: 'alice' })
  assert.deepEqual(loginReducer(prompt, { type: 'submitPassword' }), { step: 'submitting', prompt })
})

test('a blank username asks for guest confirmation before submitting', () => {
  for (const username of ['', '  \t']) {
    const prompt = loginReducer(initialLoginState, { type: 'submitUsername', username })
    assert.deepEqual(prompt, { step: 'guest' })
    assert.equal(loginReducer(prompt, { type: 'cancelGuest' }), initialLoginState)
    assert.deepEqual(loginReducer(prompt, { type: 'confirmGuest' }), { step: 'submitting', prompt })
  }
})

test('a failed request returns to login and the next attempt clears the error', () => {
  const pending = loginReducer({ step: 'password', username: 'alice' }, { type: 'submitPassword' })
  const failed = loginReducer(pending, { type: 'loginFailed', error: 'Login incorrect' })
  assert.deepEqual(failed, { step: 'username', error: 'Login incorrect' })
  assert.deepEqual(loginReducer(failed, { type: 'submitUsername', username: 'bob' }), {
    step: 'password',
    username: 'bob',
  })
})

test('unrelated actions cannot skip a step or interrupt an active request', () => {
  assert.equal(loginReducer(initialLoginState, { type: 'confirmGuest' }), initialLoginState)
  const pending = loginReducer({ step: 'guest' }, { type: 'confirmGuest' })
  assert.equal(loginReducer(pending, { type: 'confirmGuest' }), pending)
  assert.equal(loginReducer(pending, { type: 'cancelGuest' }), pending)
  assert.equal(loginReducer(pending, { type: 'submitUsername', username: 'bob' }), pending)
})
