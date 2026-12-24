import type { CreateAxiosDefaults } from 'axios'
import { createMockAdapter } from '../mocks/adapter'

export const endpoints = {
  login: '/login',
  guestLogin: 'login/guest',
}

export const httpConfig: CreateAxiosDefaults = {
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10_000,
}

// mock
if (import.meta.env.VITE_USE_MOCK === 'true') {
  httpConfig.adapter = createMockAdapter(import.meta.env.VITE_MOCK_BASE_URL, {
    [`POST ${endpoints.login}`]: 'login.json',
    [`POST ${endpoints.guestLogin}`]: 'guest.json',
  })
}
