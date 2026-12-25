import { useCallback, useEffect, useRef } from 'react'
import { api } from '@/api'
import { pickFiles } from '../lib/pickFiles'
import { saveFile } from '../lib/saveFile'
import { executeCommand } from '../lib/terminal/executor'
import type { FileActions, TerminalIO } from '../lib/terminal/types'
import { useTerminal } from './useTerminal'

const files: FileActions = {
  pickFiles,
  uploadFiles: api.uploadFiles,
  listFiles: api.listFiles,
  downloadFile: api.downloadFile,
  saveFile,
  setFileLock: api.setFileLock,
  removeFile: api.removeFile,
}

export function useCommandRunner() {
  const { state, dispatch, registry, principal, session, policy } = useTerminal()
  const abortRef = useRef<AbortController | null>(null)
  const running = state.status === 'running'

  const run = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || abortRef.current !== null) return

      const controller = new AbortController()
      abortRef.current = controller
      dispatch({ type: 'setStatus', status: 'running' })

      const io: TerminalIO = {
        write(chunk, kind = 'stdout') {
          if (controller.signal.aborted) return
          dispatch({ type: 'writeChunk', kind, chunk })
        },
        clear() {
          dispatch({ type: 'clear' })
        },
      }

      try {
        await executeCommand({
          raw: text,
          registry,
          io,
          signal: controller.signal,
          policy,
          principal,
          session,
          files,
        })
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
          dispatch({ type: 'closeLine' })
          dispatch({ type: 'setStatus', status: 'idle' })
        }
      }
    },
    [dispatch, registry, policy, principal, session],
  )

  const cancel = useCallback(() => {
    const controller = abortRef.current
    if (!controller) return
    abortRef.current = null
    controller.abort()
    dispatch({ type: 'closeLine' })
    dispatch({ type: 'setStatus', status: 'idle' })
  }, [dispatch])

  useEffect(() => () => abortRef.current?.abort(), [])

  return { run, cancel, running }
}
