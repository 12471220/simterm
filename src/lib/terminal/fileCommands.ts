import type { Command, FileActions, UploadedFile } from './types'

const writers = ['uploader', 'admin']

function fileService(files?: FileActions): FileActions {
  if (!files) throw new Error('File service unavailable.')
  return files
}

function formatList(entries: UploadedFile[]) {
  const rows = [
    ['ID', 'BYTES', 'UPLOADER', 'UPLOADED (UTC)', 'NAME'],
    ...entries.map(({ id, size, uploaded_by, uploaded_at, name }) => [
      String(id),
      String(size),
      uploaded_by,
      new Date(uploaded_at * 1000).toISOString().slice(0, 19).replace('T', ' '),
      name,
    ]),
  ]
  const widths = rows[0].slice(0, -1).map((_, i) =>
    rows.reduce((max, row) => Math.max(max, row[i].length), 0),
  )
  return rows.map((row) =>
    row.map((cell, i) => cell.padEnd(widths[i] ?? 0)).join('  '),
  ).join('\n')
}

const upload: Command = {
  name: 'upload',
  description: 'Choose files to upload (uploader or admin)',
  permissions: writers,
  async execute({ args, io, files, signal }) {
    if (args.length) throw new Error('Usage: upload')
    const service = fileService(files)
    const selection = await service.pickFiles(signal)
    if (!selection.length || signal.aborted) return
    const count = selection.length
    io.write(`Uploading ${count} ${count === 1 ? 'file' : 'files'}...\n`, 'system')
    const uploaded = await service.uploadFiles(selection, signal)
    for (const file of uploaded) {
      io.write(`Uploaded ${file.name} (ID ${file.id}, ${file.size} bytes)\n`)
    }
  },
}

const ls: Command = {
  name: 'ls',
  description: 'List uploaded files',
  async execute({ args, io, files, signal }) {
    if (args.length) throw new Error('Usage: ls')
    const entries = await fileService(files).listFiles(signal)
    io.write(entries.length ? formatList(entries) + '\n' : 'No files.\n')
  },
}

const rm: Command = {
  name: 'rm',
  description: 'Permanently delete a file: rm <name> or rm --id <id> (uploader or admin)',
  permissions: writers,
  async execute({ raw, args, io, files, signal }) {
    const service = fileService(files)
    const usage = 'Usage: rm <name> or rm --id <id>'
    if (!args.length) throw new Error(usage)

    let id: number
    if (args[0] === '--id') {
      id = Number(args[1])
      if (args.length !== 2 || !/^\d+$/.test(args[1]) || !Number.isSafeInteger(id) || id < 1) {
        throw new Error(usage)
      }
    } else {
      // Preserve spaces in names. Never choose between duplicate names implicitly.
      const name = raw.trim().slice(rm.name.length).trim().replace(/^(["'])(.*)\1$/, '$2')
      const entries = await service.listFiles(signal)
      const matches = entries.filter((entry) => entry.name === name)
      if (!matches.length) throw new Error(`rm: ${name}: file not found`)
      if (matches.length > 1) throw new Error(`rm: ${name}: multiple matches. Use rm --id <id>`)
      id = matches[0].id
    }
    if (signal.aborted) return
    await service.removeFile(id, signal)
    io.write(`Removed file ID ${id}\n`)
  },
}

export const fileCommands: Command[] = [upload, ls, rm]
