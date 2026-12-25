import { isAxiosError, type AxiosRequestConfig } from 'axios'
import { endpoints } from '../config/api'
import type { Principal } from '../lib/terminal/types'
import { request } from './request'

type Credentials = { username: string; password: string }

async function requestPrincipal(config: AxiosRequestConfig): Promise<Principal | null> {
  try {
    const principal = await request<Principal | null>(config)
    if (principal === null) return null
    if (typeof principal.id !== 'string' || !Array.isArray(principal.roles)) {
      throw new Error('Invalid login response')
    }
    return principal
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) return null
    throw error
  }
}

export const authApi = {
  login(credentials: Credentials) {
    return requestPrincipal({ method: 'POST', url: endpoints.login, data: credentials })
  },

  loginGuest() {
    return requestPrincipal({ method: 'POST', url: endpoints.guestLogin, data: {} })
  },

  getCurrentUser(signal?: AbortSignal) {
    return requestPrincipal({ method: 'GET', url: endpoints.me, signal })
  },

  async logout(): Promise<void> {
    await request<void>({ method: 'POST', url: endpoints.logout, data: {} })
  },
}
