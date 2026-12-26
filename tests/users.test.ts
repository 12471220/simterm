import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRegistry, executeCommand, rolePolicy } from '../src/lib/commands/index.ts'
import type { SessionActions } from '../src/lib/auth/types.ts'

function terminal(roles = ['admin']) {
  const principal = { id: roles.includes('guest') ? 'guest' : 'operator', roles }
  const registry = createRegistry(principal)
  const controller = new AbortController()
  const session: SessionActions = { logout: async () => {} }
  const output: string[] = []
  const prompts: string[] = []
  const run = (raw: string, answers: (string | null)[] = []) => executeCommand({
    raw, session, registry, principal, policy: rolePolicy, signal: controller.signal,
    io: { write(text) { output.push(text) }, clear() {} },
    async readPassword(label) {
      prompts.push(label)
      return answers.shift() ?? null
    },
  })
  return { session, controller, output, prompts, run }
}

test('adduser echoes the quoted username and preserves password whitespace without logging it', async () => {
  const { run, session, controller, output, prompts } = terminal()
  const password = ' private text '
  session.addUser = async (username, value, signal) => {
    assert.equal(username, 'Alice Chen')
    assert.equal(value, password)
    assert.equal(signal, controller.signal)
    return { id: username, roles: [] }
  }
  await run('adduser "Alice Chen"', [password, password])
  assert.deepEqual(prompts, ['Password for Alice Chen:', 'Confirm password:'])
  assert.deepEqual(output, ['adduser "Alice Chen"', 'Created user Alice Chen.\n'])
})

test('invalid, mismatched or cancelled input never creates a user or echoes passwords', async () => {
  const { run, session, output, prompts } = terminal()
  let called = false
  session.addUser = async () => {
    called = true
    return { id: 'unexpected', roles: [] }
  }
  await run('adduser')
  await run('adduser alice private-text')
  await run('adduser Guest')
  assert.deepEqual(prompts, [])
  await run('adduser alice', [''])
  await run('adduser alice', ['private-text', 'wrong'])
  await run('adduser alice', [null])
  await run('adduser alice', ['private-text', null])
  assert.equal(called, false)
  assert.ok(output.includes('Password cannot be empty.'))
  assert.ok(output.includes('Passwords do not match.'))
  assert.doesNotMatch(output.join(''), /private-text|wrong/)
})

test('duplicate usernames are reported without exposing password input', async () => {
  const { run, session, output } = terminal()
  session.addUser = async () => { throw new Error('Username already exists.') }
  await run('adduser alice', ['private-text', 'private-text'])
  assert.deepEqual(output, ['adduser alice', 'Username already exists.'])
})

test('listuser shows accounts with all or no roles and handles errors', async () => {
  const { run, session, output, controller } = terminal()
  session.listUsers = async (signal) => {
    assert.equal(signal, controller.signal)
    return [{ id: 'alice', roles: [] }, { id: 'operator', roles: ['admin', 'downloader'] }]
  }
  await run('listuser')
  assert.equal(output.at(-1), 'alice\noperator, [admin, downloader]\n')
  await run('listuser extra')
  assert.equal(output.at(-1), 'Usage: listuser')
  session.listUsers = async () => { throw new Error('Admin permission required.') }
  await run('listuser')
  assert.equal(output.at(-1), 'Admin permission required.')
})

test('guests and non-admins can register, but cannot enumerate users', async () => {
  for (const roles of [[], ['guest'], ['downloader', 'uploader']]) {
    const { run, session, prompts, output } = terminal(roles)
    session.addUser = async username => ({ id: username, roles: [] })
    await run('adduser A', ['example', 'example'])
    await run('listuser')
    assert.deepEqual(prompts, ['Password for A:', 'Confirm password:'])
    assert.deepEqual(output, [
      'adduser A', 'Created user A.\n', 'listuser', 'listuser: command not found',
    ])
  }
})

test('interruption during submission suppresses the completion message', async () => {
  const { run, session, output, controller } = terminal()
  session.addUser = async () => {
    controller.abort()
    return { id: 'alice', roles: [] }
  }
  await run('adduser alice', ['example', 'example'])
  assert.deepEqual(output, ['adduser alice'])
})
