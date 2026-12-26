export type UploadedFile = {
  id: number
  name: string
  size: number
  uploaded_by: string
  uploaded_at: number
  is_lock: boolean
}

export type FileProgressHandler = (progress: { loaded: number; total?: number }) => void

export type FileActions = {
  pickFiles(signal: AbortSignal): Promise<File[]>
  uploadFiles(files: File[], signal: AbortSignal, onProgress?: FileProgressHandler): Promise<UploadedFile[]>
  listFiles(signal: AbortSignal): Promise<UploadedFile[]>
  downloadFile(id: number, signal: AbortSignal, onProgress?: FileProgressHandler): Promise<File>
  saveFile(file: File): void
  setFileLock(id: number, locked: boolean, signal: AbortSignal): Promise<void>
  removeFile(id: number, signal: AbortSignal): Promise<void>
}
