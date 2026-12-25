import assert from 'node:assert/strict'
import { test } from 'node:test'
import { executeCommand } from '../src/lib/terminal/executor.ts'
import { rolePolicy } from '../src/lib/terminal/policy.ts'
import { createRegistry } from '../src/lib/terminal/registry.ts'
import type { FileActions, UploadedFile } from '../src/lib/terminal/types.ts'

const entry: UploadedFile = {
  id: 17, name: 'notes 1.txt', size: 3, uploaded_by: 'alice', uploaded_at: 1735689600,
}

function terminal(role: string, entries: UploadedFile[] = [entry]) {
  const output: string[] = []
  const removed: number[] = []
  const controller = new AbortController()
  const files: FileActions = {
    pickFiles: async () => [],
    uploadFiles: async () => [],
    listFiles: async () => entries,
    removeFile: async (id) => { removed.push(id) },
  }
  const run = (raw: string) => executeCommand({
    raw, files, registry: createRegistry(), signal: controller.signal,
    principal: { id: role === 'guest' ? 'guest' : 'alice', roles: [role] },
    policy: rolePolicy,
    io: {
      write(text, kind) {
        if (kind !== 'command') output.push(text)
      },
      clear() {},
    },
  })
  return { run, output, removed, files, controller }
}

test('guest can list metadata including other users, with a clear empty state', async () => {
  const guest = terminal('guest')
  await guest.run('ls')
  assert.match(guest.output.join(''), /17\s+3\s+alice\s+2025-01-01 00:00:00\s+notes 1.txt/)
  const empty = terminal('guest', [])
  await empty.run('ls')
  assert.deepEqual(empty.output, ['No files.\n'])
})

test('read-only roles cannot open the picker or remove a file', async () => {
  for (const role of ['guest', 'user']) {
    const { files, run, removed, output } = terminal(role)
    files.pickFiles = async () => { throw new Error('picker opened') }
    await run('upload')
    await run('rm --id 17')
    assert.deepEqual(removed, [])
    assert.deepEqual(output, ['upload: permission denied', 'rm: permission denied'])
  }
})

test('upload passes all selected files and the command signal to one request', async () => {
  const { run, files, controller, output } = terminal('uploader')
  const chosen = [new File(['abc'], entry.name), new File([], '空.txt')]
  files.pickFiles = async () => chosen
  const uploads: File[][] = []
  files.uploadFiles = async (selection, signal) => {
    assert.equal(signal, controller.signal)
    uploads.push(selection)
    return [entry, { ...entry, id: 18, name: '空.txt', size: 0 }]
  }
  await run('upload')
  assert.deepEqual(uploads, [chosen])
  assert.deepEqual(output.slice(1), [
    'Uploaded notes 1.txt (ID 17, 3 bytes)\n',
    'Uploaded 空.txt (ID 18, 0 bytes)\n',
  ])
})

test('cancelling the picker or interrupting selection skips the upload', async () => {
  const { run, files, controller, output } = terminal('admin')
  let called = false
  files.uploadFiles = async () => {
    called = true
    return []
  }
  await run('upload')
  files.pickFiles = async () => {
    controller.abort()
    return [new File([], 'a')]
  }
  await run('upload')
  assert.equal(called, false)
  assert.deepEqual(output, [])
})

test('rm supports spaces and refuses ambiguous names and invalid IDs', async () => {
  const own = terminal('uploader')
  await own.run('rm "notes 1.txt"')
  assert.deepEqual(own.removed, [17])
  const admin = terminal('admin', [entry, { ...entry, id: 18, uploaded_by: 'bob' }])
  await admin.run('rm notes 1.txt')
  assert.match(admin.output[0], /multiple matches.*rm --id/)
  await admin.run('rm missing.txt')
  await admin.run('rm --id 0')
  await admin.run('rm --id 17 18')
  assert.deepEqual(admin.removed, [])
  await admin.run('rm --id 18')
  assert.deepEqual(admin.removed, [18])
})

test('rm reports server authorization errors and skips deletion after interruption', async () => {
  const { run, files, output, controller } = terminal('uploader')
  files.removeFile = async () => { throw new Error('You can only remove your own files') }
  await run('rm --id 17')
  assert.deepEqual(output, ['You can only remove your own files'])
  let called = false
  files.listFiles = async () => {
    controller.abort()
    return [entry]
  }
  files.removeFile = async () => { called = true }
  await run('rm notes 1.txt')
  assert.equal(called, false)
})
