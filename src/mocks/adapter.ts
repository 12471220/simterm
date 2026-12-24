import axios, { AxiosHeaders, type AxiosAdapter } from 'axios'

export function createMockAdapter(baseURL: string, routes: Record<string, string>): AxiosAdapter {
  const send = axios.getAdapter(axios.defaults.adapter)

  return async ({ method, url, signal, timeout, validateStatus }) => {
    const key = `${method?.toUpperCase()} ${url}`
    const path = routes[key]
    if (!path) throw new Error(`No mock configured for ${key}`)

    // 单独构造静态资源请求，避免转发原请求的凭据、参数或请求体。
    return send({
      method: 'get',
      baseURL,
      url: path,
      headers: new AxiosHeaders(),
      signal,
      timeout,
      validateStatus,
    })
  }
}
