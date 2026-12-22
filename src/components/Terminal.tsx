import { useState } from 'react'
import type { SubmitEvent } from 'react'

function SimulationTerminal() {
  const prompt = '$ '
  const [command, setCommand] = useState('')
  const [history, setHistory] = useState<string[]>([])

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // 不让表单提交后刷新整个页面

    const text = command.trim()
    if (!text) return

    setHistory((previous) => [...previous, text])
    setCommand('')
  }

  return (
    <div>
      <div id="output-area">
        {history.map((line, index) => (
          <div key={index}>{prompt}{line}</div>
        ))}
      </div>

      <form id="input-form" onSubmit={handleSubmit}>
        <input
          id="input-area"
          type="text"
          placeholder="Enter command..."
          value={command}
          onChange={(event) => setCommand(event.target.value)}
        />
      </form>
    </div>
  )
}

export { SimulationTerminal as Terminal }