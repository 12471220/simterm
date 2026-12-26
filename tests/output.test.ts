import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialTerminalState, terminalReducer, type TerminalAction } from '../src/lib/output/reducer.ts'

function render(...actions: TerminalAction[]) {
  return actions.reduce(terminalReducer, initialTerminalState)
}

test('streamed chunks share a line until a newline or output kind change', () => {
  const state = render(
    { type: 'writeChunk', kind: 'stdout', chunk: 'one ' },
    { type: 'writeChunk', kind: 'stdout', chunk: 'two\nthree' },
    { type: 'writeChunk', kind: 'stderr', chunk: 'error\n' },
  )
  assert.deepEqual(state.lines, [
    { id: '1', kind: 'stdout', text: 'one two' },
    { id: '2', kind: 'stdout', text: 'three' },
    { id: '3', kind: 'stderr', text: 'error' },
  ])
  assert.equal(state.openLineId, null)
})

test('closing a line separates commands and clearing output preserves execution status', () => {
  const state = render(
    { type: 'setStatus', status: 'running' },
    { type: 'writeChunk', kind: 'stdout', chunk: 'first' },
    { type: 'closeLine' },
    { type: 'writeChunk', kind: 'stdout', chunk: 'second' },
  )
  const cleared = terminalReducer(state, { type: 'clear' })
  assert.deepEqual(state.lines.map(line => line.text), ['first', 'second'])
  assert.deepEqual(cleared.lines, [])
  assert.equal(cleared.openLineId, null)
  assert.equal(cleared.status, 'running')
})

test('progress replaces the active status without adding to history and clears on idle', () => {
  const state = render(
    { type: 'setStatus', status: 'running' },
    { type: 'writeChunk', kind: 'command', chunk: 'download --id 17' },
    { type: 'writeProgress', text: 'Downloading 10%' },
    { type: 'writeProgress', text: 'Downloading 70%' },
  )
  assert.deepEqual(state.lines.map(line => line.text), ['download --id 17'])
  assert.equal(state.progress, 'Downloading 70%')
  assert.equal(terminalReducer(state, { type: 'clear' }).progress, null)

  const idle = terminalReducer(state, { type: 'setStatus', status: 'idle' })
  assert.equal(idle.progress, null)
  assert.equal(terminalReducer(idle, { type: 'writeProgress', text: 'Downloading 100%' }), idle)
})
