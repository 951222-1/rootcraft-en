import { User } from '@supabase/supabase-js'
import {
  BookOpen,
  BrainCircuit,
  Cloud,
  Layers,
  RotateCcw,
  Settings2,
  Share2,
  Volume2,
} from 'lucide-react'
import { useState } from 'react'
import { SyncState } from '../hooks/useProgress'
import { ActiveTab, TTSAccent, TTSSpeed } from '../types'

interface HeaderProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  accent: TTSAccent
  speed: TTSSpeed
  onChangeAccent: (accent: TTSAccent) => void
  onChangeSpeed: (speed: TTSSpeed) => void
  onResetProgress: () => void
  masteredWordsCount: number
  totalWordsCount: number
  user: User | null
  syncState: SyncState
  onOpenAuthModal: () => void
}

export function Header({
  activeTab,
  onSelectTab,
  accent,
  speed,
  onChangeAccent,
  onChangeSpeed,
  onResetProgress,
  masteredWordsCount,
  totalWordsCount,
  user,
  syncState,
  onOpenAuthModal,
}: HeaderProps) {
  const [showSettings, setShowSettings] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const navItems: { id: ActiveTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'learn', label: '字根探索', icon: BookOpen },
    { id: 'quiz', label: '互動測驗', icon: BrainCircuit },
    { id: 'affixes', label: '字首字尾表', icon: Layers },
  ]

  const userName =
    (user?.user_metadata?.display_name as string | undefined) ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0]

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E2D8] bg-[#FAF8F4]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6 sm:py-3">
        {/* Brand */}
        <button
          onClick={() => onSelectTab('learn')}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85 cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1C1917] text-[#FAF8F4] shadow-sm">
            <span className="font-display text-lg font-bold tracking-tight">R</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-lg font-bold tracking-tight text-[#1C1917]">
                RootCraft
              </span>
              <span className="text-xs font-semibold text-[#C2410C]">字根學堂</span>
            </div>
            <p className="hidden text-[11px] text-[#78716C] lg:block">
              像拼樂高一樣學懂英文單字
            </p>
          </div>
        </button>

        {/* Desktop Primary Nav (hidden on mobile because MobileBottomNav handles thumb reach) */}
        <nav className="hidden items-center gap-1 rounded-2xl border border-[#E7E2D8] bg-white p-1 shadow-xs md:flex">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1C1917] text-[#FAF8F4] shadow-xs'
                    : 'text-[#57534E] hover:bg-[#F5F2EB] hover:text-[#1C1917]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Right Controls */}
        <div className="relative flex items-center gap-2">
          {/* Compact progress pill on mobile & desktop */}
          <div className="flex items-center gap-1.5 rounded-full border border-[#E7E2D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#57534E]">
            <span className="h-2 w-2 rounded-full bg-[#059669]" />
            <span>
              <strong className="text-[#1C1917]">{masteredWordsCount}</strong>/{totalWordsCount}
            </span>
          </div>

          {/* Cloud Sync / Share button */}
          <button
            onClick={onOpenAuthModal}
            className={`hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:inline-flex ${
              user
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5]'
                : 'border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412] hover:bg-[#FFEDD5]'
            }`}
          >
            {user ? (
              <>
                <Cloud
                  className={`h-4 w-4 ${syncState === 'syncing' ? 'animate-pulse' : ''}`}
                />
                <span className="max-w-[96px] truncate">{userName}</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>雲端同步／分享</span>
              </>
            )}
          </button>

          {/* Voice Settings Button */}
          <button
            onClick={() => {
              setShowSettings((v) => !v)
              setConfirmReset(false)
            }}
            aria-label="語音與學習設定"
            className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              showSettings
                ? 'border-[#1C1917] bg-[#1C1917] text-white'
                : 'border-[#E7E2D8] bg-white text-[#44403C] hover:bg-[#F5F2EB]'
            }`}
          >
            <Settings2 className="h-4 w-4" />
            <span className="hidden lg:inline">語音設定</span>
          </button>

          {showSettings && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => {
                  setShowSettings(false)
                  setConfirmReset(false)
                }}
              />
              <div className="animate-pop-in absolute right-0 top-12 z-50 w-72 rounded-2xl border border-[#E7E2D8] bg-white p-4 shadow-xl">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                  <Volume2 className="h-4 w-4 text-[#C2410C]" />
                  發音朗讀設定 (TTS)
                </div>

                {/* Accent */}
                <div className="mb-3">
                  <div className="mb-1.5 text-xs font-medium text-[#78716C]">發音口音</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { val: 'en-US', label: '美式 US' },
                        { val: 'en-GB', label: '英式 UK' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        onClick={() => onChangeAccent(opt.val)}
                        className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          accent === opt.val
                            ? 'border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]'
                            : 'border-[#E7E2D8] bg-[#FAF8F4] text-[#57534E] hover:bg-[#F5F2EB]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Speed */}
                <div className="mb-4">
                  <div className="mb-1.5 text-xs font-medium text-[#78716C]">朗讀語速</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { val: 0.75, label: '慢速 0.75x' },
                        { val: 0.95, label: '標準 1.0x' },
                        { val: 1.1, label: '流利 1.1x' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        onClick={() => onChangeSpeed(opt.val)}
                        className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          speed === opt.val
                            ? 'border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]'
                            : 'border-[#E7E2D8] bg-[#FAF8F4] text-[#57534E] hover:bg-[#F5F2EB]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#E7E2D8] pt-3">
                  <p className="mb-2 text-[11px] text-[#78716C]">
                    {user
                      ? '已啟用雲端帳號同步，進度會自動跨裝置儲存。'
                      : '學習進度自動儲存在本機瀏覽器；登入雲端帳號可跨手機同步。'}
                  </p>
                  {!confirmReset ? (
                    <button
                      onClick={() => setConfirmReset(true)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      清除目前學習紀錄
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          onResetProgress()
                          setConfirmReset(false)
                          setShowSettings(false)
                        }}
                        className="flex-1 rounded-xl bg-[#DC2626] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                      >
                        確定重置
                      </button>
                      <button
                        onClick={() => setConfirmReset(false)}
                        className="flex-1 rounded-xl border border-[#E7E2D8] px-3 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#F5F2EB] cursor-pointer"
                      >
                        取消
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
