import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { useTerminal } from '../hooks/useTerminal'

type OutputViewProps = {
  scrollRef: RefObject<HTMLDivElement | null>
}

export function OutputView({ scrollRef }: OutputViewProps) {
  const { state } = useTerminal()
  const { lines } = state

  useLayoutEffect(() => {
    const container = scrollRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [lines, scrollRef])

  return (
    <div className="terminal-output">
      {lines.map((line) => (
        <div key={line.id} className={`terminal-line terminal-line--${line.kind}`}>
          {line.kind === 'command' ? (
            <>
              <span className="terminal-prompt">$ </span>
              {line.text}
            </>
          ) : (
            line.text
          )}
        </div>
      ))}
    </div>
  )
}
