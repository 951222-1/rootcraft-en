import { User } from '@supabase/supabase-js'
import {
  Bell,
  BellRing,
  BookOpen,
  BrainCircuit,
  Cloud,
  Flame,
  Layers,
  RotateCcw,
  Settings2,
  Share2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { SyncState } from '../hooks/useProgress'
import { ActiveTab, TTSAccent, TTSSpeed } from '../types'

interface HeaderProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  accent: TTSAccent
  speed: TTSSpeed
  soundEnabled: boolean
  onChangeAccent: (accent: TTSAccent) => void
  onChangeSpeed: (speed: TTSSpeed) => void
  onToggleSound: () => void
  onResetProgress: () => void
  xp: number
  dailyStreak: number
  user: User | null
  syncState: SyncState
  pushEnabled: boolean
  onOpenAuthModal: () => void
  onOpenReminderModal: () => void
}

export function Header({
  activeTab,
  onSelectTab,
  accent,
  speed,
  soundEnabled,
  onChangeAccent,
  onChangeSpeed,
  onToggleSound,
  onResetProgress,
  xp,
  dailyStreak,
  user,
  syncState,
  pushEnabled,
  onOpenAuthModal,
  onOpenReminderModal,
}: HeaderProps) {
  const [showSettings, setShowSettings] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const navItems: { id: ActiveTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'learn', label: '闖關地圖', icon: BookOpen },
    { id: 'quiz', label: '自由練習', icon: BrainCircuit },
    { id: 'affixes', label: '50積木表', icon: Layers },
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
          className="flex items-center gap-2 text-left transition-opacity hover:opacity-85 cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1C1917] text-[#FAF8F4] shadow-sm">
            <span className="font-display text-lg font-bold tracking-tight">R</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-base font-bold tracking-tight text-[#1C1917] sm:text-lg">
                RootCraft
              </span>
              <span className="hidden text-xs font-semibold text-[#C2410C] sm:inline">
                字根學堂
              </span>
            </div>
          </div>
        </button>

        {/* Desktop Primary Nav */}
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

        {/* Right Gamification Pills + Settings */}
        <div className="relative flex items-center gap-1.5 sm:gap-2">
          {/* Streak Flame */}
          <div
            title="連續學習天數"
            className="flex items-center gap-1 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-2.5 py-1 text-xs font-extrabold text-[#EA580C]"
          >
            <Flame className="h-3.5 w-3.5 fill-[#EA580C]" />
            <span>{dailyStreak}</span>
          </div>

          {/* XP Pill */}
          <div
            title="累積經驗值"
            className="flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-extrabold text-[#B45309]"
          >
            <Zap className="h-3.5 w-3.5 fill-[#F59E0B] text-[#D97706]" />
            <span>{xp}</span>
          </div>

          {/* Share / Cloud button (desktop/tablet) */}
          <button
            onClick={onOpenAuthModal}
            className={`hidden items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer sm:inline-flex ${
              user
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5]'
                : 'border-[#E7E2D8] bg-white text-[#44403C] hover:bg-[#F5F2EB]'
            }`}
          >
            {user ? (
              <>
                <Cloud
                  className={`h-4 w-4 ${syncState === 'syncing' ? 'animate-pulse' : ''}`}
                />
                <span className="max-w-[84px] truncate">{userName}</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>分享／備份</span>
              </>
            )}
          </button>

          {/* Daily Push Reminder Bell */}
          <button
            onClick={onOpenReminderModal}
            aria-label="設定每日推播提醒"
            title="每日連勝推播提醒"
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              pushEnabled
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669] hover:bg-[#D1FAE5]'
                : 'border-[#E7E2D8] bg-white text-[#44403C] hover:bg-[#F5F2EB]'
            }`}
          >
            {pushEnabled ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            {pushEnabled && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#059669] ring-2 ring-white" />
            )}
          </button>

          {/* Voice & Sound Settings */}
          <button
            onClick={() => {
              setShowSettings((v) => !v)
              setConfirmReset(false)
            }}
            aria-label="語音與音效設定"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-semibold transition-colors cursor-pointer sm:w-auto sm:px-2.5 ${
              showSettings
                ? 'border-[#1C1917] bg-[#1C1917] text-white'
                : 'border-[#E7E2D8] bg-white text-[#44403C] hover:bg-[#F5F2EB]'
            }`}
          >
            <Settings2 className="h-4 w-4" />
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
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                    <Volume2 className="h-4 w-4 text-[#C2410C]" />
                    語音與音效設定
                  </div>
                </div>

                {/* Game Sound FX toggle */}
                <div className="mb-3 flex items-center justify-between rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] px-3 py-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                    {soundEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#059669]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-[#A8A29E]" />
                    )}
                    互動答題音效
                  </div>
                  <button
                    onClick={onToggleSound}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      soundEnabled
                        ? 'bg-[#059669] text-white'
                        : 'bg-[#E7E2D8] text-[#57534E]'
                    }`}
                  >
                    {soundEnabled ? '已開啟' : '已靜音'}
                  </button>
                </div>

                {/* Accent */}
                <div className="mb-3">
                  <div className="mb-1.5 text-xs font-medium text-[#78716C]">朗讀口音</div>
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
                        className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
                        { val: 0.75, label: '慢速' },
                        { val: 0.95, label: '標準' },
                        { val: 1.1, label: '流利' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        onClick={() => onChangeSpeed(opt.val)}
                        className={`min-h-[36px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
