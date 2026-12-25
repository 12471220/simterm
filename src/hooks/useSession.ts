import { useEffect, useRef, useState } from 'react'
import { api } from '@/api'
import type { Principal } from '../lib/terminal/types'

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

  return { principal, signIn: setPrincipal, session: { logout: signOut } }
}
