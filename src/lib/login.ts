import { isAxiosError } from 'axios'
import { endpoints } from '../config/api'
import { request } from './request'
import type { Principal } from './terminal/types'

type Credentials = { username: string; password: string }

export async function login(credentials?: Credentials): Promise<Principal | null> {
  try {
    const principal = await request<Principal>({
      method: 'POST',
      url: credentials ? endpoints.login : endpoints.guestLogin,
      data: credentials ?? {},
    })
    if (typeof principal?.id !== 'string' || !Array.isArray(principal.roles)) {
      throw new Error('Invalid login response')
    }
    return principal
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) return null
    throw error
  }
}
