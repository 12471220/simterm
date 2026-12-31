import { isAxiosError, type AxiosRequestConfig } from 'axios'
import { endpoints } from '../config/api'
import type { Principal, RoleAction, RoleInfo, UserInfo } from '../lib/auth/types'
import { request, requestWithResponse } from './request'

type Credentials = { username: string; password: string }

function userError(error: unknown): never {
  // Never forward an Axios error containing the submitted credentials.
  if (isAxiosError(error)) {
    switch (error.response?.status) {
      case 401: throw new Error('Session expired. Sign in again.')
      case 403:
        if (error.response.data?.detail === 'You cannot delete your own account.') {
          throw new Error(error.response.data.detail)
        }
        throw new Error('Access denied.')
      case 404: throw new Error('User not found.')
      case 409: throw new Error('Username already exists.')
      case 422: throw new Error('Invalid username or password.')
    }
  }
  throw new Error('User service unavailable. Try again.')
}

async function requestPrincipal(config: AxiosRequestConfig): Promise<Principal | null> {
  try {
    const { data: principal, headers } = await requestWithResponse<Principal | null>(config)
    if (principal === null) return null
    if (typeof principal.id !== 'string' || !Array.isArray(principal.roles)) {
      throw new Error('Invalid login response')
    }
    const at = Number(headers['x-last-login-at'])
    return {
      ...principal,
      currentIp: headers['x-current-ip'],
      lastLogin: Number.isSafeInteger(at) && at > 0
        ? { at, ip: headers['x-last-login-ip'] }
        : undefined,
    }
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

  addUser(username: string, password: string, signal: AbortSignal) {
    return request<Principal>({
      method: 'POST', url: endpoints.users, data: { username, password }, signal,
    }).catch(userError)
  },

  listRoles(signal: AbortSignal) {
    return request<RoleInfo[]>({ method: 'GET', url: endpoints.roles, signal }).catch(userError)
  },

  listUsers(signal: AbortSignal) {
    return request<UserInfo[]>({
      method: 'GET', url: endpoints.users, params: { details: true }, signal,
    }).catch(userError)
  },

  deleteUser(target: string | number, signal: AbortSignal) {
    const params = typeof target === 'number' ? { id: target } : { username: target }
    return request<void>({
      method: 'DELETE', url: endpoints.users, params, signal,
    }).catch(userError)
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
