import { User } from '@supabase/supabase-js'
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  LogOut,
  Mail,
  RefreshCw,
  Share2,
  Upload,
  X,
} from 'lucide-react'
import { FormEvent, useState } from 'react'
import { ALL_WORDS, ROOTS } from '../data/roots'
import { SyncState } from '../hooks/useProgress'
import { UserProgress } from '../types'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  user: User | null
  isCloudConfigured: boolean
  syncState: SyncState
  lastSyncedAt: string | null
  progress: UserProgress
  onSignInGoogle: () => Promise<{ error: string | null }>
  onSignInEmail: (email: string, password: string) => Promise<{ error: string | null }>
  onSignUpEmail: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ error: string | null; needsConfirm: boolean }>
  onSignOut: () => Promise<void>
  onSyncNow: () => Promise<void>
  onExportBackup: () => string
  onImportBackup: (code: string) => boolean
}

export function AuthModal({
  open,
  onClose,
  user,
  isCloudConfigured,
  syncState,
  lastSyncedAt,
  progress,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
  onSignOut,
  onSyncNow,
  onExportBackup,
  onImportBackup,
}: AuthModalProps) {
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  const [shareCopied, setShareCopied] = useState(false)
  const [showBackupBox, setShowBackupBox] = useState(false)
  const [backupCopied, setBackupCopied] = useState(false)
  const [importInput, setImportInput] = useState('')
  const [importFeedback, setImportFeedback] = useState<string | null>(null)

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setInfoMsg(null)
    setSubmitting(true)

    if (authTab === 'login') {
      const res = await onSignInEmail(email.trim(), password)
      if (res.error) setErrorMsg(res.error)
      else {
        setEmail('')
        setPassword('')
      }
    } else {
      const res = await onSignUpEmail(email.trim(), password, displayName.trim() || undefined)
      if (res.error) setErrorMsg(res.error)
      else if (res.needsConfirm) {
        setInfoMsg('註冊成功！請到信箱點擊驗證連結，完成後即可登入同步進度。')
      } else {
        setEmail('')
        setPassword('')
        setDisplayName('')
      }
    }
    setSubmitting(false)
  }

  const handleGoogle = async () => {
    setErrorMsg(null)
    setSubmitting(true)
    const res = await onSignInGoogle()
    if (res.error) {
      setErrorMsg(res.error)
      setSubmitting(false)
    }
  }

  const handleShare = async () => {
    const shareUrl = window.location.origin
    const text = `我在 RootCraft 字根學堂已學會 ${progress.masteredWordIds.length}/${ALL_WORDS.length} 個英文核心單字！推薦這個像拼樂高一樣學英文字根的免費網站：`

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'RootCraft 字根學堂',
          text,
          url: shareUrl,
        })
        return
      } catch {
        // User cancelled or fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`)
      setShareCopied(true)
      window.setTimeout(() => setShareCopied(false), 2500)
    } catch {
      setInfoMsg(`請複製連結分享：${shareUrl}`)
    }
  }

  const handleCopyBackup = async () => {
    const code = onExportBackup()
    try {
      await navigator.clipboard.writeText(code)
      setBackupCopied(true)
      window.setTimeout(() => setBackupCopied(false), 2500)
    } catch {
      setImportInput(code)
      setImportFeedback('已將備份碼顯示在下方框內，請手動全選複製。')
    }
  }

  const handleImport = () => {
    if (!importInput.trim()) return
    const ok = onImportBackup(importInput)
    if (ok) {
      setImportFeedback('進度已成功匯入！')
      setImportInput('')
    } else {
      setImportFeedback('備份碼格式不正確，請確認有完整複製。')
    }
  }

  const userName =
    (user?.user_metadata?.display_name as string | undefined) ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    '學習者'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="animate-pop-in relative z-10 max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-[#E7E2D8] bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1917]">雲端同步與分享</h2>
              <p className="text-[11px] text-[#78716C]">手機與電腦跨裝置保留學習紀錄</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="關閉視窗"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F4] text-[#57534E] hover:bg-[#F5F2EB] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Share Card (Always available!) */}
        <div className="mb-5 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED]/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#9A3412]">分享給朋友一起學</div>
              <p className="mt-0.5 text-[11px] text-[#78350F]">
                目前進度：{progress.masteredRootIds.length}/{ROOTS.length} 字根 ·{' '}
                {progress.masteredWordIds.length}/{ALL_WORDS.length} 單字
              </p>
            </div>
            <button
              onClick={handleShare}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#C2410C] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#9A3412] cursor-pointer"
            >
              {shareCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  已複製
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  分享連結
                </>
              )}
            </button>
          </div>
        </div>

        {/* Cloud Auth Section */}
        {!isCloudConfigured ? (
          <div className="rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#44403C]">
              <CloudOff className="h-4 w-4 text-[#78716C]" />
              雲端資料庫尚未綁定（目前為本機自動存檔）
            </div>
            <p className="text-xs leading-relaxed text-[#57534E]">
              你現在的學習紀錄都已自動存在本機瀏覽器。只要在專案中填入 Supabase 專案的{' '}
              <code className="font-mono-code rounded bg-white px-1 py-0.5 text-[11px]">
                VITE_SUPABASE_URL
              </code>{' '}
              與{' '}
              <code className="font-mono-code rounded bg-white px-1 py-0.5 text-[11px]">
                VITE_SUPABASE_ANON_KEY
              </code>
              ，這裡就會立即開啟 Google / Email 雲端帳號登入與跨裝置同步！
            </p>
          </div>
        ) : user ? (
          /* Signed-in Cloud Status */
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#065F46] truncate">{userName}</div>
                  <div className="text-xs text-[#047857] truncate">{user.email}</div>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#059669] shadow-2xs">
                  {syncState === 'syncing'
                    ? '同步中...'
                    : syncState === 'error'
                      ? '同步失敗'
                      : lastSyncedAt
                        ? `已同步 ${lastSyncedAt}`
                        : '雲端已連線'}
                </span>
              </div>
              <p className="mt-2.5 text-[11px] text-[#065F46]/80">
                在手機或電腦登入同一個帳號，你學會的字根、單字與測驗錯題都會自動同步！
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onSyncNow}
                disabled={syncState === 'syncing'}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF8F4] cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`} />
                立即同步
              </button>
              <button
                onClick={async () => {
                  await onSignOut()
                  onClose()
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                登出帳號
              </button>
            </div>
          </div>
        ) : (
          /* Login / Signup Form */
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleGoogle}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E7E2D8] bg-white px-4 py-3 text-sm font-semibold text-[#1C1917] shadow-2xs transition-colors hover:bg-[#FAF8F4] cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              使用 Google 帳號繼續
            </button>

            <div className="flex items-center gap-3 text-[11px] text-[#A8A29E]">
              <span className="h-px flex-1 bg-[#E7E2D8]" />
              或使用 Email
              <span className="h-px flex-1 bg-[#E7E2D8]" />
            </div>

            <div className="grid grid-cols-2 rounded-xl bg-[#F5F2EB] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login')
                  setErrorMsg(null)
                  setInfoMsg(null)
                }}
                className={`rounded-lg py-1.5 transition-colors cursor-pointer ${
                  authTab === 'login' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-[#78716C]'
                }`}
              >
                登入
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup')
                  setErrorMsg(null)
                  setInfoMsg(null)
                }}
                className={`rounded-lg py-1.5 transition-colors cursor-pointer ${
                  authTab === 'signup' ? 'bg-white text-[#1C1917] shadow-2xs' : 'text-[#78716C]'
                }`}
              >
                註冊新帳號
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {authTab === 'signup' && (
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="你的暱稱（選填）"
                  className="w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:bg-white focus:outline-none"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email 信箱"
                className="w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:bg-white focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="密碼（至少 6 碼）"
                className="w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:bg-white focus:outline-none"
              />

              {errorMsg && (
                <div className="rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
                  {errorMsg}
                </div>
              )}
              {infoMsg && (
                <div className="rounded-xl bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#065F46]">
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#1C1917] px-4 py-3 text-sm font-semibold text-white hover:bg-[#292524] disabled:opacity-50 cursor-pointer"
              >
                <Mail className="h-4 w-4" />
                {submitting
                  ? '處理中...'
                  : authTab === 'login'
                    ? '登入並同步紀錄'
                    : '免費註冊並保留紀錄'}
              </button>
            </form>
          </div>
        )}

        {/* Local Backup Code Accordion (Handy fallback even without login) */}
        <div className="mt-5 border-t border-[#F0ECE4] pt-4">
          <button
            type="button"
            onClick={() => setShowBackupBox((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-semibold text-[#78716C] hover:text-[#1C1917] cursor-pointer"
          >
            <span>免帳號手動備份／移轉進度碼</span>
            <span>{showBackupBox ? '收合 ▲' : '展開 ▼'}</span>
          </button>

          {showBackupBox && (
            <div className="mt-3 space-y-2.5 rounded-2xl bg-[#FAF8F4] p-3.5">
              <button
                type="button"
                onClick={handleCopyBackup}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F5F2EB] cursor-pointer"
              >
                {backupCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                    已複製我的進度備份碼
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <Download className="h-3.5 w-3.5" />
                    複製目前進度備份碼
                  </>
                )}
              </button>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={importInput}
                  onChange={(e) => setImportInput(e.target.value)}
                  placeholder="貼上備份碼以還原進度..."
                  className="min-w-0 flex-1 rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs focus:border-[#C2410C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleImport}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#1C1917] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  匯入
                </button>
              </div>
              {importFeedback && (
                <p className="text-[11px] font-medium text-[#047857]">{importFeedback}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
