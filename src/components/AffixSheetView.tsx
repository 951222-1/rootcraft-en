import { Gamepad2, Search, Volume2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AFFIXES } from '../data/affixes'
import { AffixCategory } from '../types'
import { MORPHEME_STYLES } from './MorphemeBadge'

interface AffixSheetViewProps {
  onSpeak: (text: string, id?: string) => void
  speakingId: string | null
  onStartAffixDrill: () => void
}

const CATEGORIES: AffixCategory[] = [
  '方向與位置',
  '否定與反轉',
  '程度、時間與數量',
  '名詞字尾',
  '形容詞字尾',
  '動詞與副詞字尾',
]

export function AffixSheetView({
  onSpeak,
  speakingId,
  onStartAffixDrill,
}: AffixSheetViewProps) {
  const [filter, setFilter] = useState<'all' | 'prefix' | 'suffix'>('all')
  const [category, setCategory] = useState<AffixCategory | 'all'>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return AFFIXES.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.affix.toLowerCase().includes(q) ||
        item.meaningZh.toLowerCase().includes(q) ||
        item.nuance.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.examples.some(
          (ex) => ex.word.toLowerCase().includes(q) || ex.meaningZh.toLowerCase().includes(q)
        )
      )
    })
  }, [filter, category, query])

  const prefixesCount = AFFIXES.filter((a) => a.type === 'prefix').length
  const suffixesCount = AFFIXES.filter((a) => a.type === 'suffix').length

  return (
    <div className="animate-pop-in space-y-6">
      {/* Intro Banner with Interactive Drill CTA */}
      <section className="rounded-3xl border border-[#E7E2D8] bg-white p-5 sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1C1917] sm:text-3xl">
              50 個完整字首＆字尾積木圖鑑
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E]">
              <strong className="text-[#3730A3]">字首（{prefixesCount} 個）管方向與正反</strong>，
              <strong className="text-[#9A3412]">字根（40 個）管核心語意</strong>，
              <strong className="text-[#065F46]">字尾（{suffixesCount} 個）管詞性變化</strong>
              。不只可以隨時查詢，還可以直接開啟互動配對特訓！
            </p>
          </div>

          <button
            onClick={onStartAffixDrill}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-[#3730A3] bg-[#4F46E5] px-5 py-3 text-sm font-extrabold text-white shadow-xs transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer"
          >
            <Gamepad2 className="h-4 w-4" />
            字首字尾互動特訓（+35 XP）
          </button>
        </div>

        {/* Filters */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: `全部 (${AFFIXES.length})` },
                { id: 'prefix', label: `字首 Prefix (${prefixesCount})` },
                { id: 'suffix', label: `字尾 Suffix (${suffixesCount})` },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                onClick={() => {
                  setFilter(btn.id)
                  setCategory('all')
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === btn.id
                    ? 'bg-[#1C1917] text-white'
                    : 'border border-[#E7E2D8] bg-[#FAF8F4] text-[#57534E] hover:bg-[#F5F2EB]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋 re-, -able, 否定..."
              className="w-full rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] py-2 pl-10 pr-8 text-sm focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategory('all')}
            className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
              category === 'all'
                ? 'bg-[#FFF7ED] text-[#9A3412] ring-1 ring-[#FDBA74]'
                : 'bg-[#FAF8F4] text-[#78716C] hover:text-[#1C1917]'
            }`}
          >
            全部分類
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                category === cat
                  ? 'bg-[#FFF7ED] text-[#9A3412] ring-1 ring-[#FDBA74]'
                  : 'bg-[#FAF8F4] text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const style = MORPHEME_STYLES[item.type]
          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E7E2D8] bg-white p-5 transition-shadow hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-xl border px-3 py-1 font-mono-code text-base font-bold ${style.pill}`}
                  >
                    {item.affix}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="rounded-full bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium text-[#78716C]">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                    >
                      {style.label}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-bold text-[#1C1917]">{item.meaningZh}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">{item.nuance}</p>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-[#F0ECE4] pt-3">
                {item.examples.map((ex) => {
                  const spkId = `affix-${item.id}-${ex.word}`
                  const active = speakingId === spkId
                  return (
                    <div
                      key={ex.word}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          onClick={() => onSpeak(ex.word, spkId)}
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#C2410C] text-white'
                              : 'bg-white text-[#57534E] hover:bg-[#FFF7ED] hover:text-[#C2410C]'
                          }`}
                          title={`朗讀 ${ex.word}`}
                        >
                          <Volume2 className="h-3 w-3" />
                        </button>
                        <span className="font-semibold text-[#1C1917]">{ex.word}</span>
                        <span className="hidden truncate font-mono-code text-[11px] text-[#78716C] sm:inline">
                          ({ex.breakdown})
                        </span>
                      </div>
                      <span className="shrink-0 text-[#57534E]">{ex.meaningZh}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
