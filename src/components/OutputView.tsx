import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { useTerminal } from '../hooks/useTerminal'

type OutputViewProps = {
  scrollRef: RefObject<HTMLDivElement | null>
}

export function OutputView({ scrollRef }: OutputViewProps) {
  const { state } = useTerminal()
  const { lines, progress } = state
  const showingProgress = progress !== null

  useLayoutEffect(() => {
    const container = scrollRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [lines, showingProgress, scrollRef])

  return (
    <div className="terminal-output">
      {lines.map((line) => (
        <div key={line.id} className={`terminal-line terminal-line--${line.kind}`}>
          {line.rows ? (
            <div className="terminal-table">
              <table>
                <tbody>
                  {line.rows.map((row, index) => (
                    <tr className="terminal-row" key={index}>
                      {row.map((cell, column) => index === 0 ? (
                        <th key={column} scope="col">{cell}</th>
                      ) : (
                        <td key={column} dir="auto">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : line.kind === 'command' ? (
            <>
              <span className="terminal-prompt">$ </span>
              {line.text}
            </>
          ) : (
            line.text
          )}
        </div>
      ))}
      {showingProgress && <div className="terminal-line terminal-line--system">{progress}</div>}
    </div>
  )
}
