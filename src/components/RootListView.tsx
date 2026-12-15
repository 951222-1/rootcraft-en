import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { ALL_WORDS, ROOTS, UNITS } from '../data/roots'
import { RootEntry, UnitId, UserProgress } from '../types'
import { MorphemeLegend } from './MorphemeBadge'

interface RootListViewProps {
  progress: UserProgress
  onSelectRoot: (rootId: string) => void
  onStartQuickQuiz: () => void
  onSpeak: (text: string, id?: string) => void
}

export function RootListView({
  progress,
  onSelectRoot,
  onStartQuickQuiz,
  onSpeak,
}: RootListViewProps) {
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState<UnitId | 'all'>('all')

  const masteredRootsCount = progress.masteredRootIds.length
  const masteredWordsCount = progress.masteredWordIds.length
  const accuracy =
    progress.quizStats.totalAnswered > 0
      ? Math.round((progress.quizStats.totalCorrect / progress.quizStats.totalAnswered) * 100)
      : null

  const resumeRoot: RootEntry = useMemo(() => {
    if (progress.lastVisitedRootId) {
      const found = ROOTS.find((r) => r.id === progress.lastVisitedRootId)
      if (found) return found
    }
    return ROOTS.find((r) => !progress.masteredRootIds.includes(r.id)) || ROOTS[0]
  }, [progress.lastVisitedRootId, progress.masteredRootIds])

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

  const visibleUnits = UNITS.filter((u) =>
    filteredRoots.some((r) => r.unitId === u.id)
  )

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E7E2D8] bg-white p-6 shadow-xs sm:p-8">
        <div className="paper-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#9A3412]">
              <Sparkles className="h-3.5 w-3.5" />
              初學打底路徑 · 16 個核心字根解鎖 {ALL_WORDS.length} 個高頻單字
            </div>
            <h1 className="font-display text-2xl font-bold leading-snug tracking-tight text-[#1C1917] sm:text-4xl">
              看懂一個字根，
              <span className="text-[#C2410C]">一次記住一整個單字家族。</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#57534E] sm:text-base">
              英文單字不是一串死背的字母，而是由「字首＋字根＋字尾」組成的積木。從生活最常見的字根開始，搭配發音朗讀與拆解測驗，建立你的英文語感！
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onSelectRoot(resumeRoot.id)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#1C1917] px-5 py-3 text-sm font-semibold text-[#FAF8F4] shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#292524] cursor-pointer"
              >
                <span>
                  {progress.lastVisitedRootId ? '繼續學習' : '開始第一課'}：{resumeRoot.root}（
                  {resumeRoot.meaningZh}）
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={onStartQuickQuiz}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] px-5 py-3 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#D6D3D1] hover:bg-[#F5F2EB] cursor-pointer"
              >
                來一輪互動測驗
              </button>
            </div>
          </div>

          {/* Progress Summary Card */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4]/90 p-5 backdrop-blur-xs">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                你的打底進度
              </span>
              <span className="font-mono-code text-xs font-semibold text-[#C2410C]">
                {Math.round((masteredWordsCount / ALL_WORDS.length) * 100)}%
              </span>
            </div>
            <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-[#E7E2D8]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#F59E0B] transition-all duration-500"
                style={{
                  width: `${Math.max(4, Math.round((masteredWordsCount / ALL_WORDS.length) * 100))}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-3 text-center">
                <div className="text-[11px] font-medium text-[#78716C]">已精熟字根</div>
                <div className="mt-1 font-display text-xl font-bold text-[#1C1917]">
                  {masteredRootsCount}
                  <span className="text-xs font-normal text-[#A8A29E]">/{ROOTS.length}</span>
                </div>
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-3 text-center">
                <div className="text-[11px] font-medium text-[#78716C]">已學會單字</div>
                <div className="mt-1 font-display text-xl font-bold text-[#047857]">
                  {masteredWordsCount}
                  <span className="text-xs font-normal text-[#A8A29E]">/{ALL_WORDS.length}</span>
                </div>
              </div>
              <div className="rounded-xl border border-[#E7E2D8] bg-white p-3 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-[#78716C]">
                  {accuracy !== null ? (
                    <>
                      <Award className="h-3 w-3 text-[#C2410C]" />
                      正確率
                    </>
                  ) : (
                    <>
                      <Flame className="h-3 w-3 text-[#C2410C]" />
                      最佳連勝
                    </>
                  )}
                </div>
                <div className="mt-1 font-display text-xl font-bold text-[#C2410C]">
                  {accuracy !== null ? `${accuracy}%` : progress.quizStats.bestStreak}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setUnitFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              unitFilter === 'all'
                ? 'bg-[#1C1917] text-white'
                : 'border border-[#E7E2D8] bg-white text-[#57534E] hover:bg-[#F5F2EB]'
            }`}
          >
            全部單元 ({ROOTS.length})
          </button>
          {UNITS.map((unit) => (
            <button
              key={unit.id}
              onClick={() => setUnitFilter(unit.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                unitFilter === unit.id
                  ? 'bg-[#1C1917] text-white'
                  : 'border border-[#E7E2D8] bg-white text-[#57534E] hover:bg-[#F5F2EB]'
              }`}
            >
              Lv.{unit.level} {unit.title}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋字根、單字或中文意思..."
            className="w-full rounded-2xl border border-[#E7E2D8] bg-white py-2 pl-10 pr-9 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#C2410C] focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] hover:text-[#1C1917] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <MorphemeLegend />
        {progress.quizStats.weakWordIds.length > 0 && (
          <button
            onClick={onStartQuickQuiz}
            className="text-xs font-semibold text-[#C2410C] underline-offset-4 hover:underline cursor-pointer"
          >
            有 {progress.quizStats.weakWordIds.length} 個易錯單字待加強 → 前往測驗
          </button>
        )}
      </div>

      {/* Units & Root Cards */}
      {visibleUnits.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D6D3D1] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#57534E]">
            找不到符合「{search}」的字根或單字，試試搜尋如 port、vis 或「搬運」吧！
          </p>
          <button
            onClick={() => {
              setSearch('')
              setUnitFilter('all')
            }}
            className="mt-3 rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            顯示全部字根
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {visibleUnits.map((unit) => {
            const unitRoots = filteredRoots.filter((r) => r.unitId === unit.id)
            return (
              <section key={unit.id} className="space-y-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-lg px-2 py-0.5 font-mono-code text-xs font-bold text-white"
                        style={{ backgroundColor: unit.accent }}
                      >
                        Lv.{unit.level}
                      </span>
                      <h2 className="font-display text-xl font-bold text-[#1C1917]">
                        {unit.title}
                      </h2>
                      <span className="text-sm text-[#78716C]">· {unit.subtitle}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#78716C] sm:text-sm">{unit.description}</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {unitRoots.map((root) => {
                    const learnedInRoot = root.words.filter((w) =>
                      progress.masteredWordIds.includes(w.id)
                    ).length
                    const isMastered = progress.masteredRootIds.includes(root.id)
                    const pct = Math.round((learnedInRoot / root.words.length) * 100)

                    return (
                      <div
                        key={root.id}
                        onClick={() => onSelectRoot(root.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onSelectRoot(root.id)
                          }
                        }}
                        className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-md cursor-pointer ${
                          isMastered
                            ? 'border-[#A7F3D0] bg-gradient-to-b from-white to-[#ECFDF5]/40'
                            : 'border-[#E7E2D8] hover:border-[#FDBA74]'
                        }`}
                      >
                        <div>
                          <div className="mb-3 flex items-start justify-between gap-2">
                            <span className="inline-flex rounded-full bg-[#F5F2EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#78716C]">
                              {root.origin}
                            </span>
                            {isMastered ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#D1FAE5] px-2 py-0.5 text-[11px] font-bold text-[#065F46]">
                                <CheckCircle2 className="h-3 w-3" />
                                已精熟
                              </span>
                            ) : (
                              <span className="font-mono-code text-[11px] font-medium text-[#A8A29E]">
                                {learnedInRoot}/{root.words.length} 字
                              </span>
                            )}
                          </div>

                          <div className="font-mono-code text-2xl font-bold tracking-tight text-[#C2410C] group-hover:text-[#9A3412]">
                            {root.root}
                          </div>
                          <div className="mt-1 flex items-baseline gap-2">
                            <span className="text-base font-bold text-[#1C1917]">
                              {root.meaningZh}
                            </span>
                            <span className="text-xs italic text-[#78716C]">{root.meaningEn}</span>
                          </div>

                          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                            {root.memoryHook}
                          </p>
                        </div>

                        <div className="mt-4 space-y-3">
                          {/* Preview words with quick speak */}
                          <div className="flex flex-wrap gap-1.5">
                            {root.words.slice(0, 3).map((w) => (
                              <button
                                key={w.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onSpeak(w.word, `preview-${w.id}`)
                                }}
                                title={`點擊朗讀 ${w.word}（${w.meaningZh}）`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2D8] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#44403C] transition-colors hover:border-[#FDBA74] hover:bg-[#FFF7ED] hover:text-[#9A3412]"
                              >
                                <span>{w.word}</span>
                                <Volume2 className="h-2.5 w-2.5 opacity-60" />
                              </button>
                            ))}
                            {root.words.length > 3 && (
                              <span className="px-1 py-0.5 text-[11px] text-[#A8A29E]">
                                +{root.words.length - 3}
                              </span>
                            )}
                          </div>

                          {/* Mini progress bar */}
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F5F2EB]">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isMastered ? 'bg-[#059669]' : 'bg-[#EA580C]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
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
  )
}
