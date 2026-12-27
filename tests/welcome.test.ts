import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatWelcome } from '../src/lib/auth/welcome.ts'

test('the welcome message separates login details from the greeting and help hint', () => {
  const welcome = formatWelcome({
    id: 'Alice Chen',
    roles: [],
    currentIp: '2001:db8::1',
    lastLogin: { at: Date.parse('2026-12-27T01:09:38+08:00') / 1000, ip: '192.0.2.1' },
  })
  assert.equal(welcome, [
    'Welcome to SimTerm, Alice Chen!',
    '',
    'Last login: Sun Dec 27 01:09:38 2026 from 192.0.2.1',
    'Current IP: 2001:db8::1',
    '',
    'Type `help` to get started.',
  ].join('\n'))
})

test('first logins and guests show only the current IP', () => {
  for (const id of ['alice', 'guest']) {
    const welcome = formatWelcome({ id, roles: [], currentIp: '192.0.2.1' })
    assert.equal(welcome,
      `Welcome to SimTerm, ${id}!\n\nCurrent IP: 192.0.2.1\n\nType \`help\` to get started.`)
  }
})

test('missing IPs and externally supplied identities leave no placeholders or empty sections', () => {
  const principal = { id: 'demo', roles: [] }
  assert.equal(formatWelcome(principal), 'Welcome to SimTerm, demo!\n\nType `help` to get started.')
  assert.equal(formatWelcome({ ...principal, lastLogin: { at: Number.MAX_SAFE_INTEGER } }), formatWelcome(principal))
  assert.equal(formatWelcome({ ...principal, lastLogin: { at: 1735689600 } }),
    'Welcome to SimTerm, demo!\n\nLast login: Wed Jan  1 08:00:00 2025\n\nType `help` to get started.')
})
