import { BookOpen, BrainCircuit, Cloud, Layers } from 'lucide-react'
import { SyncState } from '../hooks/useProgress'
import { ActiveTab } from '../types'

interface MobileBottomNavProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  onOpenAuthModal: () => void
  isSignedIn: boolean
  syncState: SyncState
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenAuthModal,
  isSignedIn,
  syncState,
}: MobileBottomNavProps) {
  const tabs: { id: ActiveTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'learn', label: '闖關地圖', icon: BookOpen },
    { id: 'quiz', label: '自由練習', icon: BrainCircuit },
    { id: 'affixes', label: '50積木表', icon: Layers },
  ]

  return (
    <nav
      aria-label="行動版主導覽列"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E7E2D8] bg-[#FAF8F4]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1C1917] text-[#FAF8F4]'
                  : 'text-[#57534E] active:bg-[#F5F2EB]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-semibold leading-none">{tab.label}</span>
            </button>
          )
        })}

        <button
          onClick={onOpenAuthModal}
          className="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[#57534E] transition-colors active:bg-[#F5F2EB] cursor-pointer"
        >
          <span className="relative">
            <Cloud
              className={`h-5 w-5 ${isSignedIn ? 'text-[#059669]' : 'text-[#C2410C]'}`}
            />
            {isSignedIn && (
              <span
                className={`absolute -right-1 -top-0.5 h-2 w-2 rounded-full ring-2 ring-[#FAF8F4] ${
                  syncState === 'syncing'
                    ? 'animate-pulse bg-[#F59E0B]'
                    : syncState === 'error'
                      ? 'bg-[#DC2626]'
                      : 'bg-[#059669]'
                }`}
              />
            )}
          </span>
          <span className="text-[11px] font-semibold leading-none">
            {isSignedIn ? '已同步' : '同步/分享'}
          </span>
        </button>
      </div>
    </nav>
  )
}
