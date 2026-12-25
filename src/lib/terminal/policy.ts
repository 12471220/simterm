import type { Command, Principal } from './types'

export type AccessPolicy = {
  canExecute(principal: Principal, command: Command): boolean
  canSee(principal: Principal, command: Command): boolean
}

export const allowAllPolicy: AccessPolicy = {
  canExecute: () => true,
  canSee: () => true,
}

export const rolePolicy: AccessPolicy = {
  canSee: () => true,
  canExecute({ roles }, { permissions }) {
    return !permissions?.length || permissions.some((role) => roles.includes(role))
  },
}

export const anonymousPrincipal: Principal = {
  id: 'anonymous',
  roles: [],
}
