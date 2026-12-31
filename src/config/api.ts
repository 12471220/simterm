import type { CreateAxiosDefaults } from 'axios'
import { createMockAdapter } from '../mocks/adapter'

export const endpoints = {
  login: '/login',
  guestLogin: '/login/guest',
  me: '/me',
  logout: '/logout',
  users: '/users',
  roles: '/roles',
  grant: '/roles/grant',
  revoke: '/roles/revoke',
  files: '/files',
  downloadFile: (id: number) => `/files/${id}/download`,
  fileLock: (id: number) => `/files/${id}/lock`,
}

export const httpConfig: CreateAxiosDefaults = {
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  timeout: 10_000,
}

// mock
if (import.meta.env.VITE_USE_MOCK === 'true') {
  httpConfig.adapter = createMockAdapter(import.meta.env.VITE_MOCK_BASE_URL, {
    [`POST ${endpoints.login}`]: 'login.json',
    [`POST ${endpoints.guestLogin}`]: 'guest.json',
    [`GET ${endpoints.me}`]: 'session.json',
    [`POST ${endpoints.logout}`]: 'session.json',
    [`GET ${endpoints.files}`]: 'files.json',
  })
}
