import { isAxiosError } from 'axios'
import { endpoints } from '../config/api'
import type { FileProgressHandler, UploadedFile } from '../lib/files/types'
import { request, requestWithResponse } from './request'

async function fileError(error: unknown): Promise<never> {
  if (isAxiosError(error)) {
    const status = error.response?.status
    if (status === 401) throw new Error('Session expired. Sign in again.')
    if (status && status < 500) {
      // Axios also returns JSON errors as blobs for download requests.
      const data = error.response?.data
      const body = data instanceof Blob ? await new Response(data).json().catch(() => null) : data
      if (typeof body?.detail === 'string') throw new Error(body.detail)
    }
  }
  throw new Error('File service unavailable. Try again.')
}

export const filesApi = {
  listFiles(signal?: AbortSignal) {
    return request<UploadedFile[]>({ method: 'GET', url: endpoints.files, signal }).catch(fileError)
  },

  uploadFiles(files: File[], signal?: AbortSignal, onProgress?: FileProgressHandler) {
    const data = new FormData()
    for (const file of files) data.append('files', file)
    return request<UploadedFile[]>({
      method: 'POST',
      url: endpoints.files,
      data,
      signal,
      timeout: 0,
      onUploadProgress: onProgress,
    }).catch(fileError)
  },

  async downloadFile(id: number, signal?: AbortSignal, onProgress?: FileProgressHandler): Promise<File> {
    const { data, headers } = await requestWithResponse<Blob>({
      method: 'GET',
      url: endpoints.downloadFile(id),
      responseType: 'blob',
      signal,
      timeout: 0,
      onDownloadProgress: onProgress,
    }).catch(fileError)
    const encoded = /filename\*=UTF-8''([^;]+)/i.exec(headers['content-disposition'])?.[1]
    const name = encoded ? decodeURIComponent(encoded) : `file-${id}`
    return new File([data], name, { type: data.type })
  },

  async setFileLock(id: number, locked: boolean, signal?: AbortSignal): Promise<void> {
    await request<void>({
      method: 'PUT',
      url: endpoints.fileLock(id),
      data: { is_lock: locked },
      signal,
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
