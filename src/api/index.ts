import { authApi } from './auth'
import { filesApi } from './files'

export const api = {
  ...authApi,
  ...filesApi,
}
