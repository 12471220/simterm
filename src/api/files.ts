import { isAxiosError } from 'axios'
import { endpoints } from '../config/api'
import type { UploadedFile } from '../lib/terminal/types'
import { request } from './request'

function fileError(error: unknown): never {
  if (isAxiosError(error)) {
    const status = error.response?.status
    if (status === 401) throw new Error('Session expired. Sign in again.')
    const detail = error.response?.data?.detail
    if (status && status < 500 && typeof detail === 'string') throw new Error(detail)
  }
  throw new Error('File service unavailable. Try again.')
}

export const filesApi = {
  listFiles(signal?: AbortSignal) {
    return request<UploadedFile[]>({ method: 'GET', url: endpoints.files, signal }).catch(fileError)
  },

  uploadFiles(files: File[], signal?: AbortSignal) {
    const data = new FormData()
    for (const file of files) data.append('files', file)
    return request<UploadedFile[]>({
      method: 'POST',
      url: endpoints.files,
      data,
      signal,
      timeout: 0,
    }).catch(fileError)
  },

  async removeFile(id: number, signal?: AbortSignal): Promise<void> {
    await request<void>({
      method: 'DELETE',
      url: `${endpoints.files}/${id}`,
      signal,
    }).catch(fileError)
  },
}
