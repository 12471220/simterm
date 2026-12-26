import assert from 'node:assert/strict'
import { test } from 'node:test'
import { executeCommand } from '../src/lib/terminal/executor.ts'
import { rolePolicy } from '../src/lib/terminal/policy.ts'
import { createRegistry } from '../src/lib/terminal/registry.ts'
import type { SessionActions } from '../src/lib/terminal/types.ts'

function terminal(roles: string[], id = 'bob') {
  const output: string[] = []
  const controller = new AbortController()
  const session: SessionActions = { logout: async () => {} }
  const principal = { id, roles }
  const registry = createRegistry(principal)
  const run = (raw: string) => executeCommand({
    raw, session, registry, signal: controller.signal, principal, policy: rolePolicy,
    io: {
      write(text, kind) {
        if (kind !== 'command') output.push(text)
      },
      clear() {},
    },
  })
  return { run, output, session, controller, registry }
}

test('registry and help contain exactly the commands granted to the current roles', async () => {
  const common = ['help', 'clear', 'echo', 'whoami', 'ls', 'logout']
  const cases: [string[], string[]][] = [
    [[], []],
    [['guest'], []],
    [['editor'], []],
    [['uploader'], ['upload']],
    [['downloader'], ['download']],
    [['downloader', 'uploader'], ['download', 'upload']],
    [['downloader', 'admin'], ['upload', 'download', 'file-lock', 'rm', 'grant', 'revoke']],
  ]
  for (const [roles, extra] of cases) {
    const { registry, run, output } = terminal(roles)
    const expected = [...common, ...extra].sort()
    assert.deepEqual(registry.list().map(command => command.name).sort(), expected)
    assert.equal(!!registry.get('download'), expected.includes('download'))
    assert.equal(!!registry.get('grant'), expected.includes('grant'))
    await run('help')
    assert.deepEqual(output.map(line => line.split(' ')[0]).sort(), expected)
  }
})

test('custom visibility and execution rules both apply before registration', () => {
  const registry = createRegistry({ id: 'bob', roles: ['admin'] }, {
    canSee: (_, command) => command.name !== 'download',
    canExecute: (_, command) => command.name !== 'rm',
  })
  assert.equal(registry.get('download'), undefined)
  assert.equal(registry.get('rm'), undefined)
  assert.ok(registry.get('ls'))
})

test('whoami supports no roles, refreshes grants and skips guest session lookup', async () => {
  const { run, session, output } = terminal([])
  await run('whoami')
  session.refresh = async () => ({ id: 'bob', roles: ['admin', 'uploader'] })
  await run('whoami')
  session.refresh = async () => ({ id: 'bob', roles: [] })
  await run('whoami')
  assert.deepEqual(output, ['bob\n', 'bob, [admin, uploader]\n', 'bob\n'])
  const guest = terminal(['guest'], 'guest')
  guest.session.refresh = async () => { throw new Error('unexpected request') }
  await guest.run('whoami')
  assert.deepEqual(guest.output, ['guest, [guest]\n'])
})

test('role commands require admin even when other roles are present', async () => {
  for (const roles of [[], ['guest'], ['user'], ['uploader', 'editor']]) {
    const { run, output, session } = terminal(roles)
    session.changeRole = async () => { throw new Error('unexpected request') }
    await run('grant bob admin')
    await run('revoke bob uploader')
    assert.deepEqual(output, ['grant: command not found', 'revoke: command not found'])
  }
})

test('grant and revoke show updated roles and preserve quoted names', async () => {
  const { run, output, controller, session } = terminal(['editor', 'admin'])
  const requests: string[][] = []
  session.changeRole = async (action, username, role, signal) => {
    assert.equal(signal, controller.signal)
    requests.push([action, username, role])
    return { id: username, roles: action === 'grant' ? [role] : [] }
  }
  await run('grant alice uploader')
  await run('revoke "alice smith" "project editor"')
  assert.deepEqual(requests, [
    ['grant', 'alice', 'uploader'],
    ['revoke', 'alice smith', 'project editor'],
  ])
  assert.deepEqual(output, ['alice, [uploader]\n', 'alice smith\n'])
})

test('role commands reject missing or extra arguments, report errors and respect cancellation', async () => {
  const { run, output, session, controller } = terminal(['admin'])
  session.changeRole = async () => { throw new Error('User not found') }
  await run('grant alice')
  await run('revoke alice admin uploader')
  await run('grant missing admin')
  session.changeRole = async () => {
    controller.abort()
    return { id: 'alice', roles: ['admin'] }
  }
  await run('grant alice admin')
  assert.deepEqual(output, [
    'Usage: grant <username> <role>',
    'Usage: revoke <username> <role>',
    'User not found',
  ])
})
