import type { OutputKind, OutputLine } from './types'

export type TerminalStatus = 'idle' | 'running'

export type TerminalState = {
  lines: OutputLine[]
  status: TerminalStatus
  progress: string | null
  openLineId: string | null
  nextId: number
}

export type TerminalAction =
  | { type: 'appendLine'; kind: OutputKind; text: string; rows?: string[][] }
  | { type: 'writeChunk'; kind: OutputKind; chunk: string }
  | { type: 'writeProgress'; text: string }
  | { type: 'closeLine' }
  | { type: 'clear' }
  | { type: 'setStatus'; status: TerminalStatus }

export const initialTerminalState: TerminalState = {
  lines: [],
  status: 'idle',
  progress: null,
  openLineId: null,
  nextId: 1,
}

function writeChunk(state: TerminalState, kind: OutputKind, chunk: string): TerminalState {
  if (chunk.length === 0) return state

  let lines = state.lines
  let openLineId = state.openLineId
  let nextId = state.nextId
  const parts = chunk.split('\n')

  for (let index = 0; index < parts.length; index++) {
    const part = parts[index]
    const isLast = index === parts.length - 1

    // 换行会先关闭上一行，再开始新的一行
    if (index > 0) openLineId = null

    if (part.length === 0) {
      // 空行：只有在没有可关闭的开放行时才需要真正产生一行
      if (!isLast && openLineId === null) {
        lines = [...lines, { id: String(nextId++), kind, text: '' }]
      }
      continue
    }

    const last = lines[lines.length - 1]
    if (openLineId !== null && last && last.id === openLineId && last.kind === kind) {
      lines = [...lines.slice(0, -1), { ...last, text: last.text + part }]
    } else {
      const id = String(nextId++)
      lines = [...lines, { id, kind, text: part }]
      openLineId = id
    }
  }

  if (lines === state.lines && openLineId === state.openLineId && nextId === state.nextId) {
    return state
  }
  return { ...state, lines, openLineId, nextId }
}

export function terminalReducer(state: TerminalState, action: TerminalAction): TerminalState {
  switch (action.type) {
    // add a new line structure, nextId +1
    case 'appendLine':
      return {
        ...state,
        lines: [...state.lines, { id: String(state.nextId), kind: action.kind, text: action.text, ...(action.rows && { rows: action.rows }) }],
        nextId: state.nextId + 1,
        openLineId: null,
      }
    case 'writeChunk':
      return writeChunk(state, action.kind, action.chunk)
    case 'writeProgress':
      return state.status === 'running' && state.progress !== action.text
        ? { ...state, progress: action.text }
        : state
    case 'closeLine':
      return state.openLineId === null ? state : { ...state, openLineId: null }
    case 'clear':
      return { ...state, lines: [], progress: null, openLineId: null }
    case 'setStatus':
      return state.status === action.status ? state : { ...state, status: action.status, progress: null }
  }
}
