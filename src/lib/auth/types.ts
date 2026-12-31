/** Identity of the user running the terminal, used for permission checks. */
export type Principal = {
  id: string
  roles: string[]
  currentIp?: string
  lastLogin?: { at: number; ip?: string }
}

export type RoleAction = 'grant' | 'revoke'

export type RoleInfo = {
  id: number
  name: string
  description: string
}

export type UserInfo = {
  id: number
  username: string
  roles: string[]
}

export type SessionActions = {
  logout(): Promise<void>
  refresh?(signal: AbortSignal): Promise<Principal | null>
  addUser?(username: string, password: string, signal: AbortSignal): Promise<Principal>
  listRoles?(signal: AbortSignal): Promise<RoleInfo[]>
  listUsers?(signal: AbortSignal): Promise<UserInfo[]>
  deleteUser?(target: string | number, signal: AbortSignal): Promise<void>
  changeRole?(action: RoleAction, username: string, role: string, signal: AbortSignal): Promise<Principal>
}
