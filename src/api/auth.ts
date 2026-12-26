import { isAxiosError, type AxiosRequestConfig } from 'axios'
import { endpoints } from '../config/api'
import type { Principal, RoleAction } from '../lib/terminal/types'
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
    if (isAxiosError(error) && error.response?.status === 401) {
      if (config.url === endpoints.me) throw new Error('Session expired. Sign in again.', { cause: error })
      return null
    }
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

  async changeRole(action: RoleAction, username: string, role: string, signal: AbortSignal) {
    try {
      return await request<Principal>({
        method: 'POST', url: endpoints[action], data: { username, role }, signal,
      })
    } catch (error) {
      if (isAxiosError(error)) {
        const detail = error.response?.data?.detail
        if (typeof detail === 'string') throw new Error(detail, { cause: error })
      }
      throw new Error('Could not update roles. Try again.', { cause: error })
    }
  },

  async logout(): Promise<void> {
    await request<void>({ method: 'POST', url: endpoints.logout, data: {} })
  },
}
