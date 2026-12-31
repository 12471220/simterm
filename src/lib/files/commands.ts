import type { Command } from '../commands/types'
import { formatUtc8 } from '../utils/time.ts'
import type { FileActions, UploadedFile } from './types'

const admins = ['admin']

function fileService(files?: FileActions): FileActions {
  if (!files) throw new Error('File service unavailable.')
  return files
}

const nameWidth = 24
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

// calculate the width of the character
function cellWidth(char: string) {
  return /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Emoji_Presentation}\uff01-\uff60]/u.test(char) ? 2 : 1
}

function displayName(name: string) {
  const chars = Array.from(segmenter.segment(name.replace(/[\r\n\t]/g, ' ')), part => part.segment)
  const width = chars.reduce((sum, char) => sum + cellWidth(char), 0)
  if (width <= nameWidth) return chars.join('')

  // Keep the end of the filename visible, including common extensions.
  let tail = ''
  let used = 0
  for (const char of chars.reverse()) {
    if (used + cellWidth(char) > 8) break
    tail = char + tail
    used += cellWidth(char)
  }
  let head = ''
  used += 1 // for `...`
  for (const char of chars.reverse()) {
    if (used + cellWidth(char) > nameWidth) break
    head += char
    used += cellWidth(char)
  }
  return head + '…' + tail
}

function formatList(entries: UploadedFile[]) {
  return [
    ['ID', 'NAME', 'LOCKED', 'SIZE', 'UPLOAD_TIME (UTC+8)', 'UPLOADER'],
    ...entries.map(({ id, name, is_lock, size, uploaded_at, uploaded_by }) => [
      String(id),
      displayName(name),
      is_lock ? 'yes' : 'no',
      formatBytes(size),
      formatUtc8(uploaded_at),
      uploaded_by,
    ]),
  ]
}

function formatBytes(bytes: number) {
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MiB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KiB`
  return `${bytes} B`
}

function formatProgress(loaded: number, total?: number) {
  if (!total) return formatBytes(loaded)
  const percent = Math.min(100, Math.floor(loaded / total * 100))
  return `${percent}% (${formatBytes(loaded)} / ${formatBytes(total)})`
}

const upload: Command = {
  name: 'upload',
  description: 'Choose files to upload (uploader or admin)',
  permissions: ['uploader', 'admin'],
  async execute({ args, io, files, signal }) {
    if (args.length) throw new Error('Usage: upload')
    const service = fileService(files)
    const selection = await service.pickFiles(signal)
    if (!selection.length || signal.aborted) return
    const count = selection.length
    const label = `Uploading ${count} ${count === 1 ? 'file' : 'files'}`
    if (io.writeProgress) io.writeProgress(`${label}...`)
    else io.write(`${label}...\n`, 'system')
    const uploaded = await service.uploadFiles(selection, signal, ({ loaded, total }) => {
      const waiting = total && loaded >= total ? ' · Waiting for server confirmation...' : ''
      io.writeProgress?.(`${label} ${formatProgress(loaded, total)}${waiting}`)
    })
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
    if (!entries.length) return io.write('No files.\n')
    const rows = formatList(entries)
    if (io.writeTable) io.writeTable(rows)
    else io.write(rows.map(row => row.join('  ')).join('\n') + '\n')
  },
}

async function resolveFileId(
  command: string,
  target: string,
  service: FileActions,
  signal: AbortSignal,
) {
  const usage = `Usage: ${command} <name> or ${command} --id <id>`
  const [flag, value, extra] = target.split(/\s+/)
  if (flag === '--id') {
    const id = Number(value)
    if (extra || !/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
      throw new Error(usage)
    }
    return id
  }

  // Preserve spaces in names. Never choose between duplicate names implicitly.
  const name = target.replace(/^(["'])(.*)\1$/, '$2')
  if (!name) throw new Error(usage)
  const entries = await service.listFiles(signal)
  const matches = entries.filter((entry) => entry.name === name)
  if (!matches.length) throw new Error(`${command}: ${name}: file not found`)
  if (matches.length > 1) {
    throw new Error(`${command}: ${name}: multiple matches. Use ${command} --id <id>`)
  }
  if (matches[0].is_lock && (command === 'rm' || command === 'download')) {
    throw new Error('File is locked')
  }
  return matches[0].id
}

const download: Command = {
  name: 'download',
  description: 'Download an unlocked file: download <name> or download --id <id> (downloader or admin)',
  permissions: ['downloader', 'admin'],
  async execute({ raw, io, files, signal }) {
    const service = fileService(files)
    const target = raw.trim().slice(download.name.length).trim()
    const id = await resolveFileId(download.name, target, service, signal)
    if (signal.aborted) return
    const label = `Downloading file ID ${id}`
    io.writeProgress?.(`${label}...`)
    const file = await service.downloadFile(id, signal, ({ loaded, total }) => {
      io.writeProgress?.(`${label} ${formatProgress(loaded, total)}`)
    })
    if (signal.aborted) return
    service.saveFile(file)
    io.write(`Downloaded ${file.name} (ID ${id})\n`)
  },
}

const fileLock: Command = {
  name: 'filelock',
  description: 'Lock or unlock a file: filelock [--unlock] <name> or --id <id> (admin)',
  permissions: admins,
  async execute({ raw, args, io, files, signal }) {
    const service = fileService(files)
    const unlock = args[0] === '--unlock'
    const target = raw.trim().slice(fileLock.name.length).trim()
    const id = await resolveFileId(
      unlock ? `${fileLock.name} --unlock` : fileLock.name,
      unlock ? target.slice('--unlock'.length).trim() : target,
      service,
      signal,
    )
    if (signal.aborted) return
    await service.setFileLock(id, !unlock, signal)
    io.write(`${unlock ? 'Unlocked' : 'Locked'} file ID ${id}\n`)
  },
}

const rm: Command = {
  name: 'rm',
  description: 'Permanently delete an unlocked file: rm <name> or rm --id <id> (admin)',
  permissions: admins,
  async execute({ raw, io, files, signal }) {
    const service = fileService(files)
    const target = raw.trim().slice(rm.name.length).trim()
    const id = await resolveFileId(rm.name, target, service, signal)
    if (signal.aborted) return
    await service.removeFile(id, signal)
    io.write(`Removed file ID ${id}\n`)
  },
}

export const fileCommands: Command[] = [upload, ls, download, fileLock, rm]
