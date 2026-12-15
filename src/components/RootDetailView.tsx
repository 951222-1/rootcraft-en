import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Circle,
  Lightbulb,
  Volume2,
} from 'lucide-react'
import { ROOTS, UNITS } from '../data/roots'
import { RootEntry } from '../types'
import { MorphemeAnatomy, MorphemeLegend } from './MorphemeBadge'

interface RootDetailViewProps {
  root: RootEntry
  masteredWordIds: string[]
  isRootMastered: boolean
  speakingId: string | null
  onBack: () => void
  onSelectRoot: (rootId: string) => void
  onToggleWord: (wordId: string, rootId: string) => void
  onToggleRoot: (rootId: string) => void
  onSpeak: (text: string, id: string) => void
  onQuizThisRoot: (rootId: string) => void
}

function highlightWordInSentence(sentence: string, target: string) {
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // Match target word and simple inflections (e.g. -s, -ed, -ing)
  const regex = new RegExp(`(\\b${escaped.slice(0, Math.max(3, escaped.length - 1))}[a-z]*\\b)`, 'gi')
  const parts = sentence.split(regex)
  return parts.map((part, i) =>
    regex.test(part) ? (
      <span
        key={i}
        className="rounded bg-[#FFF7ED] px-1 font-semibold text-[#9A3412] underline decoration-[#FDBA74] decoration-2 underline-offset-2"
      >
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

export function RootDetailView({
  root,
  masteredWordIds,
  isRootMastered,
  speakingId,
  onBack,
  onSelectRoot,
  onToggleWord,
  onToggleRoot,
  onSpeak,
  onQuizThisRoot,
}: RootDetailViewProps) {
  const currentIdx = ROOTS.findIndex((r) => r.id === root.id)
  const prevRoot = currentIdx > 0 ? ROOTS[currentIdx - 1] : null
  const nextRoot = currentIdx < ROOTS.length - 1 ? ROOTS[currentIdx + 1] : null
  const unit = UNITS.find((u) => u.id === root.unitId)
  const learnedCount = root.words.filter((w) => masteredWordIds.includes(w.id)).length

  return (
    <div className="animate-pop-in space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#44403C] transition-colors hover:bg-[#F5F2EB] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          返回所有字根
        </button>

        <div className="flex items-center gap-2">
          {prevRoot && (
            <button
              onClick={() => onSelectRoot(prevRoot.id)}
              className="rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs font-medium text-[#57534E] hover:bg-[#F5F2EB] cursor-pointer"
            >
              ← {prevRoot.root}
            </button>
          )}
          {nextRoot && (
            <button
              onClick={() => onSelectRoot(nextRoot.id)}
              className="rounded-xl border border-[#E7E2D8] bg-white px-3 py-2 text-xs font-medium text-[#57534E] hover:bg-[#F5F2EB] cursor-pointer"
            >
              {nextRoot.root} →
            </button>
          )}
        </div>
      </div>

      {/* Root Hero Lesson Card */}
      <section className="overflow-hidden rounded-3xl border border-[#E7E2D8] bg-white shadow-xs">
        <div className="paper-grid border-b border-[#E7E2D8] p-6 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {unit && (
                  <span
                    className="rounded-lg px-2.5 py-0.5 font-mono-code text-xs font-bold text-white"
                    style={{ backgroundColor: unit.accent }}
                  >
                    Lv.{unit.level} {unit.title}
                  </span>
                )}
                <span className="rounded-full border border-[#E7E2D8] bg-white px-3 py-0.5 text-xs font-medium text-[#57534E]">
                  詞源：{root.origin} <em className="font-serif">{root.originWord}</em>
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="font-mono-code text-4xl font-bold tracking-tight text-[#C2410C] sm:text-5xl">
                  {root.root}
                </h1>
                <span className="font-display text-2xl font-bold text-[#1C1917] sm:text-3xl">
                  {root.meaningZh}
                </span>
                <span className="text-base italic text-[#78716C]">({root.meaningEn})</span>
              </div>

              <p className="max-w-2xl text-sm leading-relaxed text-[#57534E] sm:text-base">
                {root.summary}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 lg:flex-col lg:items-end">
              <button
                onClick={() => onToggleRoot(root.id)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-all cursor-pointer sm:text-sm ${
                  isRootMastered
                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                    : 'border-[#E7E2D8] bg-white text-[#1C1917] hover:border-[#059669] hover:text-[#065F46]'
                }`}
              >
                {isRootMastered ? (
                  <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                ) : (
                  <Circle className="h-4 w-4 text-[#A8A29E]" />
                )}
                {isRootMastered
                  ? '已精熟本字根家族'
                  : `標記本字根已精熟 (${learnedCount}/${root.words.length})`}
              </button>

              <button
                onClick={() => onQuizThisRoot(root.id)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#1C1917] px-4 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-transform hover:-translate-y-0.5 hover:bg-[#292524] cursor-pointer sm:text-sm"
              >
                <BrainCircuit className="h-4 w-4" />
                立刻測驗這個字根
              </button>
            </div>
          </div>
        </div>

        {/* Beginner Memory Hook Box */}
        <div className="flex items-start gap-3 bg-[#FFFBEB] px-6 py-4 sm:px-8">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-[#92400E]">
              秒記聯想口訣
            </div>
            <p className="mt-0.5 text-sm font-medium leading-relaxed text-[#78350F]">
              {root.memoryHook}
            </p>
          </div>
        </div>
      </section>

      {/* Word Family Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1C1917]">
            字根家族拆解（共 {root.words.length} 個必學單字）
          </h2>
          <p className="text-xs text-[#78716C]">
            點擊喇叭聽發音與例句，觀察「字首＋字根＋字尾」如何拼出字義
          </p>
        </div>
        <MorphemeLegend />
      </div>

      {/* Derived Word Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {root.words.map((item) => {
          const mastered = masteredWordIds.includes(item.id)
          const isSpeakingWord = speakingId === `word-${item.id}`
          const isSpeakingExample = speakingId === `ex-${item.id}`

          return (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-3xl border bg-white p-5 transition-all sm:p-6 ${
                mastered ? 'border-[#A7F3D0] ring-1 ring-[#D1FAE5]' : 'border-[#E7E2D8]'
              }`}
            >
              <div>
                {/* Word Header + TTS + Mastered toggle */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-2xl font-bold tracking-tight text-[#1C1917]">
                        {item.word}
                      </h3>
                      <button
                        onClick={() => onSpeak(item.word, `word-${item.id}`)}
                        title="朗讀單字發音"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all cursor-pointer ${
                          isSpeakingWord
                            ? 'border-[#C2410C] bg-[#C2410C] text-white scale-105'
                            : 'border-[#E7E2D8] bg-[#FAF8F4] text-[#44403C] hover:border-[#FDBA74] hover:bg-[#FFF7ED] hover:text-[#C2410C]'
                        }`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <span className="font-mono-code text-xs text-[#78716C]">{item.ipa}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#F5F2EB] px-2 py-0.5 font-mono-code text-[11px] font-semibold text-[#78716C]">
                        {item.pos}
                      </span>
                      <span className="text-base font-bold text-[#1C1917]">{item.meaningZh}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleWord(item.id, root.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      mastered
                        ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                        : 'border-[#E7E2D8] bg-[#FAF8F4] text-[#78716C] hover:border-[#059669] hover:text-[#065F46]'
                    }`}
                  >
                    {mastered ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                        已記住
                      </>
                    ) : (
                      <>
                        <Circle className="h-3.5 w-3.5" />
                        標記學會
                      </>
                    )}
                  </button>
                </div>

                {/* Visual Morpheme Anatomy Blocks */}
                <div className="mt-4 rounded-2xl border border-[#F0ECE4] bg-[#FAF8F4]/70 p-3.5">
                  <MorphemeAnatomy morphemes={item.morphemes} />
                  <p className="mt-3 text-xs leading-relaxed font-medium text-[#57534E]">
                    <span className="mr-1.5 inline-block rounded bg-[#E7E2D8] px-1.5 py-0.5 text-[10px] font-bold text-[#44403C]">
                      語意邏輯
                    </span>
                    {item.logic}
                  </p>
                </div>
              </div>

              {/* Example Sentence + Audio */}
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-3.5">
                <button
                  onClick={() => onSpeak(item.exampleEn, `ex-${item.id}`)}
                  title="朗讀完整例句"
                  className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                    isSpeakingExample
                      ? 'border-[#4338CA] bg-[#4338CA] text-white'
                      : 'border-[#E7E2D8] bg-[#FAF8F4] text-[#57534E] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3]'
                  }`}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <div className="space-y-1">
                  <p className="text-sm leading-relaxed text-[#1C1917]">
                    {highlightWordInSentence(item.exampleEn, item.word)}
                  </p>
                  <p className="text-xs text-[#78716C]">{item.exampleZh}</p>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {/* Bottom Next Lesson CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4">
        <span className="text-xs text-[#57534E] sm:text-sm">
          看懂 <strong className="font-mono-code text-[#C2410C]">{root.root}</strong> 了嗎？趁熱打鐵測驗一下記憶更深！
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onQuizThisRoot(root.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
          >
            <BrainCircuit className="h-3.5 w-3.5" />
            測驗本字根
          </button>
          {nextRoot && (
            <button
              onClick={() => onSelectRoot(nextRoot.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white hover:bg-[#292524] cursor-pointer"
            >
              下一個字根：{nextRoot.root}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
