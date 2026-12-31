import { useEffect, useRef, useState } from 'react'
import { api } from '@/api'
import type { Principal, RoleAction } from '../lib/auth/types'

export function useSession() {
  // undefined 表示正在检查 Cookie，null 表示需要登录。
  const [principal, setPrincipal] = useState<Principal | null>()
  const channel = useRef<BroadcastChannel | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    api.getCurrentUser(signal)
      .catch(() => null)
      .then((user) => {
        if (!signal.aborted) setPrincipal(user)
      })

    // 同源标签页共享 Cookie。仅通知登出，不传递身份或会话凭据。
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel('simterm-session')
      channel.current.onmessage = ({ data }) => {
        if (data !== 'logout') return
        controller.abort()
        setPrincipal((current) => current?.id === 'guest' ? current : null)
      }
    }
    return () => {
      controller.abort()
      channel.current?.close()
      channel.current = null
    }
  }, [])

  async function signOut() {
    if (principal?.id !== 'guest') {
      await api.logout()
      channel.current?.postMessage('logout')
    }
    setPrincipal(null)
  }

  async function refresh(signal: AbortSignal) {
    const latest = await api.getCurrentUser(signal)
    if (latest && !signal.aborted) {
      setPrincipal(current => current && current.id !== 'guest' ? latest : current)
    }
    return latest
  }

  async function changeRole(action: RoleAction, username: string, role: string, signal: AbortSignal) {
    const updated = await api.changeRole(action, username, role, signal)
    if (!signal.aborted) {
      setPrincipal(current => current?.id === updated.id ? updated : current)
    }
    return updated
  }

  return {
    principal,
    signIn: setPrincipal,
    session: {
      logout: signOut,
      refresh,
      changeRole,
      addUser: api.addUser,
      listRoles: api.listRoles,
      listUsers: api.listUsers,
      deleteUser: api.deleteUser,
    },
  }
}
