import assert from 'node:assert/strict'
import { test } from 'node:test'
import { executeCommand, type ExecuteOptions } from '../src/lib/terminal/executor.ts'
import { allowAllPolicy } from '../src/lib/terminal/policy.ts'
import { createRegistry } from '../src/lib/terminal/registry.ts'

function terminal() {
  const output: string[] = []
  const options: ExecuteOptions = {
    raw: 'logout',
    registry: createRegistry(),
    principal: { id: 'alice', roles: ['user'] },
    policy: allowAllPolicy,
    signal: new AbortController().signal,
    io: {
      write(text, kind) {
        if (kind !== 'command') output.push(text)
      },
      clear() {},
    },
  }
  return { options, output }
}

test('help lists logout once and each invocation uses the supplied session', async () => {
  const { options, output } = terminal()
  const calls: string[] = []
  const session = { logout: async () => { calls.push('first') } }
  await executeCommand({ ...options, session, raw: 'help' })
  assert.equal(output.filter((line) => line.startsWith('logout ')).length, 1)
  await executeCommand({ ...options, session })
  await executeCommand({ ...options, session: { logout: async () => { calls.push('second') } } })
  assert.deepEqual(calls, ['first', 'second'])
})

test('denied logout never invokes the session action', async () => {
  const { options, output } = terminal()
  let called = false
  await executeCommand({
    ...options,
    session: { logout: async () => { called = true } },
    policy: { ...allowAllPolicy, canExecute: () => false },
  })
  assert.equal(called, false)
  assert.deepEqual(output, ['logout: permission denied'])
})

test('logout reports missing and failed sessions without exposing API errors', async () => {
  const { options, output } = terminal()
  await executeCommand(options)
  await executeCommand({
    ...options,
    session: { logout: async () => { throw new Error('internal details') } },
  })
  assert.deepEqual(output, [
    'logout: No active session.',
    'logout: Could not end session. Try again.',
  ])
})
