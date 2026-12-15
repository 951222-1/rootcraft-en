import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  HelpCircle,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ALL_WORDS, ROOTS } from '../data/roots'
import { MorphemePart, UserProgress } from '../types'
import { MORPHEME_STYLES, MorphemeAnatomy } from './MorphemeBadge'

type QuizMode = 'root-meaning' | 'word-builder' | 'context-listen'
type WordItem = (typeof ALL_WORDS)[number]

interface QuizViewProps {
  progress: UserProgress
  initialRootFilter: string | null
  onClearRootFilter: () => void
  onRecordAnswer: (wordId: string, isCorrect: boolean) => void
  onSpeak: (text: string, id?: string) => void
  onOpenRoot: (rootId: string) => void
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function blankWordInSentence(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const stem = escaped.slice(0, Math.max(3, escaped.length - 1))
  const regex = new RegExp(`\\b${stem}[a-z]*\\b`, 'gi')
  return sentence.replace(regex, '________')
}

interface TileOption {
  uid: string
  part: MorphemePart
}

const ROUND_SIZE = 6

export function QuizView({
  progress,
  initialRootFilter,
  onClearRootFilter,
  onRecordAnswer,
  onSpeak,
  onOpenRoot,
}: QuizViewProps) {
  const [mode, setMode] = useState<QuizMode>('root-meaning')
  const [scope, setScope] = useState<string>(initialRootFilter ? `root:${initialRootFilter}` : 'all')
  const [roundSeed, setRoundSeed] = useState(0)

  // Sync when user clicks "立刻測驗這個字根" from RootDetailView
  useEffect(() => {
    if (initialRootFilter) {
      setScope(`root:${initialRootFilter}`)
      setRoundSeed((s) => s + 1)
    }
  }, [initialRootFilter])

  // Pool of eligible words for the current scope
  const wordPool = useMemo(() => {
    if (scope === 'weak' && progress.quizStats.weakWordIds.length > 0) {
      const weak = ALL_WORDS.filter((w) => progress.quizStats.weakWordIds.includes(w.id))
      if (weak.length > 0) return weak
    }
    if (scope.startsWith('root:')) {
      const rootId = scope.slice(5)
      const byRoot = ALL_WORDS.filter((w) => w.rootId === rootId)
      if (byRoot.length > 0) return byRoot
    }
    return ALL_WORDS
  }, [scope, progress.quizStats.weakWordIds])

  // Build current round questions
  const questions: WordItem[] = useMemo(() => {
    const picked = shuffle(wordPool).slice(0, Math.min(ROUND_SIZE, wordPool.length))
    return picked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordPool, mode, roundSeed])

  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [roundResults, setRoundResults] = useState<{ word: WordItem; correct: boolean }[]>([])

  // Reset per-round state whenever mode/scope/seed changes
  useEffect(() => {
    setCurrentIndex(0)
    setSelectedChoice(null)
    setPlacedTileIds([])
    setSubmitted(false)
    setIsCorrect(false)
    setShowHint(false)
    setRoundResults([])
  }, [mode, scope, roundSeed])

  const currentQuestion = questions[currentIndex]
  const isRoundFinished = currentIndex >= questions.length && questions.length > 0

  // Options for multiple-choice modes ('root-meaning' and 'context-listen')
  const mcOptions: WordItem[] = useMemo(() => {
    if (!currentQuestion) return []
    const sameRootOthers = ALL_WORDS.filter(
      (w) => w.id !== currentQuestion.id && w.rootId === currentQuestion.rootId
    )
    const otherRootWords = ALL_WORDS.filter((w) => w.rootId !== currentQuestion.rootId)
    // Mix 1 distractor from same root (when available) + 2 from other roots for great learning contrast
    const distractors = [
      ...shuffle(sameRootOthers).slice(0, 1),
      ...shuffle(otherRootWords).slice(0, 3),
    ].slice(0, 3)

    return shuffle([currentQuestion, ...distractors])
  }, [currentQuestion])

  // Morpheme tile bank for 'word-builder' mode
  const builderTiles: TileOption[] = useMemo(() => {
    if (!currentQuestion) return []
    const correctTiles: TileOption[] = currentQuestion.morphemes.map((part, idx) => ({
      uid: `target-${currentQuestion.id}-${idx}`,
      part,
    }))

    const targetTexts = new Set(currentQuestion.morphemes.map((m) => m.text.toLowerCase()))

    // Gather distractor morphemes of similar types
    const distractorCandidates: MorphemePart[] = []
    for (const w of shuffle(ALL_WORDS)) {
      if (w.id === currentQuestion.id) continue
      for (const m of w.morphemes) {
        if (!targetTexts.has(m.text.toLowerCase())) {
          targetTexts.add(m.text.toLowerCase())
          distractorCandidates.push(m)
        }
        if (distractorCandidates.length >= 4) break
      }
      if (distractorCandidates.length >= 4) break
    }

    const distractorTiles: TileOption[] = distractorCandidates.map((part, idx) => ({
      uid: `dist-${currentQuestion.id}-${idx}`,
      part,
    }))

    return shuffle([...correctTiles, ...distractorTiles])
  }, [currentQuestion])

  const handleSelectMC = (choiceId: string) => {
    if (submitted || !currentQuestion) return
    const correct = choiceId === currentQuestion.id
    setSelectedChoice(choiceId)
    setSubmitted(true)
    setIsCorrect(correct)
    onRecordAnswer(currentQuestion.id, correct)
    setRoundResults((prev) => [...prev, { word: currentQuestion, correct }])
    onSpeak(currentQuestion.word, `quiz-${currentQuestion.id}`)
  }

  const handleToggleTile = (uid: string) => {
    if (submitted) return
    setPlacedTileIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    )
  }

  const handleCheckBuilder = () => {
    if (submitted || !currentQuestion || placedTileIds.length === 0) return
    const assembled = placedTileIds
      .map((uid) => builderTiles.find((t) => t.uid === uid)?.part.text || '')
      .join('')
      .toLowerCase()
    const correct = assembled === currentQuestion.word.toLowerCase()
    setSubmitted(true)
    setIsCorrect(correct)
    onRecordAnswer(currentQuestion.id, correct)
    setRoundResults((prev) => [...prev, { word: currentQuestion, correct }])
    onSpeak(currentQuestion.word, `quiz-${currentQuestion.id}`)
  }

  const handleNext = () => {
    setCurrentIndex((i) => i + 1)
    setSelectedChoice(null)
    setPlacedTileIds([])
    setSubmitted(false)
    setIsCorrect(false)
    setShowHint(false)
  }

  const handleRestartRound = () => {
    setRoundSeed((s) => s + 1)
  }

  const modeTabs: { id: QuizMode; title: string; desc: string; icon: typeof Sparkles }[] = [
    {
      id: 'root-meaning',
      title: '看字根猜意思',
      desc: '觀察亮起的字根線索，選出正確字義',
      icon: Sparkles,
    },
    {
      id: 'word-builder',
      title: '積木拼組單字',
      desc: '把字首、字根、字尾照順序拼成單字',
      icon: Puzzle,
    },
    {
      id: 'context-listen',
      title: '例句填空＆聽力',
      desc: '結合語境與發音，選出最合適的單字',
      icon: Volume2,
    },
  ]

  const activeScopeRoot = scope.startsWith('root:')
    ? ROOTS.find((r) => r.id === scope.slice(5))
    : null

  return (
    <div className="animate-pop-in mx-auto max-w-4xl space-y-6">
      {/* Mode Selector Cards */}
      <section className="grid gap-3 sm:grid-cols-3">
        {modeTabs.map((tab) => {
          const Icon = tab.icon
          const active = mode === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setMode(tab.id)}
              className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                active
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F4] shadow-sm'
                  : 'border-[#E7E2D8] bg-white text-[#1C1917] hover:border-[#D6D3D1] hover:bg-[#FAF8F4]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${active ? 'text-[#FDBA74]' : 'text-[#C2410C]'}`} />
                <span className="text-sm font-bold">{tab.title}</span>
              </div>
              <p
                className={`mt-1 text-xs leading-relaxed ${
                  active ? 'text-[#D6D3D1]' : 'text-[#78716C]'
                }`}
              >
                {tab.desc}
              </p>
            </button>
          )
        })}
      </section>

      {/* Scope & Stats Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E2D8] bg-white px-4 py-3">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <span className="shrink-0 text-xs font-semibold text-[#78716C]">出題範圍：</span>
          <select
            value={scope}
            onChange={(e) => {
              setScope(e.target.value)
              if (initialRootFilter) onClearRootFilter()
            }}
            className="min-w-0 max-w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#1C1917] focus:border-[#C2410C] focus:outline-none cursor-pointer"
          >
            <option value="all">全部核心字根（{ALL_WORDS.length} 字）</option>
            {progress.quizStats.weakWordIds.length > 0 && (
              <option value="weak">
                易錯加強複習（{progress.quizStats.weakWordIds.length} 字）
              </option>
            )}
            <optgroup label="指定單一字根">
              {ROOTS.map((r) => (
                <option key={r.id} value={`root:${r.id}`}>
                  {r.root} — {r.meaningZh}（{r.words.length} 字）
                </option>
              ))}
            </optgroup>
          </select>
          {activeScopeRoot && (
            <button
              onClick={() => onOpenRoot(activeScopeRoot.id)}
              className="text-xs font-semibold text-[#C2410C] hover:underline cursor-pointer"
            >
              回顧 {activeScopeRoot.root} 課程
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-[#9A3412]">
            <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
            連勝 {progress.quizStats.streak}
          </span>
          <span className="text-[#78716C]">
            累計答對 {progress.quizStats.totalCorrect} / {progress.quizStats.totalAnswered}
          </span>
        </div>
      </section>

      {/* Quiz Arena Card */}
      {isRoundFinished ? (
        <section className="animate-pop-in rounded-3xl border border-[#E7E2D8] bg-white p-6 text-center shadow-xs sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF7ED] text-[#C2410C]">
            <Award className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[#1C1917]">
            本輪測驗完成！
          </h2>
          <p className="mt-1 text-sm text-[#57534E]">
            答對{' '}
            <strong className="text-[#047857]">
              {roundResults.filter((r) => r.correct).length}
            </strong>{' '}
            / {roundResults.length} 題（正確率{' '}
            {Math.round(
              (roundResults.filter((r) => r.correct).length / Math.max(1, roundResults.length)) *
                100
            )}
            %）
          </p>

          <div className="mx-auto mt-6 max-w-xl divide-y divide-[#F0ECE4] rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] text-left">
            {roundResults.map((res, idx) => (
              <div
                key={`${res.word.id}-${idx}`}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {res.correct ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1C1917]">{res.word.word}</span>
                      <span className="font-mono-code text-[11px] text-[#C2410C]">
                        [{res.word.rootLabel}]
                      </span>
                    </div>
                    <div className="truncate text-xs text-[#57534E]">{res.word.meaningZh}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onSpeak(res.word.word, `sum-${res.word.id}`)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E7E2D8] bg-white text-[#57534E] hover:text-[#C2410C] cursor-pointer"
                    title="朗讀單字"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onOpenRoot(res.word.rootId)}
                    className="rounded-lg border border-[#E7E2D8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#44403C] hover:bg-[#F5F2EB] cursor-pointer"
                  >
                    看解析
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={handleRestartRound}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#1C1917] px-6 py-3 text-sm font-semibold text-white hover:bg-[#292524] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              再來一輪
            </button>
            <button
              onClick={() =>
                setMode(
                  mode === 'root-meaning'
                    ? 'word-builder'
                    : mode === 'word-builder'
                      ? 'context-listen'
                      : 'root-meaning'
                )
              }
              className="inline-flex items-center gap-2 rounded-2xl border border-[#E7E2D8] bg-white px-5 py-3 text-sm font-semibold text-[#1C1917] hover:bg-[#F5F2EB] cursor-pointer"
            >
              換另一種測驗模式
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      ) : (
        currentQuestion && (
          <section className="rounded-3xl border border-[#E7E2D8] bg-white p-4 shadow-xs sm:p-8">
            {/* Question Progress Header */}
            <div className="mb-6 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#78716C]">
                <span>
                  第 {currentIndex + 1} 題 / 共 {questions.length} 題
                </span>
                {!submitted && (
                  <button
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1 text-[#C2410C] hover:underline cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    {showHint ? '隱藏字根提示' : '需要字根提示？'}
                  </button>
                )}
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F2EB]">
                <div
                  className="h-full rounded-full bg-[#C2410C] transition-all duration-300"
                  style={{ width: `${((currentIndex + (submitted ? 1 : 0)) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* ================= MODE 1: ROOT MEANING ================= */}
            {mode === 'root-meaning' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-[#F0ECE4] bg-[#FAF8F4] p-6 text-center">
                  <div className="text-xs font-semibold text-[#78716C]">
                    觀察字根零件，這個英文單字的意思是？
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1">
                    {currentQuestion.morphemes.map((m, idx) => (
                      <span
                        key={idx}
                        className={`font-display text-3xl font-bold tracking-tight sm:text-4xl ${
                          m.type === 'root'
                            ? 'rounded-xl bg-[#FFF7ED] px-2 py-0.5 text-[#C2410C] underline decoration-[#FDBA74] decoration-2 underline-offset-4'
                            : 'text-[#1C1917]'
                        }`}
                      >
                        {m.text}
                      </span>
                    ))}
                    <button
                      onClick={() => onSpeak(currentQuestion.word, `q-speak-${currentQuestion.id}`)}
                      className="ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E2D8] bg-white text-[#44403C] transition-colors hover:border-[#FDBA74] hover:bg-[#FFF7ED] hover:text-[#C2410C] cursor-pointer"
                      title="聽發音"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="mt-2 font-mono-code text-xs text-[#78716C]">
                    {currentQuestion.ipa} · {currentQuestion.pos}
                  </div>
                  {showHint && !submitted && (
                    <div className="mt-3 inline-block rounded-full bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#92400E]">
                      提示：字根 {currentQuestion.rootLabel} =「{currentQuestion.rootMeaningZh}」
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {mcOptions.map((opt) => {
                    const isPicked = selectedChoice === opt.id
                    const isAnswer = opt.id === currentQuestion.id
                    let btnClass =
                      'border-[#E7E2D8] bg-white text-[#1C1917] hover:border-[#FDBA74] hover:bg-[#FFF7ED]/50'
                    if (submitted) {
                      if (isAnswer) {
                        btnClass = 'border-[#059669] bg-[#ECFDF5] text-[#065F46] ring-1 ring-[#A7F3D0]'
                      } else if (isPicked && !isAnswer) {
                        btnClass = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                      } else {
                        btnClass = 'border-[#F0ECE4] bg-[#FAF8F4] text-[#A8A29E] opacity-70'
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        disabled={submitted}
                        onClick={() => handleSelectMC(opt.id)}
                        className={`flex items-center justify-between rounded-2xl border px-5 py-4 text-left text-sm font-bold transition-all cursor-pointer disabled:cursor-default ${btnClass}`}
                      >
                        <span>{opt.meaningZh}</span>
                        {submitted && isAnswer && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
                        )}
                        {submitted && isPicked && !isAnswer && (
                          <XCircle className="h-5 w-5 shrink-0 text-[#DC2626]" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ================= MODE 2: WORD BUILDER ================= */}
            {mode === 'word-builder' && (
              <div className="space-y-5 sm:space-y-6">
                <div className="rounded-2xl border border-[#F0ECE4] bg-[#FAF8F4] p-4 text-center sm:p-6">
                  <div className="text-xs font-semibold text-[#78716C]">
                    請點擊下方積木，依序拼出符合中文意思的單字：
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                    <span className="shrink-0 rounded-md bg-[#E7E2D8] px-2 py-0.5 font-mono-code text-xs font-semibold text-[#44403C]">
                      {currentQuestion.pos}
                    </span>
                    <h3 className="font-display text-xl font-bold break-words text-[#1C1917] sm:text-3xl">
                      {currentQuestion.meaningZh}
                    </h3>
                  </div>
                  {showHint && !submitted && (
                    <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#92400E]">
                      <span>
                        提示：共需 {currentQuestion.morphemes.length} 塊積木，核心字根是「
                        {currentQuestion.rootMeaningZh}」
                      </span>
                      <button
                        onClick={() => onSpeak(currentQuestion.word, `hint-${currentQuestion.id}`)}
                        className="underline cursor-pointer"
                      >
                        偷聽發音
                      </button>
                    </div>
                  )}

                  {/* Assembly Drop Zone */}
                  <div className="mt-5 flex min-h-[76px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D6D3D1] bg-white px-4 py-3">
                    {placedTileIds.length === 0 ? (
                      <span className="text-sm text-[#A8A29E]">
                        點擊下方的「字首／字根／字尾」積木放到這裡拼組⋯
                      </span>
                    ) : (
                      placedTileIds.map((uid, idx) => {
                        const tile = builderTiles.find((t) => t.uid === uid)
                        if (!tile) return null
                        const s = MORPHEME_STYLES[tile.part.type]
                        return (
                          <div key={uid} className="flex items-center gap-2">
                            <button
                              disabled={submitted}
                              onClick={() => handleToggleTile(uid)}
                              className={`rounded-xl border px-3.5 py-2 font-mono-code text-lg font-bold shadow-xs transition-transform hover:scale-95 cursor-pointer disabled:cursor-default ${s.pill}`}
                            >
                              {tile.part.text}
                            </button>
                            {idx < placedTileIds.length - 1 && (
                              <span className="font-bold text-[#A8A29E]">+</span>
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>

                  {placedTileIds.length > 0 && !submitted && (
                    <div className="mt-2 font-mono-code text-sm font-semibold text-[#57534E]">
                      目前拼出：
                      <span className="text-[#1C1917]">
                        {placedTileIds
                          .map((uid) => builderTiles.find((t) => t.uid === uid)?.part.text || '')
                          .join('')}
                      </span>
                    </div>
                  )}
                </div>

                {/* Tile Bank */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#78716C]">可用積木零件：</div>
                  <div className="flex flex-wrap gap-2 sm:gap-2.5">
                    {builderTiles.map((tile) => {
                      const used = placedTileIds.includes(tile.uid)
                      const s = MORPHEME_STYLES[tile.part.type]
                      return (
                        <button
                          key={tile.uid}
                          disabled={submitted || used}
                          onClick={() => handleToggleTile(tile.uid)}
                          className={`flex min-h-[54px] max-w-full flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-all cursor-pointer sm:px-4 ${
                            used
                              ? 'border-dashed border-[#E7E2D8] bg-[#FAF8F4] text-[#D6D3D1] opacity-40 cursor-default'
                              : `${s.pill} hover:-translate-y-0.5 hover:shadow-xs`
                          }`}
                        >
                          <span className="text-[10px] font-semibold opacity-70">{s.label}</span>
                          <span className="font-mono-code text-base font-bold">
                            {tile.part.type === 'prefix'
                              ? `${tile.part.text}-`
                              : tile.part.type === 'suffix'
                                ? `-${tile.part.text}`
                                : tile.part.text}
                          </span>
                          <span className="text-[11px] leading-tight opacity-85 break-words">
                            {tile.part.meaningZh}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {!submitted && (
                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      onClick={() => setPlacedTileIds([])}
                      disabled={placedTileIds.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2D8] px-4 py-2.5 text-xs font-semibold text-[#57534E] hover:bg-[#F5F2EB] disabled:opacity-40 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      清空重拼
                    </button>
                    <button
                      onClick={handleCheckBuilder}
                      disabled={placedTileIds.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C1917] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#292524] disabled:opacity-40 cursor-pointer"
                    >
                      檢查拼法
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ================= MODE 3: CONTEXT & LISTENING ================= */}
            {mode === 'context-listen' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-[#F0ECE4] bg-[#FAF8F4] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#78716C]">
                      根據句意與發音提示，選出空格中正確的單字：
                    </span>
                    <button
                      onClick={() => onSpeak(currentQuestion.word, `listen-${currentQuestion.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-1.5 text-xs font-bold text-[#9A3412] hover:bg-[#FFEDD5] cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      播放目標單字發音
                    </button>
                  </div>

                  <p className="mt-4 font-display text-xl leading-relaxed font-semibold text-[#1C1917] sm:text-2xl">
                    {blankWordInSentence(currentQuestion.exampleEn, currentQuestion.word)}
                  </p>
                  <p className="mt-2 text-sm text-[#57534E]">{currentQuestion.exampleZh}</p>

                  {showHint && !submitted && (
                    <div className="mt-3 inline-block rounded-full bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#92400E]">
                      提示：這個字包含字根「{currentQuestion.rootLabel}（
                      {currentQuestion.rootMeaningZh}）」
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {mcOptions.map((opt) => {
                    const isPicked = selectedChoice === opt.id
                    const isAnswer = opt.id === currentQuestion.id
                    let btnClass =
                      'border-[#E7E2D8] bg-white text-[#1C1917] hover:border-[#FDBA74] hover:bg-[#FFF7ED]/50'
                    if (submitted) {
                      if (isAnswer) {
                        btnClass = 'border-[#059669] bg-[#ECFDF5] text-[#065F46] ring-1 ring-[#A7F3D0]'
                      } else if (isPicked && !isAnswer) {
                        btnClass = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                      } else {
                        btnClass = 'border-[#F0ECE4] bg-[#FAF8F4] text-[#A8A29E] opacity-70'
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        disabled={submitted}
                        onClick={() => handleSelectMC(opt.id)}
                        className={`flex items-center justify-between rounded-2xl border px-5 py-4 text-left transition-all cursor-pointer disabled:cursor-default ${btnClass}`}
                      >
                        <div>
                          <div className="font-display text-lg font-bold">{opt.word}</div>
                          <div className="font-mono-code text-[11px] opacity-70">{opt.ipa}</div>
                        </div>
                        {submitted && isAnswer && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
                        )}
                        {submitted && isPicked && !isAnswer && (
                          <XCircle className="h-5 w-5 shrink-0 text-[#DC2626]" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ================= ANSWER FEEDBACK PANEL ================= */}
            {submitted && (
              <div
                className={`animate-pop-in mt-6 rounded-2xl border p-5 ${
                  isCorrect
                    ? 'border-[#A7F3D0] bg-[#ECFDF5]/70'
                    : 'border-[#FECACA] bg-[#FEF2F2]/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-[#059669]" />
                    ) : (
                      <XCircle className="h-5 w-5 text-[#DC2626]" />
                    )}
                    <span
                      className={`text-sm font-bold ${
                        isCorrect ? 'text-[#065F46]' : 'text-[#991B1B]'
                      }`}
                    >
                      {isCorrect
                        ? '太棒了，答對了！'
                        : `正確答案是：${currentQuestion.word}（${currentQuestion.meaningZh}）`}
                    </span>
                  </div>

                  <button
                    onClick={() =>
                      onSpeak(currentQuestion.exampleEn, `fb-ex-${currentQuestion.id}`)
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#44403C] shadow-xs hover:text-[#C2410C] cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    聽例句
                  </button>
                </div>

                <div className="mt-4">
                  <MorphemeAnatomy morphemes={currentQuestion.morphemes} size="sm" />
                </div>

                <p className="mt-3 text-xs font-medium text-[#44403C]">
                  {currentQuestion.logic}
                </p>
                <p className="mt-1.5 text-xs text-[#57534E]">
                  例句：{currentQuestion.exampleEn}（{currentQuestion.exampleZh}）
                </p>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#292524] cursor-pointer"
                  >
                    {currentIndex + 1 < questions.length ? '下一題' : '查看本輪成績'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        )
      )}
    </div>
  )
}
