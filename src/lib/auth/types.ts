/** Identity of the user running the terminal, used for permission checks. */
export type Principal = {
  id: string
  roles: string[]
}

export type RoleAction = 'grant' | 'revoke'

export type SessionActions = {
  logout(): Promise<void>
  refresh?(signal: AbortSignal): Promise<Principal | null>
  changeRole?(action: RoleAction, username: string, role: string, signal: AbortSignal): Promise<Principal>
}
