export type UploadedFile = {
  id: number
  name: string
  size: number
  uploaded_by: string
  uploaded_at: number
  is_lock: boolean
}

export type FileActions = {
  pickFiles(signal: AbortSignal): Promise<File[]>
  uploadFiles(files: File[], signal: AbortSignal): Promise<UploadedFile[]>
  listFiles(signal: AbortSignal): Promise<UploadedFile[]>
  downloadFile(id: number, signal: AbortSignal): Promise<File>
  saveFile(file: File): void
  setFileLock(id: number, locked: boolean, signal: AbortSignal): Promise<void>
  removeFile(id: number, signal: AbortSignal): Promise<void>
}
