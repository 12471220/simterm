/** Open the picker synchronously while the submit event still has user activation. */
export function pickFiles(signal: AbortSignal): Promise<File[]> {
  if (signal.aborted) return Promise.resolve([])

  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.hidden = true
    const previous = document.activeElement

    function cleanup() {
      signal.removeEventListener('abort', cancel)
      input.remove()
      if (previous instanceof HTMLElement) previous.focus()
    }

    function cancel() {
      cleanup()
      resolve([])
    }

    input.addEventListener('change', () => {
      const files = Array.from(input.files ?? [])
      cleanup()
      resolve(files)
    }, { once: true })
    input.addEventListener('cancel', cancel, { once: true })
    signal.addEventListener('abort', cancel, { once: true })
    document.body.append(input)
    try {
      input.click()
    } catch (error) {
      cleanup()
      reject(error)
    }
  })
}
