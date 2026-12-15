import {
  BellRing,
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  Gamepad2,
  LayoutGrid,
  Map as MapIcon,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Volume2,
  X,
  Zap,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { ALL_WORDS, ROOTS, UNITS } from '../data/roots'
import { getLearnerLevel } from '../hooks/useProgress'
import { RootEntry, UnitId, UserProgress } from '../types'
import { soundFX } from '../utils/sound'
import { MorphemeLegend } from './MorphemeBadge'

interface LearningPathViewProps {
  progress: UserProgress
  pushEnabled: boolean
  onStartRootLesson: (rootId: string) => void
  onStartDailyReview: () => void
  onOpenRootDetail: (rootId: string) => void
  onOpenReminderModal: () => void
  onSpeak: (text: string, id?: string) => void
}

// Gentle S-curve horizontal offsets (in px) for Duolingo-style winding path
const PATH_OFFSETS = [0, 44, 62, 16, -46]

export function LearningPathView({
  progress,
  pushEnabled,
  onStartRootLesson,
  onStartDailyReview,
  onOpenRootDetail,
  onOpenReminderModal,
  onSpeak,
}: LearningPathViewProps) {
  const [viewMode, setViewMode] = useState<'path' | 'grid'>('path')
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState<UnitId | 'all'>('all')

  const { gamification } = progress
  const levelInfo = getLearnerLevel(gamification.xp)
  const dailyPct = Math.min(
    100,
    Math.round((gamification.todayXp / Math.max(1, gamification.dailyGoalXp)) * 100)
  )

  // Next recommended root = first root with < 1 star, else first with < 3 stars
  const recommendedRoot: RootEntry = useMemo(() => {
    const unstarted = ROOTS.find((r) => (gamification.rootStars[r.id] ?? 0) === 0)
    if (unstarted) return unstarted
    const notMaxed = ROOTS.find((r) => (gamification.rootStars[r.id] ?? 0) < 3)
    return notMaxed || ROOTS[0]
  }, [gamification.rootStars])

  const filteredRoots = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ROOTS.filter((r) => {
      if (unitFilter !== 'all' && r.unitId !== unitFilter) return false
      if (!q) return true
      const inRoot =
        r.root.toLowerCase().includes(q) ||
        r.meaningZh.toLowerCase().includes(q) ||
        r.meaningEn.toLowerCase().includes(q) ||
        r.memoryHook.toLowerCase().includes(q)
      const inWords = r.words.some(
        (w) => w.word.toLowerCase().includes(q) || w.meaningZh.toLowerCase().includes(q)
      )
      return inRoot || inWords
    })
  }, [search, unitFilter])

  const visibleUnits = UNITS.filter((u) => filteredRoots.some((r) => r.unitId === u.id))

  return (
    <div className="space-y-6">
      {/* Gamified Daily Goal & Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E7E2D8] bg-white p-5 shadow-xs sm:p-7">
        <div className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="relative grid gap-5 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          {/* Left: Welcome + CTA */}
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#9A3412]">
                <Crown className="h-3.5 w-3.5 text-[#EA580C]" />
                Lv.{levelInfo.level} {levelInfo.title}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F2EB] px-2.5 py-1 text-xs font-semibold text-[#57534E]">
                40 大核心字根 · {ALL_WORDS.length} 單字 · 50 字首字尾
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold leading-snug text-[#1C1917] sm:text-3xl">
              每天 5 分鐘闖一關，
              <span className="text-[#C2410C]">把英文單字變成直覺。</span>
            </h1>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => {
                  soundFX.tap(progress.settings.soundEnabled)
                  onStartRootLesson(recommendedRoot.id)
                }}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-[#047857] bg-[#059669] px-5 py-3 text-sm font-extrabold text-white shadow-xs transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>
                  繼續闖關：{recommendedRoot.root}（{recommendedRoot.meaningZh}）
                </span>
              </button>

              <button
                onClick={() => {
                  soundFX.tap(progress.settings.soundEnabled)
                  onStartDailyReview()
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-b-4 border-[#E7E2D8] bg-[#FAF8F4] px-4 py-3 text-sm font-bold text-[#1C1917] transition-all hover:bg-[#F5F2EB] active:translate-y-0.5 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4 text-[#C2410C]" />
                每日綜合複習
                {progress.quizStats.weakWordIds.length > 0 && (
                  <span className="rounded-full bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                    {progress.quizStats.weakWordIds.length} 錯題
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Right: Daily XP Goal + Streak Card */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4]/95 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#EA580C]">
                  <Zap className="h-4 w-4 fill-[#EA580C]" />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#1C1917]">今日學習目標</div>
                  <div className="text-[11px] text-[#78716C]">
                    {dailyPct >= 100 ? '今日目標已達成！超棒！' : '完成 1 個關卡即可達標'}
                  </div>
                </div>
              </div>
              <span className="font-mono-code text-sm font-extrabold text-[#EA580C]">
                {gamification.todayXp} / {gamification.dailyGoalXp} XP
              </span>
            </div>

            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#E7E2D8]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EA580C] transition-all duration-500"
                style={{ width: `${Math.max(4, dailyPct)}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#78716C]">
                  <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
                  連續天數
                </div>
                <div className="mt-0.5 font-display text-lg font-bold text-[#EA580C]">
                  {gamification.dailyStreak} 天
                </div>
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-2.5 text-center">
                <div className="text-[11px] font-semibold text-[#78716C]">累積經驗</div>
                <div className="mt-0.5 font-display text-lg font-bold text-[#1C1917]">
                  {gamification.xp} XP
                </div>
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-2.5 text-center">
                <div className="text-[11px] font-semibold text-[#78716C]">已掌握單字</div>
                <div className="mt-0.5 font-display text-lg font-bold text-[#059669]">
                  {progress.masteredWordIds.length}
                  <span className="text-[11px] font-normal text-[#A8A29E]">
                    /{ALL_WORDS.length}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onOpenReminderModal}
              className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                pushEnabled
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5]'
                  : 'border-[#FED7AA] bg-white text-[#9A3412] hover:bg-[#FFF7ED]'
              }`}
            >
              <BellRing className="h-3.5 w-3.5" />
              {pushEnabled ? '已開啟每日手機背景推播提醒（點擊修改）' : '開啟每日手機推播提醒，不怕連勝中斷！'}
            </button>
          </div>
        </div>
      </section>

      {/* View Mode Switcher: Winding Path vs Full Searchable Grid */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-[#E7E2D8] bg-white p-1 shadow-2xs">
          <button
            onClick={() => {
              soundFX.tap(progress.settings.soundEnabled)
              setViewMode('path')
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'path'
                ? 'bg-[#1C1917] text-white'
                : 'text-[#57534E] hover:bg-[#FAF8F4]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            闖關地圖
          </button>
          <button
            onClick={() => {
              soundFX.tap(progress.settings.soundEnabled)
              setViewMode('grid')
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#1C1917] text-white'
                : 'text-[#57534E] hover:bg-[#FAF8F4]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            全部圖鑑與搜尋 ({ROOTS.length})
          </button>
        </div>

        <MorphemeLegend />
      </div>

      {/* ===================== MODE A: DUOLINGO WINDING PATH ===================== */}
      {viewMode === 'path' ? (
        <div className="mx-auto max-w-xl space-y-8 pb-6">
          {UNITS.map((unit) => {
            const unitRoots = ROOTS.filter((r) => r.unitId === unit.id)
            const unitStarsEarned = unitRoots.reduce(
              (acc, r) => acc + (gamification.rootStars[r.id] ?? 0),
              0
            )
            const unitStarsMax = unitRoots.length * 3

            return (
              <section key={unit.id} className="space-y-6">
                {/* Vibrant Unit Banner */}
                <div
                  className="rounded-3xl border border-b-4 px-5 py-4 text-white shadow-xs"
                  style={{
                    backgroundColor: unit.accent,
                    borderColor: 'rgba(0,0,0,0.18)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-white/20 px-2.5 py-0.5 font-mono-code text-xs font-bold">
                      單元 {unit.level} / {UNITS.length}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/15 px-2.5 py-0.5 text-xs font-bold">
                      <Star className="h-3.5 w-3.5 fill-[#FDE047] text-[#FDE047]" />
                      {unitStarsEarned} / {unitStarsMax}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold">
                    {unit.title} · {unit.subtitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-white/90">{unit.description}</p>
                </div>

                {/* S-Curve Stepping Nodes */}
                <div className="relative flex flex-col items-center gap-7 py-2">
                  {unitRoots.map((root, idx) => {
                    const stars = gamification.rootStars[root.id] ?? 0
                    const isRecommended = recommendedRoot.id === root.id
                    const isSelected = activeNodeId === root.id
                    const offset = PATH_OFFSETS[idx % PATH_OFFSETS.length]
                    const learnedWords = root.words.filter((w) =>
                      progress.masteredWordIds.includes(w.id)
                    ).length

                    return (
                      <div key={root.id} className="flex w-full flex-col items-center">
                        <div
                          className="relative flex flex-col items-center"
                          style={{ transform: `translateX(${offset}px)` }}
                        >
                          {/* Bouncing "開始!" bubble on current recommended node */}
                          {isRecommended && !isSelected && (
                            <div className="animate-gentle-bounce mb-2 rounded-xl border border-[#E7E2D8] bg-white px-3 py-1 text-xs font-extrabold text-[#059669] shadow-sm">
                              開始挑戰！
                            </div>
                          )}

                          {/* 3D Tactile Round Node */}
                          <button
                            onClick={() => {
                              soundFX.tap(progress.settings.soundEnabled)
                              setActiveNodeId(isSelected ? null : root.id)
                            }}
                            style={{
                              backgroundColor:
                                stars >= 3
                                  ? '#F59E0B'
                                  : stars > 0 || isRecommended
                                    ? unit.accent
                                    : '#FFFFFF',
                              borderColor:
                                stars >= 3
                                  ? '#B45309'
                                  : stars > 0 || isRecommended
                                    ? 'rgba(0,0,0,0.22)'
                                    : '#D6D3D1',
                            }}
                            className={`relative flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full border-2 border-b-[6px] shadow-sm transition-transform active:translate-y-1 active:border-b-2 cursor-pointer ${
                              isRecommended ? 'ring-4 ring-[#FDE68A]/70' : ''
                            }`}
                          >
                            {stars >= 3 && (
                              <Crown className="mb-0.5 h-4 w-4 fill-white text-white" />
                            )}
                            <span
                              className={`font-mono-code text-sm font-extrabold leading-tight ${
                                stars > 0 || isRecommended ? 'text-white' : 'text-[#1C1917]'
                              }`}
                            >
                              {root.variants[0]}
                            </span>
                            <span
                              className={`text-[10px] font-bold ${
                                stars > 0 || isRecommended
                                  ? 'text-white/90'
                                  : 'text-[#78716C]'
                              }`}
                            >
                              {root.meaningZh.split('、')[0]}
                            </span>
                          </button>

                          {/* 3 Stars Row beneath node */}
                          <div className="mt-1.5 flex items-center gap-0.5">
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                className={`h-3.5 w-3.5 ${
                                  n <= stars
                                    ? 'fill-[#F59E0B] text-[#D97706]'
                                    : 'fill-[#E7E2D8] text-[#D6D3D1]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Expandable Duolingo Popover Action Card */}
                        {isSelected && (
                          <div className="animate-pop-in mt-3 w-full max-w-sm rounded-3xl border-2 border-[#E7E2D8] bg-white p-4 shadow-lg">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-baseline gap-2">
                                  <span
                                    className="font-mono-code text-xl font-extrabold"
                                    style={{ color: unit.accent }}
                                  >
                                    {root.root}
                                  </span>
                                  <span className="font-display text-base font-bold text-[#1C1917]">
                                    {root.meaningZh}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                                  {root.memoryHook}
                                </p>
                              </div>
                              <button
                                onClick={() => setActiveNodeId(null)}
                                className="rounded-lg p-1 text-[#A8A29E] hover:bg-[#F5F2EB] cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {root.words.map((w) => (
                                <span
                                  key={w.id}
                                  className="rounded-lg bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-semibold text-[#44403C]"
                                >
                                  {w.word}
                                </span>
                              ))}
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <button
                                onClick={() => {
                                  soundFX.tap(progress.settings.soundEnabled)
                                  onStartRootLesson(root.id)
                                }}
                                className="flex items-center justify-center gap-1.5 rounded-2xl border-b-4 border-[#047857] bg-[#059669] px-4 py-2.5 text-xs font-extrabold text-white active:translate-y-0.5 cursor-pointer"
                              >
                                <Gamepad2 className="h-4 w-4" />
                                {stars > 0 ? `再玩升星 (${stars}/3)` : '開始互動闖關'}
                              </button>
                              <button
                                onClick={() => {
                                  soundFX.tap(progress.settings.soundEnabled)
                                  onOpenRootDetail(root.id)
                                }}
                                className="flex items-center justify-center gap-1.5 rounded-2xl border border-b-4 border-[#E7E2D8] bg-[#FAF8F4] px-4 py-2.5 text-xs font-bold text-[#1C1917] active:translate-y-0.5 cursor-pointer"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                拆解筆記 ({learnedWords}/{root.words.length})
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        /* ===================== MODE B: FULL SEARCHABLE GRID ===================== */
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setUnitFilter('all')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  unitFilter === 'all'
                    ? 'bg-[#1C1917] text-white'
                    : 'border border-[#E7E2D8] bg-white text-[#57534E]'
                }`}
              >
                全部 ({ROOTS.length})
              </button>
              {UNITS.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setUnitFilter(u.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    unitFilter === u.id
                      ? 'bg-[#1C1917] text-white'
                      : 'border border-[#E7E2D8] bg-white text-[#57534E]'
                  }`}
                >
                  Lv.{u.level} {u.title}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜尋 40 字根或 183 單字..."
                className="w-full rounded-2xl border border-[#E7E2D8] bg-white py-2 pl-10 pr-9 text-sm focus:border-[#C2410C] focus:outline-none"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {visibleUnits.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D6D3D1] bg-white p-10 text-center">
              <p className="text-sm text-[#57534E]">找不到符合「{search}」的字根或單字。</p>
            </div>
          ) : (
            <div className="space-y-8">
              {visibleUnits.map((unit) => {
                const unitRoots = filteredRoots.filter((r) => r.unitId === unit.id)
                return (
                  <section key={unit.id} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-lg px-2 py-0.5 font-mono-code text-xs font-bold text-white"
                        style={{ backgroundColor: unit.accent }}
                      >
                        Lv.{unit.level}
                      </span>
                      <h2 className="font-display text-lg font-bold text-[#1C1917]">
                        {unit.title}
                      </h2>
                      <span className="text-xs text-[#78716C]">· {unit.subtitle}</span>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {unitRoots.map((root) => {
                        const stars = gamification.rootStars[root.id] ?? 0
                        const learned = root.words.filter((w) =>
                          progress.masteredWordIds.includes(w.id)
                        ).length
                        return (
                          <div
                            key={root.id}
                            className="flex flex-col justify-between rounded-2xl border border-[#E7E2D8] bg-white p-4 transition-shadow hover:shadow-sm"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-[#F5F2EB] px-2 py-0.5 text-[10px] font-semibold text-[#78716C]">
                                  {root.origin}
                                </span>
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3].map((n) => (
                                    <Star
                                      key={n}
                                      className={`h-3.5 w-3.5 ${
                                        n <= stars
                                          ? 'fill-[#F59E0B] text-[#D97706]'
                                          : 'fill-[#F5F2EB] text-[#E7E2D8]'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>

                              <div
                                onClick={() => onOpenRootDetail(root.id)}
                                className="mt-2 cursor-pointer"
                              >
                                <div className="font-mono-code text-xl font-bold text-[#C2410C]">
                                  {root.root}
                                </div>
                                <div className="mt-0.5 text-sm font-bold text-[#1C1917]">
                                  {root.meaningZh}{' '}
                                  <span className="text-xs font-normal italic text-[#78716C]">
                                    ({root.meaningEn})
                                  </span>
                                </div>
                              </div>

                              <div className="mt-2.5 flex flex-wrap gap-1">
                                {root.words.slice(0, 4).map((w) => (
                                  <button
                                    key={w.id}
                                    onClick={() => onSpeak(w.word, `g-${w.id}`)}
                                    className="inline-flex items-center gap-1 rounded-md border border-[#E7E2D8] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#44403C] hover:border-[#FDBA74] cursor-pointer"
                                  >
                                    {w.word}
                                    <Volume2 className="h-2.5 w-2.5 opacity-60" />
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="mt-4 flex items-center gap-2 border-t border-[#F0ECE4] pt-3">
                              <button
                                onClick={() => onStartRootLesson(root.id)}
                                className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#059669] py-2 text-xs font-bold text-white hover:bg-[#047857] cursor-pointer"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                互動闖關
                              </button>
                              <button
                                onClick={() => onOpenRootDetail(root.id)}
                                className="flex items-center justify-center gap-1 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#F5F2EB] cursor-pointer"
                              >
                                {learned === root.words.length ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                                ) : (
                                  <BookOpen className="h-3.5 w-3.5" />
                                )}
                                {learned}/{root.words.length}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </section>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
