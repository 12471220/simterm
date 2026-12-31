import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRegistry, executeCommand, rolePolicy } from '../src/lib/commands/index.ts'
import type { FileActions, UploadedFile } from '../src/lib/files/types.ts'

const entry: UploadedFile = {
  id: 17, name: 'notes 1.txt', size: 3, uploaded_by: 'alice', uploaded_at: 1735689600, is_lock: false,
}

function terminal(role: string, entries: UploadedFile[] = [entry], writeTable?: (rows: string[][]) => void) {
  const output: string[] = []
  const progress: string[] = []
  const removed: number[] = []
  const downloads: number[] = []
  const saved: File[] = []
  const locks: [number, boolean][] = []
  const controller = new AbortController()
  const files: FileActions = {
    pickFiles: async () => [],
    uploadFiles: async () => [],
    listFiles: async () => entries,
    downloadFile: async (id, signal) => {
      assert.equal(signal, controller.signal)
      downloads.push(id)
      return new File(['abc'], entry.name)
    },
    saveFile: (file) => { saved.push(file) },
    setFileLock: async (id, locked, signal) => {
      assert.equal(signal, controller.signal)
      locks.push([id, locked])
    },
    removeFile: async (id) => { removed.push(id) },
  }
  const principal = { id: role === 'guest' ? 'guest' : 'alice', roles: [role] }
  const registry = createRegistry(principal)
  const run = (raw: string) => executeCommand({
    raw, files, registry, signal: controller.signal, principal,
    policy: rolePolicy,
    io: {
      writeTable,
      write(text, kind) {
        if (kind !== 'command') output.push(text)
      },
      writeProgress(text) { progress.push(text) },
      clear() {},
    },
  })
  return { run, output, progress, removed, downloads, saved, locks, files, controller }
}

test('guest can list metadata including other users, with a clear empty state', async () => {
  const guest = terminal('guest')
  await guest.run('ls')
  assert.match(guest.output.join(''), /ID\s+NAME\s+LOCKED\s+SIZE\s+UPLOAD TIME \(UTC\+8\)\s+UPLOADER\n17\s+notes 1\.txt\s+no\s+3 B\s+2025-01-01 08:00:00\s+alice/)
  const empty = terminal('guest', [])
  await empty.run('ls')
  assert.deepEqual(empty.output, ['No files.\n'])
})

test('read-only roles cannot open the picker or remove a file', async () => {
  for (const role of ['guest', 'user', 'downloader']) {
    const { files, run, removed, output } = terminal(role)
    files.pickFiles = async () => { throw new Error('picker opened') }
    await run('upload')
    await run('rm --id 17')
    assert.deepEqual(removed, [])
    assert.deepEqual(output, ['upload: command not found', 'rm: command not found'])
  }
})

test('upload passes all selected files and the command signal to one request', async () => {
  const { run, files, controller, output, progress } = terminal('uploader')
  const chosen = [new File(['abc'], entry.name), new File([], '空.txt')]
  files.pickFiles = async () => chosen
  const uploads: File[][] = []
  files.uploadFiles = async (selection, signal, onProgress) => {
    assert.equal(signal, controller.signal)
    uploads.push(selection)
    onProgress?.({ loaded: 256, total: 512 })
    onProgress?.({ loaded: 512, total: 512 })
    assert.deepEqual(output, [])
    return [entry, { ...entry, id: 18, name: '空.txt', size: 0 }]
  }
  await run('upload')
  assert.deepEqual(uploads, [chosen])
  assert.deepEqual(progress, [
    'Uploading 2 files...',
    'Uploading 2 files 50% (256 B / 512 B)',
    'Uploading 2 files 100% (512 B / 512 B) · Waiting for server confirmation...',
  ])
  assert.deepEqual(output, [
    'Uploaded notes 1.txt (ID 17, 3 bytes)\n',
    'Uploaded 空.txt (ID 18, 0 bytes)\n',
  ])
})

test('a completed request body can still fail on the server', async () => {
  const { run, files, output } = terminal('uploader')
  files.pickFiles = async () => [new File(['abc'], entry.name)]
  files.uploadFiles = async (_selection, _signal, onProgress) => {
    onProgress?.({ loaded: 512, total: 512 })
    throw new Error('Could not store files')
  }
  await run('upload')
  assert.deepEqual(output, ['Could not store files'])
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
  const own = terminal('admin')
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
  const { run, files, output, controller } = terminal('admin')
  files.removeFile = async () => { throw new Error('File is locked') }
  await run('rm --id 17')
  assert.deepEqual(output, ['File is locked'])
  let called = false
  files.listFiles = async () => {
    controller.abort()
    return [entry]
  }
  files.removeFile = async () => { called = true }
  await run('rm notes 1.txt')
  assert.equal(called, false)
})

test('guest, user and uploader have no download, lock or remove commands', async () => {
  for (const role of ['guest', 'user', 'uploader']) {
    const { run, output, downloads, locks, removed } = terminal(role)
    await run('download --id 17')
    await run('filelock --id 17')
    await run('filelock --unlock --id 17')
    await run('rm notes 1.txt')
    assert.deepEqual(output, [
      'download: command not found',
      'filelock: command not found',
      'filelock: command not found',
      'rm: command not found',
    ])
    assert.deepEqual([downloads, locks, removed], [[], [], []])
  }
})

test('downloader can download by exact name and ID and save the server file', async () => {
  const { run, downloads, saved, files } = terminal('downloader')
  await run('download "notes 1.txt"')
  files.listFiles = async () => { throw new Error('unexpected lookup') }
  await run('download --id 18')
  assert.deepEqual(downloads, [17, 18])
  assert.deepEqual(saved.map(file => file.name), [entry.name, entry.name])
  assert.equal(await saved[0].text(), 'abc')
})

test('download reports bytes with or without a total before saving the server file', async () => {
  const { run, files, output, progress, saved } = terminal('downloader')
  const started = Promise.withResolvers<void>()
  const response = Promise.withResolvers<File>()
  files.downloadFile = (_id, _signal, onProgress) => {
    onProgress?.({ loaded: 1024 })
    onProgress?.({ loaded: 2048, total: 8192 })
    started.resolve()
    return response.promise
  }
  const command = run('download --id 17')
  await started.promise
  assert.deepEqual(progress, [
    'Downloading file ID 17...',
    'Downloading file ID 17 1.0 KiB',
    'Downloading file ID 17 25% (2.0 KiB / 8.0 KiB)',
  ])
  assert.deepEqual(saved, [])
  assert.deepEqual(output, [])
  response.resolve(new File(['abc'], entry.name))
  await command
  assert.equal(saved.length, 1)
  assert.deepEqual(output, ['Downloaded notes 1.txt (ID 17)\n'])
})

test('ls shows locks, name lookup blocks locked downloads and deletion, and unlock is explicit', async () => {
  const { run, locks, downloads, removed, output } = terminal('admin', [{ ...entry, size: 1536, is_lock: true }])
  await run('ls')
  assert.match(output[0], /notes 1\.txt\s+yes\s+1\.5 KiB\s+2025-01-01 08:00:00\s+alice/)
  await run('download notes 1.txt')
  await run('rm notes 1.txt')
  assert.deepEqual(output.slice(1), ['File is locked', 'File is locked'])
  assert.deepEqual([downloads, removed], [[], []])
  await run('filelock --unlock "notes 1.txt"')
  await run('filelock --id 17')
  await run('filelock --unlock --id 17')
  await run("filelock 'notes 1.txt'")
  assert.deepEqual(locks, [[17, false], [17, true], [17, false], [17, true]])
})

test('ambiguous names, missing files and invalid selectors never download or change locks', async () => {
  for (const command of ['download', 'filelock', 'filelock --unlock']) {
    const { run, output, downloads, locks } = terminal('admin', [entry, { ...entry, id: 18 }])
    await run(`${command} notes 1.txt`)
    assert.ok(output[0].includes(`multiple matches. Use ${command} --id`))
    await run(`${command} missing`)
    assert.match(output[1], /file not found/)
    for (const target of ['', '--id', '--id -1', '--id 0', '--id 1 2', '--id 9007199254740992']) {
      await run(`${command} ${target}`)
      assert.match(output.at(-1)!, /Usage:/)
    }
    assert.deepEqual([downloads, locks], [[], []])
  }
})

test('download errors and cancellation never trigger a browser save', async () => {
  const { run, files, saved, output, progress, controller } = terminal('admin')
  files.downloadFile = async () => { throw new Error('File is locked') }
  await run('download --id 17')
  files.downloadFile = async (_id, _signal, onProgress) => {
    controller.abort()
    onProgress?.({ loaded: 3, total: 3 })
    return new File([], entry.name)
  }
  await run('download --id 17')
  assert.deepEqual(saved, [])
  assert.deepEqual(output, ['File is locked'])
  assert.deepEqual(progress, ['Downloading file ID 17...', 'Downloading file ID 17...'])
})

test('interrupting name resolution skips the download or lock request', async () => {
  for (const command of ['download', 'filelock', 'filelock --unlock']) {
    const { run, files, downloads, locks, output, controller } = terminal('admin')
    files.listFiles = async () => {
      controller.abort()
      return [entry]
    }
    await run(`${command} notes 1.txt`)
    assert.deepEqual([downloads, locks, output], [[], [], []])
  }
})

test('ls limits long names and aligns the lock column for wide characters', async () => {
  let rows: string[][] = []
  const { run } = terminal('guest', [
    { ...entry, name: 'a'.repeat(60) + '.txt' },
    { ...entry, name: '文'.repeat(60) + '.txt' },
    { ...entry, name: '👩‍💻'.repeat(60) + '.txt' },
    entry,
  ], table => { rows = table })
  await run('ls')
  assert.deepEqual(rows.map(row => row[1]), [
    'NAME', 'a'.repeat(15) + '…aaaa.txt', '文'.repeat(7) + '…文文.txt',
    '👩‍💻'.repeat(7) + '…👩‍💻👩‍💻.txt', entry.name,
  ])
  for (const row of rows.slice(1)) {
    assert.deepEqual(row.slice(2), ['no', '3 B', '2025-01-01 08:00:00', 'alice'])
  }
})
