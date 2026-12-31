import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRegistry, executeCommand, rolePolicy } from '../src/lib/commands/index.ts'
import type { SessionActions } from '../src/lib/auth/types.ts'

function terminal(roles = ['admin'], writeTable?: (rows: string[][]) => void) {
  const principal = { id: roles.includes('guest') ? 'guest' : 'operator', roles }
  const registry = createRegistry(principal)
  const controller = new AbortController()
  const session: SessionActions = { logout: async () => {} }
  const output: string[] = []
  const prompts: string[] = []
  const run = (raw: string, answers: (string | null)[] = []) => executeCommand({
    raw, session, registry, principal, policy: rolePolicy, signal: controller.signal,
    io: { writeTable, write(text) { output.push(text) }, clear() {} },
    async readPassword(label) {
      prompts.push(label)
      return answers.shift() ?? null
    },
  })
  return { session, controller, output, prompts, run }
}

test('useradd echoes the quoted username and preserves password whitespace without logging it', async () => {
  const { run, session, controller, output, prompts } = terminal()
  const password = ' private text '
  session.addUser = async (username, value, signal) => {
    assert.equal(username, 'Alice Chen')
    assert.equal(value, password)
    assert.equal(signal, controller.signal)
    return { id: username, roles: [] }
  }
  await run('useradd "Alice Chen"', [password, password])
  assert.deepEqual(prompts, ['Password for Alice Chen:', 'Confirm password:'])
  assert.deepEqual(output, ['useradd "Alice Chen"', 'Created user Alice Chen.\n'])
})

test('invalid, mismatched or cancelled input never creates a user or echoes passwords', async () => {
  const { run, session, output, prompts } = terminal()
  let called = false
  session.addUser = async () => {
    called = true
    return { id: 'unexpected', roles: [] }
  }
  await run('useradd')
  await run('useradd alice private-text')
  await run('useradd Guest')
  assert.deepEqual(prompts, [])
  await run('useradd alice', [''])
  await run('useradd alice', ['private-text', 'wrong'])
  await run('useradd alice', [null])
  await run('useradd alice', ['private-text', null])
  assert.equal(called, false)
  assert.ok(output.includes('Password cannot be empty.'))
  assert.ok(output.includes('Passwords do not match.'))
  assert.doesNotMatch(output.join(''), /private-text|wrong/)
})

test('duplicate usernames are reported without exposing password input', async () => {
  const { run, session, output } = terminal()
  session.addUser = async () => { throw new Error('Username already exists.') }
  await run('useradd alice', ['private-text', 'private-text'])
  assert.deepEqual(output, ['useradd alice', 'Username already exists.'])
})

test('userlist shows accounts with all or no roles and handles errors', async () => {
  const { run, session, output, controller } = terminal()
  session.listUsers = async (signal) => {
    assert.equal(signal, controller.signal)
    return [
      { id: 27, username: 'alice', roles: [] },
      { id: 3, username: 'operator', roles: ['admin', 'downloader'] },
    ]
  }
  await run('userlist')
  assert.equal(output.at(-1), 'ID  USERNAME  ROLES\n27  alice  -\n3  operator  admin, downloader\n')
  session.listUsers = async () => []
  await run('userlist')
  assert.equal(output.at(-1), 'No users.\n')
  await run('userlist extra')
  assert.equal(output.at(-1), 'Usage: userlist')
  session.listUsers = async () => { throw new Error('Admin permission required.') }
  await run('userlist')
  assert.equal(output.at(-1), 'Admin permission required.')
})

test('userlist uses account IDs and preserves full usernames in the table', async () => {
  let rows: string[][] = []
  const { run, session } = terminal(['admin'], table => { rows = table })
  const username = '陈'.repeat(30)
  session.listUsers = async () => [{ id: 18, username, roles: [] }]
  await run('userlist')
  assert.deepEqual(rows, [['ID', 'USERNAME', 'ROLES'], ['18', username, '-']])
})

test('guests and non-admins can register, but cannot list or delete users', async () => {
  for (const roles of [[], ['guest'], ['downloader', 'uploader']]) {
    const { run, session, prompts, output } = terminal(roles)
    session.addUser = async username => ({ id: username, roles: [] })
    await run('useradd A', ['example', 'example'])
    await run('userlist')
    await run('userdel A')
    assert.deepEqual(prompts, ['Password for A:', 'Confirm password:'])
    assert.deepEqual(output, [
      'useradd A', 'Created user A.\n', 'userlist', 'userlist: command not found',
      'userdel A', 'userdel: command not found',
    ])
  }
})

test('userdel accepts one exact username and reports server errors', async () => {
  const { run, session, controller, output } = terminal()
  const deleted: (string | number)[] = []
  session.deleteUser = async (username, signal) => {
    assert.equal(signal, controller.signal)
    if (username === 'missing') throw new Error('User not found.')
    deleted.push(username)
  }
  for (const invalid of ['userdel', 'userdel " "', 'userdel a b', 'userdel "alice" extra']) {
    await run(invalid)
    assert.equal(output.at(-1), 'Usage: userdel <username> or userdel --id <id>')
  }
  await run('userdel Guest')
  assert.equal(output.at(-1), 'Guest is reserved.')
  await run('userdel operator')
  assert.equal(output.at(-1), 'You cannot delete your own account.')
  await run('userdel missing')
  assert.equal(output.at(-1), 'User not found.')
  await run('userdel "Alice 陈/+&?"')
  assert.equal(output.at(-1), 'Deleted user Alice 陈/+&?.\n')
  await run('userdel "Li ""Kai"""')
  assert.deepEqual(deleted, ['Alice 陈/+&?', 'Li "Kai"'])
})

test('userdel distinguishes numeric usernames from explicit IDs and rejects invalid IDs', async () => {
  const { run, session, output } = terminal()
  const deleted: (string | number)[] = []
  session.deleteUser = async target => { deleted.push(target) }
  for (const invalid of ['', '0', '-1', '1.5', '1e3', '1 2', '9007199254740992']) {
    await run('userdel --id ' + invalid)
    assert.match(output.at(-1)!, /Usage:/)
  }
  await run('userdel 17')
  await run('userdel --id 17')
  assert.deepEqual(deleted, ['17', 17])
  assert.equal(output.at(-1), 'Deleted user ID 17.\n')
})

test('userdel respects cancellation before and during the request', async () => {
  const { run, session, controller, output } = terminal()
  const calls: (string | number)[] = []
  session.deleteUser = async username => {
    calls.push(username)
    controller.abort()
  }
  await run('userdel alice')
  await run('userdel bob')
  assert.deepEqual(calls, ['alice'])
  assert.deepEqual(output, ['userdel alice', 'userdel bob'])
})

test('old account commands are unregistered and mistyped passwords stay out of history', async () => {
  const { run, output } = terminal()
  await run('adduser alice private-text')
  await run('listuser')
  assert.deepEqual(output, [
    'adduser', 'adduser: command not found', 'listuser', 'listuser: command not found',
  ])
})

test('interruption during submission suppresses the completion message', async () => {
  const { run, session, output, controller } = terminal()
  session.addUser = async () => {
    controller.abort()
    return { id: 'alice', roles: [] }
  }
  await run('useradd alice', ['example', 'example'])
  assert.deepEqual(output, ['useradd alice'])
})

test('rolelist renders role IDs, names and optional descriptions', async () => {
  let rows: string[][] = []
  const { run, session, controller, output } = terminal(['admin'], table => { rows = table })
  session.listRoles = async signal => {
    assert.equal(signal, controller.signal)
    return [{ id: 42, name: 'auditor', description: 'Read reports' }, { id: 56, name: 'editor', description: '' }]
  }
  await run('rolelist')
  assert.deepEqual(rows, [
    ['ID', 'ROLE NAME', 'DESCRIPTION'], ['42', 'auditor', 'Read reports'], ['56', 'editor', '-'],
  ])
  await run('rolelist extra')
  assert.equal(output.at(-1), 'Usage: rolelist')
  session.listRoles = async () => { throw new Error('Access denied.') }
  await run('rolelist')
  assert.equal(output.at(-1), 'Access denied.')
})

test('rolelist stops output after cancellation', async () => {
  const { run, session, controller, output } = terminal()
  session.listRoles = async () => {
    controller.abort()
    return []
  }
  await run('rolelist')
  assert.deepEqual(output, ['rolelist'])
})
