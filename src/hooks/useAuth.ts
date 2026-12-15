import { User } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { isCloudConfigured, supabase } from '../lib/supabase'

function translateAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) return 'Email 或密碼不正確，請再試一次。'
  if (lower.includes('user already registered')) return '這個 Email 已經註冊過了，請直接登入。'
  if (lower.includes('password should be at least')) return '密碼長度至少需要 6 個字元。'
  if (lower.includes('email not confirmed')) return '請先到信箱點擊驗證信，再回來登入。'
  if (lower.includes('unable to validate email')) return 'Email 格式不正確，請確認後重試。'
  if (lower.includes('rate limit')) return '操作過於頻繁，請稍候一分鐘再試。'
  return message
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(isCloudConfigured)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setUser(data.session?.user ?? null)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return { error: '尚未設定雲端連線。' }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
    return { error: error ? translateAuthError(error.message) : null }
  }, [])

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: '尚未設定雲端連線。' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? translateAuthError(error.message) : null }
  }, [])

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      if (!supabase) return { error: '尚未設定雲端連線。', needsConfirm: false }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: displayName ? { display_name: displayName } : undefined,
        },
      })
      if (error) return { error: translateAuthError(error.message), needsConfirm: false }
      const needsConfirm = Boolean(data.user && !data.session)
      return { error: null, needsConfirm }
    },
    []
  )

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  return {
    user,
    loading,
    isCloudConfigured,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  }
}
