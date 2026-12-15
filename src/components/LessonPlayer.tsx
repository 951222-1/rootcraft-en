import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Heart,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AFFIXES } from '../data/affixes'
import { ALL_WORDS, ROOTS } from '../data/roots'
import { AffixEntry, MorphemePart, RootEntry } from '../types'
import { soundFX } from '../utils/sound'
import { MORPHEME_STYLES, MorphemeAnatomy } from './MorphemeBadge'

type WordItem = (typeof ALL_WORDS)[number]

export type LessonModeConfig =
  | { kind: 'root'; rootId: string }
  | { kind: 'daily-review'; weakWordIds: string[]; masteredWordIds: string[] }
  | { kind: 'affix-drill' }

type LessonStep =
  | { id: string; type: 'intro-root'; root: RootEntry }
  | { id: string; type: 'choice'; word: WordItem; options: WordItem[] }
  | {
      id: string
      type: 'match-pairs'
      prompt: string
      pairs: { key: string; left: string; leftSub?: string; right: string; speakText?: string }[]
    }
  | {
      id: string
      type: 'builder'
      word: WordItem
      tiles: { uid: string; part: MorphemePart }[]
    }
  | { id: string; type: 'cloze'; word: WordItem; options: WordItem[] }
  | { id: string; type: 'affix-choice'; affix: AffixEntry; options: AffixEntry[] }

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

function makeWordOptions(target: WordItem): WordItem[] {
  const sameRoot = ALL_WORDS.filter((w) => w.id !== target.id && w.rootId === target.rootId)
  const otherRoots = ALL_WORDS.filter((w) => w.rootId !== target.rootId)
  const distractors = [
    ...shuffle(sameRoot).slice(0, 1),
    ...shuffle(otherRoots).slice(0, 3),
  ].slice(0, 3)
  return shuffle([target, ...distractors])
}

function makeBuilderTiles(target: WordItem): { uid: string; part: MorphemePart }[] {
  const correct = target.morphemes.map((part, idx) => ({
    uid: `c-${target.id}-${idx}`,
    part,
  }))
  const usedTexts = new Set(target.morphemes.map((m) => m.text.toLowerCase()))
  const distractors: { uid: string; part: MorphemePart }[] = []

  for (const w of shuffle(ALL_WORDS)) {
    if (w.id === target.id) continue
    for (const m of w.morphemes) {
      if (!usedTexts.has(m.text.toLowerCase())) {
        usedTexts.add(m.text.toLowerCase())
        distractors.push({ uid: `d-${target.id}-${distractors.length}`, part: m })
      }
      if (distractors.length >= 4) break
    }
    if (distractors.length >= 4) break
  }

  return shuffle([...correct, ...distractors])
}

function buildSteps(config: LessonModeConfig): {
  title: string
  steps: LessonStep[]
  wordIdsInLesson: string[]
  rootId: string | null
} {
  if (config.kind === 'root') {
    const root = ROOTS.find((r) => r.id === config.rootId) || ROOTS[0]
    const rootWords = ALL_WORDS.filter((w) => w.rootId === root.id)
    const shuffledWords = shuffle(rootWords)
    const steps: LessonStep[] = []

    // 1. Intro card to teach the root before quizzing
    steps.push({ id: `intro-${root.id}`, type: 'intro-root', root })

    // 2-3. Two root-meaning choice questions
    for (const w of shuffledWords.slice(0, 2)) {
      steps.push({
        id: `choice-${w.id}`,
        type: 'choice',
        word: w,
        options: makeWordOptions(w),
      })
    }

    // 4. Classic Duolingo Match Pairs for the root's word family
    const matchWords = shuffledWords.slice(0, 4)
    steps.push({
      id: `match-${root.id}`,
      type: 'match-pairs',
      prompt: `把 ${root.root} 家族單字和正確中文意思配對！`,
      pairs: matchWords.map((w) => ({
        key: w.id,
        left: w.word,
        leftSub: w.pos,
        right: w.meaningZh,
        speakText: w.word,
      })),
    })

    // 5-6. Two Word Builder tactile puzzles
    const builderTargets = shuffledWords.slice(1, 3).length >= 2 ? shuffledWords.slice(1, 3) : shuffledWords.slice(0, 2)
    for (const w of builderTargets) {
      steps.push({
        id: `build-${w.id}`,
        type: 'builder',
        word: w,
        tiles: makeBuilderTiles(w),
      })
    }

    // 7. Context Cloze with audio
    const clozeWord = shuffledWords[shuffledWords.length - 1]
    steps.push({
      id: `cloze-${clozeWord.id}`,
      type: 'cloze',
      word: clozeWord,
      options: makeWordOptions(clozeWord),
    })

    return {
      title: `${root.root} · ${root.meaningZh}`,
      steps,
      wordIdsInLesson: rootWords.map((w) => w.id),
      rootId: root.id,
    }
  }

  if (config.kind === 'affix-drill') {
    const picked = shuffle(AFFIXES).slice(0, 8)
    const steps: LessonStep[] = []

    // 3 multiple choice affix questions
    for (const af of picked.slice(0, 3)) {
      const others = shuffle(AFFIXES.filter((a) => a.id !== af.id && a.type === af.type)).slice(
        0,
        3
      )
      steps.push({
        id: `af-choice-${af.id}`,
        type: 'affix-choice',
        affix: af,
        options: shuffle([af, ...others]),
      })
    }

    // Match 4 prefixes/suffixes
    steps.push({
      id: 'af-match-1',
      type: 'match-pairs',
      prompt: '把字首／字尾和正確意思配對消除！',
      pairs: picked.slice(3, 7).map((af) => ({
        key: af.id,
        left: af.affix,
        leftSub: af.type === 'prefix' ? '字首' : '字尾',
        right: af.meaningZh,
      })),
    })

    // 2 more affix choices
    for (const af of picked.slice(5, 8)) {
      const others = shuffle(AFFIXES.filter((a) => a.id !== af.id && a.type === af.type)).slice(
        0,
        3
      )
      steps.push({
        id: `af-choice-2-${af.id}`,
        type: 'affix-choice',
        affix: af,
        options: shuffle([af, ...others]),
      })
    }

    return {
      title: '字首與字尾特訓',
      steps,
      wordIdsInLesson: [],
      rootId: null,
    }
  }

  // Daily review mix
  const weakWords = ALL_WORDS.filter((w) => config.weakWordIds.includes(w.id))
  const learnedWords = ALL_WORDS.filter(
    (w) => config.masteredWordIds.includes(w.id) && !config.weakWordIds.includes(w.id)
  )
  const freshWords = ALL_WORDS.filter(
    (w) => !config.masteredWordIds.includes(w.id) && !config.weakWordIds.includes(w.id)
  )

  const pool = [
    ...shuffle(weakWords).slice(0, 4),
    ...shuffle(learnedWords).slice(0, 3),
    ...shuffle(freshWords).slice(0, 6),
  ]
  const uniquePool = Array.from(new Map(pool.map((w) => [w.id, w])).values()).slice(0, 7)

  const steps: LessonStep[] = [
    {
      id: `rev-c1-${uniquePool[0].id}`,
      type: 'choice',
      word: uniquePool[0],
      options: makeWordOptions(uniquePool[0]),
    },
    {
      id: `rev-b1-${uniquePool[1].id}`,
      type: 'builder',
      word: uniquePool[1],
      tiles: makeBuilderTiles(uniquePool[1]),
    },
    {
      id: 'rev-match',
      type: 'match-pairs',
      prompt: '快速配對消除！喚醒你的字根記憶',
      pairs: uniquePool.slice(0, 4).map((w) => ({
        key: w.id,
        left: w.word,
        leftSub: w.rootLabel,
        right: w.meaningZh,
        speakText: w.word,
      })),
    },
    {
      id: `rev-cl1-${uniquePool[2].id}`,
      type: 'cloze',
      word: uniquePool[2],
      options: makeWordOptions(uniquePool[2]),
    },
    {
      id: `rev-b2-${uniquePool[3].id}`,
      type: 'builder',
      word: uniquePool[3],
      tiles: makeBuilderTiles(uniquePool[3]),
    },
    {
      id: `rev-c2-${uniquePool[4].id}`,
      type: 'choice',
      word: uniquePool[4],
      options: makeWordOptions(uniquePool[4]),
    },
  ]

  return {
    title: '每日綜合複習挑戰',
    steps,
    wordIdsInLesson: uniquePool.map((w) => w.id),
    rootId: null,
  }
}

interface LessonPlayerProps {
  config: LessonModeConfig
  soundEnabled: boolean
  currentStreakDays: number
  currentStarsForRoot: number
  onSpeak: (text: string, id?: string) => void
  onRecordAnswer: (wordId: string, isCorrect: boolean) => void
  onCompleteLesson: (rootId: string | null, bonusXp: number, wordIds: string[]) => void
  onExit: () => void
  onOpenRootDetail?: (rootId: string) => void
}

export function LessonPlayer({
  config,
  soundEnabled,
  currentStreakDays,
  currentStarsForRoot,
  onSpeak,
  onRecordAnswer,
  onCompleteLesson,
  onExit,
  onOpenRootDetail,
}: LessonPlayerProps) {
  const initialLesson = useMemo(() => buildSteps(config), [config])

  const [queue, setQueue] = useState<LessonStep[]>(initialLesson.steps)
  const [stepIdx, setStepIdx] = useState(0)
  const [hearts, setHearts] = useState(5)
  const [combo, setCombo] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [attemptCount, setAttemptCount] = useState(0)
  const [xpEarned, setXpEarned] = useState(0)

  // Per-step interactive state
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([])
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle')
  const [shakeKey, setShakeKey] = useState(0)

  // Match-pairs state
  const [leftOrder, setLeftOrder] = useState<string[]>([])
  const [rightOrder, setRightOrder] = useState<string[]>([])
  const [matchedKeys, setMatchedKeys] = useState<string[]>([])
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null)
  const [selectedRight, setSelectedRight] = useState<string | null>(null)
  const [wrongPairFlash, setWrongPairFlash] = useState<{ left: string; right: string } | null>(null)

  const [finished, setFinished] = useState(false)
  const [completionSaved, setCompletionSaved] = useState(false)

  const currentStep = queue[stepIdx]

  // Initialize shuffled columns whenever we enter a match-pairs step
  useEffect(() => {
    if (currentStep?.type === 'match-pairs') {
      setLeftOrder(shuffle(currentStep.pairs.map((p) => p.key)))
      setRightOrder(shuffle(currentStep.pairs.map((p) => p.key)))
      setMatchedKeys([])
      setSelectedLeft(null)
      setSelectedRight(null)
      setWrongPairFlash(null)
    }
  }, [currentStep])

  // Trigger completion reward once
  useEffect(() => {
    if (finished && !completionSaved) {
      setCompletionSaved(true)
      soundFX.victory(soundEnabled)
      const bonus = 25 + (hearts === 5 ? 10 : 0)
      setXpEarned((x) => x + bonus)
      onCompleteLesson(initialLesson.rootId, bonus, initialLesson.wordIdsInLesson)
    }
  }, [finished, completionSaved, soundEnabled, hearts, onCompleteLesson, initialLesson])

  const resetStepLocalState = () => {
    setSelectedId(null)
    setPlacedTileIds([])
    setStatus('idle')
  }

  const handleAdvance = () => {
    soundFX.tap(soundEnabled)
    if (stepIdx + 1 >= queue.length) {
      setFinished(true)
      return
    }
    setStepIdx((i) => i + 1)
    resetStepLocalState()
  }

  const handleCorrectResult = (wordId?: string) => {
    soundFX.correct(soundEnabled)
    setStatus('correct')
    setCorrectCount((c) => c + 1)
    setAttemptCount((a) => a + 1)
    setCombo((c) => c + 1)
    setXpEarned((x) => x + 10)
    if (wordId) onRecordAnswer(wordId, true)
  }

  const handleWrongResult = (wordId?: string) => {
    soundFX.wrong(soundEnabled)
    setStatus('wrong')
    setAttemptCount((a) => a + 1)
    setCombo(0)
    setHearts((h) => Math.max(0, h - 1))
    setShakeKey((k) => k + 1)
    if (wordId) onRecordAnswer(wordId, false)

    // Re-queue missed interactive question at the end (classic Duolingo mastery loop!)
    if (currentStep && currentStep.type !== 'intro-root') {
      setQueue((prev) => {
        const retryId = `${currentStep.id}-retry`
        if (prev.some((s) => s.id === retryId)) return prev
        return [...prev, { ...currentStep, id: retryId }]
      })
    }
  }

  // Evaluate choice / cloze / affix-choice / builder
  const handleCheckAnswer = () => {
    if (!currentStep || status !== 'idle') return

    if (currentStep.type === 'choice' || currentStep.type === 'cloze') {
      if (!selectedId) return
      const ok = selectedId === currentStep.word.id
      onSpeak(currentStep.word.word, `ls-${currentStep.word.id}`)
      if (ok) handleCorrectResult(currentStep.word.id)
      else handleWrongResult(currentStep.word.id)
    } else if (currentStep.type === 'affix-choice') {
      if (!selectedId) return
      const ok = selectedId === currentStep.affix.id
      if (ok) handleCorrectResult()
      else handleWrongResult()
    } else if (currentStep.type === 'builder') {
      if (placedTileIds.length === 0) return
      const assembled = placedTileIds
        .map((uid) => currentStep.tiles.find((t) => t.uid === uid)?.part.text || '')
        .join('')
        .toLowerCase()
      const ok = assembled === currentStep.word.word.toLowerCase()
      onSpeak(currentStep.word.word, `ls-b-${currentStep.word.id}`)
      if (ok) handleCorrectResult(currentStep.word.id)
      else handleWrongResult(currentStep.word.id)
    }
  }

  // Match-pairs tap logic
  const tryMatchPair = (leftKey: string, rightKey: string) => {
    if (currentStep?.type !== 'match-pairs') return
    if (leftKey === rightKey) {
      soundFX.pairMatch(soundEnabled)
      const nextMatched = [...matchedKeys, leftKey]
      setMatchedKeys(nextMatched)
      setSelectedLeft(null)
      setSelectedRight(null)
      if (nextMatched.length === currentStep.pairs.length) {
        handleCorrectResult()
      }
    } else {
      soundFX.wrong(soundEnabled)
      setWrongPairFlash({ left: leftKey, right: rightKey })
      setHearts((h) => Math.max(1, h - 1))
      setCombo(0)
      window.setTimeout(() => {
        setWrongPairFlash(null)
        setSelectedLeft(null)
        setSelectedRight(null)
      }, 480)
    }
  }

  const handleTapLeft = (key: string, speakText?: string) => {
    if (matchedKeys.includes(key) || wrongPairFlash || status !== 'idle') return
    soundFX.tap(soundEnabled)
    if (speakText) onSpeak(speakText, `mp-${key}`)
    if (selectedRight) {
      tryMatchPair(key, selectedRight)
    } else {
      setSelectedLeft(selectedLeft === key ? null : key)
    }
  }

  const handleTapRight = (key: string) => {
    if (matchedKeys.includes(key) || wrongPairFlash || status !== 'idle') return
    soundFX.tap(soundEnabled)
    if (selectedLeft) {
      tryMatchPair(selectedLeft, key)
    } else {
      setSelectedRight(selectedRight === key ? null : key)
    }
  }

  const progressPct = finished
    ? 100
    : Math.round(((stepIdx + (status === 'correct' ? 1 : 0)) / Math.max(1, queue.length)) * 100)

  const accuracy =
    attemptCount > 0 ? Math.round((correctCount / attemptCount) * 100) : 100

  // ===================== VICTORY SCREEN =====================
  if (finished) {
    const newStars = initialLesson.rootId ? Math.min(3, currentStarsForRoot + 1) : 3
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#FAF8F4] px-4 py-8">
        <div className="animate-pop-in w-full max-w-md rounded-3xl border border-[#E7E2D8] bg-white p-6 text-center shadow-lg sm:p-8">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#D97706] shadow-sm">
            <Award className="h-11 w-11" />
          </div>

          <h2 className="mt-4 font-display text-2xl font-bold text-[#1C1917] sm:text-3xl">
            關卡完成！太強了！
          </h2>
          <p className="mt-1 text-sm font-medium text-[#78716C]">{initialLesson.title}</p>

          {/* Earned Stars */}
          <div className="mt-4 flex items-center justify-center gap-2">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`h-8 w-8 transition-transform ${
                  n <= newStars
                    ? 'fill-[#F59E0B] text-[#D97706] scale-110'
                    : 'fill-[#F5F2EB] text-[#E7E2D8]'
                }`}
              />
            ))}
          </div>

          {/* Reward Pills */}
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] p-3">
              <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#9A3412]">
                <Zap className="h-3.5 w-3.5 text-[#EA580C]" />
                獲得 XP
              </div>
              <div className="mt-1 font-display text-xl font-bold text-[#C2410C]">
                +{xpEarned}
              </div>
            </div>
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3">
              <div className="text-[11px] font-bold text-[#065F46]">準確率</div>
              <div className="mt-1 font-display text-xl font-bold text-[#059669]">
                {accuracy}%
              </div>
            </div>
            <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#92400E]">
                <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
                連續天數
              </div>
              <div className="mt-1 font-display text-xl font-bold text-[#B45309]">
                {Math.max(1, currentStreakDays)} 天
              </div>
            </div>
          </div>

          <div className="mt-7 space-y-2.5">
            <button
              onClick={onExit}
              className="w-full rounded-2xl border-b-4 border-[#047857] bg-[#059669] py-3.5 text-sm font-bold text-white transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer"
            >
              繼續前進！回到闖關地圖
            </button>
            {initialLesson.rootId && onOpenRootDetail && (
              <button
                onClick={() => onOpenRootDetail(initialLesson.rootId!)}
                className="w-full rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] py-3 text-xs font-bold text-[#57534E] hover:bg-[#F5F2EB] cursor-pointer"
              >
                查看本字根完整筆記與例句
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ===================== ACTIVE LESSON RUNNER =====================
  const canCheck =
    status === 'idle' &&
    ((currentStep?.type === 'choice' && Boolean(selectedId)) ||
      (currentStep?.type === 'cloze' && Boolean(selectedId)) ||
      (currentStep?.type === 'affix-choice' && Boolean(selectedId)) ||
      (currentStep?.type === 'builder' && placedTileIds.length > 0))

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F4]">
      {/* Top Duolingo Progress Header */}
      <header className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-4 pb-2">
        <button
          onClick={onExit}
          aria-label="結束本輪練習"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#78716C] hover:bg-[#F0ECE4] hover:text-[#1C1917] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-[#E7E2D8]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] transition-all duration-300"
            style={{ width: `${Math.max(6, progressPct)}%` }}
          />
          <div className="pointer-events-none absolute inset-x-2 top-1 h-1 rounded-full bg-white/30" />
        </div>

        {/* Combo or Hearts */}
        <div className="flex shrink-0 items-center gap-2">
          {combo >= 2 && (
            <span className="animate-pop-in inline-flex items-center gap-0.5 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-xs font-extrabold text-[#EA580C]">
              <Flame className="h-3.5 w-3.5 fill-[#EA580C]" />
              {combo}x
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-mono-code text-sm font-bold text-[#E11D48]">
            <Heart className="h-4 w-4 fill-[#E11D48]" />
            {hearts}
          </span>
        </div>
      </header>

      {/* Main Step Canvas */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center overflow-y-auto px-4 py-4 pb-44">
        {currentStep && (
          <div key={`${currentStep.id}-${shakeKey}`} className="animate-pop-in space-y-5">
            {/* ---- STEP TYPE: INTRO ROOT ---- */}
            {currentStep.type === 'intro-root' && (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#C2410C]">
                  <Sparkles className="h-3.5 w-3.5" />
                  新字根認識
                </div>
                <div className="rounded-3xl border border-[#E7E2D8] bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="font-mono-code text-4xl font-bold text-[#C2410C]">
                      {currentStep.root.root}
                    </span>
                    <span className="font-display text-2xl font-bold text-[#1C1917]">
                      {currentStep.root.meaningZh}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C]">
                    詞源：{currentStep.root.origin} <em>{currentStep.root.originWord}</em>（
                    {currentStep.root.meaningEn}）
                  </p>

                  <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#FFFBEB] p-3.5 text-sm font-medium text-[#78350F]">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                    <span>{currentStep.root.memoryHook}</span>
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="text-xs font-bold text-[#78716C]">
                      本關會玩到的單字家族（點一下先聽發音）：
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {currentStep.root.words.map((w) => (
                        <button
                          key={w.id}
                          onClick={() => {
                            soundFX.tap(soundEnabled)
                            onSpeak(w.word, `intro-${w.id}`)
                          }}
                          className="flex items-center justify-between rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] px-3.5 py-2.5 text-left transition-colors hover:border-[#FDBA74] hover:bg-[#FFF7ED] cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-[#1C1917]">{w.word}</div>
                            <div className="text-xs text-[#57534E]">{w.meaningZh}</div>
                          </div>
                          <Volume2 className="h-4 w-4 shrink-0 text-[#C2410C]" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ---- STEP TYPE: ROOT MEANING CHOICE ---- */}
            {currentStep.type === 'choice' && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold text-[#1C1917] sm:text-2xl">
                  這個單字是什麼意思？
                </h2>

                <div className="rounded-3xl border border-[#E7E2D8] bg-white p-5 text-center shadow-xs">
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {currentStep.word.morphemes.map((m, idx) => (
                      <span
                        key={idx}
                        className={`font-display text-3xl font-bold sm:text-4xl ${
                          m.type === 'root'
                            ? 'rounded-xl bg-[#FFF7ED] px-2 py-0.5 text-[#C2410C]'
                            : 'text-[#1C1917]'
                        }`}
                      >
                        {m.text}
                      </span>
                    ))}
                    <button
                      onClick={() => onSpeak(currentStep.word.word, `c-${currentStep.word.id}`)}
                      className="ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C] hover:bg-[#FFEDD5] cursor-pointer"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="mt-2 font-mono-code text-xs text-[#78716C]">
                    {currentStep.word.ipa} · {currentStep.word.pos} · 字根「
                    {currentStep.word.rootMeaningZh}」
                  </div>
                </div>

                <div className="grid gap-3">
                  {currentStep.options.map((opt, idx) => {
                    const picked = selectedId === opt.id
                    const isAns = opt.id === currentStep.word.id
                    let style =
                      'border-[#E7E2D8] border-b-4 bg-white text-[#1C1917] hover:bg-[#FAF8F4]'
                    if (status === 'idle' && picked) {
                      style =
                        'border-[#4F46E5] border-b-4 bg-[#EEF2FF] text-[#3730A3]'
                    } else if (status !== 'idle') {
                      if (isAns) {
                        style = 'border-[#059669] border-b-4 bg-[#ECFDF5] text-[#065F46]'
                      } else if (picked && !isAns) {
                        style = 'border-[#DC2626] border-b-4 bg-[#FEF2F2] text-[#991B1B]'
                      } else {
                        style = 'border-[#F0ECE4] bg-[#FAF8F4] text-[#A8A29E] opacity-60'
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        disabled={status !== 'idle'}
                        onClick={() => {
                          soundFX.tap(soundEnabled)
                          setSelectedId(opt.id)
                        }}
                        className={`flex min-h-[56px] items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-bold transition-all active:translate-y-0.5 cursor-pointer disabled:cursor-default ${style}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/20 font-mono-code text-xs opacity-70">
                          {idx + 1}
                        </span>
                        <span className="flex-1">{opt.meaningZh}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ---- STEP TYPE: AFFIX CHOICE ---- */}
            {currentStep.type === 'affix-choice' && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold text-[#1C1917] sm:text-2xl">
                  選出這個{currentStep.affix.type === 'prefix' ? '字首' : '字尾'}的意思：
                </h2>

                <div className="rounded-3xl border border-[#E7E2D8] bg-white p-6 text-center shadow-xs">
                  <span
                    className={`inline-block rounded-2xl border px-5 py-2 font-mono-code text-3xl font-bold ${
                      MORPHEME_STYLES[currentStep.affix.type].pill
                    }`}
                  >
                    {currentStep.affix.affix}
                  </span>
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-xs text-[#78716C]">
                    <span>例字提示：</span>
                    {currentStep.affix.examples.slice(0, 2).map((ex) => (
                      <span
                        key={ex.word}
                        className="rounded-md bg-[#FAF8F4] px-2 py-0.5 font-mono-code font-semibold text-[#44403C]"
                      >
                        {ex.word}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3">
                  {currentStep.options.map((opt, idx) => {
                    const picked = selectedId === opt.id
                    const isAns = opt.id === currentStep.affix.id
                    let style =
                      'border-[#E7E2D8] border-b-4 bg-white text-[#1C1917] hover:bg-[#FAF8F4]'
                    if (status === 'idle' && picked) {
                      style = 'border-[#4F46E5] border-b-4 bg-[#EEF2FF] text-[#3730A3]'
                    } else if (status !== 'idle') {
                      if (isAns) style = 'border-[#059669] border-b-4 bg-[#ECFDF5] text-[#065F46]'
                      else if (picked) style = 'border-[#DC2626] border-b-4 bg-[#FEF2F2] text-[#991B1B]'
                      else style = 'border-[#F0ECE4] bg-[#FAF8F4] text-[#A8A29E] opacity-60'
                    }

                    return (
                      <button
                        key={opt.id}
                        disabled={status !== 'idle'}
                        onClick={() => {
                          soundFX.tap(soundEnabled)
                          setSelectedId(opt.id)
                        }}
                        className={`flex min-h-[56px] items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-bold transition-all active:translate-y-0.5 cursor-pointer disabled:cursor-default ${style}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/20 font-mono-code text-xs opacity-70">
                          {idx + 1}
                        </span>
                        <span className="flex-1">{opt.meaningZh}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ---- STEP TYPE: MATCH PAIRS (Classic Duolingo!) ---- */}
            {currentStep.type === 'match-pairs' && (
              <div className="space-y-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-bold text-[#3730A3]">
                    配對消除挑戰
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#1C1917]">
                    {currentStep.prompt}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Left Column: English / Affixes */}
                  <div className="space-y-2.5">
                    {leftOrder.map((key) => {
                      const item = currentStep.pairs.find((p) => p.key === key)
                      if (!item) return null
                      const done = matchedKeys.includes(key)
                      const picked = selectedLeft === key
                      const isWrong = wrongPairFlash?.left === key

                      return (
                        <button
                          key={key}
                          disabled={done}
                          onClick={() => handleTapLeft(key, item.speakText)}
                          className={`flex min-h-[64px] w-full flex-col items-center justify-center rounded-2xl border border-b-4 px-3 py-2 text-center transition-all cursor-pointer ${
                            done
                              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669] opacity-55 cursor-default'
                              : isWrong
                                ? 'animate-shake border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                                : picked
                                  ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#3730A3] -translate-y-0.5'
                                  : 'border-[#E7E2D8] bg-white text-[#1C1917] active:translate-y-0.5'
                          }`}
                        >
                          <span className="font-display text-base font-bold">{item.left}</span>
                          {item.leftSub && (
                            <span className="font-mono-code text-[10px] opacity-65">
                              {item.leftSub}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {/* Right Column: Chinese Meanings */}
                  <div className="space-y-2.5">
                    {rightOrder.map((key) => {
                      const item = currentStep.pairs.find((p) => p.key === key)
                      if (!item) return null
                      const done = matchedKeys.includes(key)
                      const picked = selectedRight === key
                      const isWrong = wrongPairFlash?.right === key

                      return (
                        <button
                          key={key}
                          disabled={done}
                          onClick={() => handleTapRight(key)}
                          className={`flex min-h-[64px] w-full items-center justify-center rounded-2xl border border-b-4 px-3 py-2 text-center text-xs font-bold leading-snug transition-all cursor-pointer sm:text-sm ${
                            done
                              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669] opacity-55 cursor-default'
                              : isWrong
                                ? 'animate-shake border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                                : picked
                                  ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#3730A3] -translate-y-0.5'
                                  : 'border-[#E7E2D8] bg-white text-[#1C1917] active:translate-y-0.5'
                          }`}
                        >
                          {item.right}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ---- STEP TYPE: WORD BUILDER ---- */}
            {currentStep.type === 'builder' && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold text-[#1C1917] sm:text-2xl">
                  用積木拼出這個英文單字！
                </h2>

                <div className="rounded-3xl border border-[#E7E2D8] bg-white p-5 text-center shadow-xs">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="rounded-md bg-[#F5F2EB] px-2 py-0.5 font-mono-code text-xs font-semibold text-[#57534E]">
                      {currentStep.word.pos}
                    </span>
                    <span className="font-display text-2xl font-bold text-[#1C1917]">
                      {currentStep.word.meaningZh}
                    </span>
                  </div>

                  {/* Slots */}
                  <div className="mt-4 flex min-h-[72px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D6D3D1] bg-[#FAF8F4] px-3 py-3">
                    {placedTileIds.length === 0 ? (
                      <span className="text-xs text-[#A8A29E] sm:text-sm">
                        點擊下方積木照順序組裝⋯
                      </span>
                    ) : (
                      placedTileIds.map((uid, idx) => {
                        const tile = currentStep.tiles.find((t) => t.uid === uid)
                        if (!tile) return null
                        return (
                          <div key={uid} className="flex items-center gap-1.5">
                            <button
                              disabled={status !== 'idle'}
                              onClick={() => {
                                soundFX.tap(soundEnabled)
                                setPlacedTileIds((prev) => prev.filter((id) => id !== uid))
                              }}
                              className={`rounded-xl border border-b-4 px-3.5 py-2 font-mono-code text-base font-bold cursor-pointer ${
                                MORPHEME_STYLES[tile.part.type].pill
                              }`}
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

                  {placedTileIds.length > 0 && status === 'idle' && (
                    <div className="mt-2 flex items-center justify-center gap-3 text-xs">
                      <span className="font-mono-code font-bold text-[#1C1917]">
                        {placedTileIds
                          .map((uid) => currentStep.tiles.find((t) => t.uid === uid)?.part.text || '')
                          .join('')}
                      </span>
                      <button
                        onClick={() => setPlacedTileIds([])}
                        className="inline-flex items-center gap-1 text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        清空
                      </button>
                    </div>
                  )}
                </div>

                {/* Tile Bank */}
                <div className="flex flex-wrap justify-center gap-2">
                  {currentStep.tiles.map((tile) => {
                    const used = placedTileIds.includes(tile.uid)
                    const s = MORPHEME_STYLES[tile.part.type]
                    return (
                      <button
                        key={tile.uid}
                        disabled={status !== 'idle' || used}
                        onClick={() => {
                          soundFX.tap(soundEnabled)
                          setPlacedTileIds((prev) => [...prev, tile.uid])
                        }}
                        className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border border-b-4 px-3.5 py-2 text-center transition-all cursor-pointer ${
                          used
                            ? 'border-dashed border-[#E7E2D8] bg-[#F5F2EB] text-transparent opacity-35 cursor-default'
                            : `${s.pill} active:translate-y-0.5`
                        }`}
                      >
                        <span className="font-mono-code text-base font-bold">
                          {tile.part.type === 'prefix'
                            ? `${tile.part.text}-`
                            : tile.part.type === 'suffix'
                              ? `-${tile.part.text}`
                              : tile.part.text}
                        </span>
                        <span className="text-[11px] leading-tight opacity-85">
                          {tile.part.meaningZh}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ---- STEP TYPE: CONTEXT CLOZE ---- */}
            {currentStep.type === 'cloze' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#1C1917]">
                    聽音並填入正確單字
                  </h2>
                  <button
                    onClick={() => onSpeak(currentStep.word.word, `cl-${currentStep.word.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1.5 text-xs font-bold text-[#9A3412] cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    聽發音
                  </button>
                </div>

                <div className="rounded-3xl border border-[#E7E2D8] bg-white p-5 shadow-xs">
                  <p className="font-display text-lg leading-relaxed font-semibold text-[#1C1917] sm:text-xl">
                    {blankWordInSentence(currentStep.word.exampleEn, currentStep.word.word)}
                  </p>
                  <p className="mt-2 text-sm text-[#57534E]">{currentStep.word.exampleZh}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {currentStep.options.map((opt) => {
                    const picked = selectedId === opt.id
                    const isAns = opt.id === currentStep.word.id
                    let style =
                      'border-[#E7E2D8] border-b-4 bg-white text-[#1C1917] hover:bg-[#FAF8F4]'
                    if (status === 'idle' && picked) {
                      style = 'border-[#4F46E5] border-b-4 bg-[#EEF2FF] text-[#3730A3]'
                    } else if (status !== 'idle') {
                      if (isAns) style = 'border-[#059669] border-b-4 bg-[#ECFDF5] text-[#065F46]'
                      else if (picked) style = 'border-[#DC2626] border-b-4 bg-[#FEF2F2] text-[#991B1B]'
                      else style = 'border-[#F0ECE4] bg-[#FAF8F4] text-[#A8A29E] opacity-60'
                    }

                    return (
                      <button
                        key={opt.id}
                        disabled={status !== 'idle'}
                        onClick={() => {
                          soundFX.tap(soundEnabled)
                          setSelectedId(opt.id)
                        }}
                        className={`flex min-h-[60px] flex-col items-center justify-center rounded-2xl border px-3 py-2.5 text-center transition-all active:translate-y-0.5 cursor-pointer disabled:cursor-default ${style}`}
                      >
                        <span className="font-display text-base font-bold">{opt.word}</span>
                        <span className="font-mono-code text-[10px] opacity-65">{opt.ipa}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Sticky Action / Feedback Drawer (Signature Duolingo feel!) */}
      <footer
        className={`fixed inset-x-0 bottom-0 z-50 border-t px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] transition-colors ${
          status === 'correct'
            ? 'animate-slide-up border-[#A7F3D0] bg-[#ECFDF5]'
            : status === 'wrong'
              ? 'animate-slide-up border-[#FECACA] bg-[#FEF2F2]'
              : 'border-[#E7E2D8] bg-white'
        }`}
      >
        <div className="mx-auto max-w-2xl space-y-3">
          {/* Feedback Details when checked */}
          {status !== 'idle' && currentStep && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {status === 'correct' ? (
                    <CheckCircle2 className="h-6 w-6 text-[#059669]" />
                  ) : (
                    <XCircle className="h-6 w-6 text-[#DC2626]" />
                  )}
                  <span
                    className={`text-base font-extrabold ${
                      status === 'correct' ? 'text-[#065F46]' : 'text-[#991B1B]'
                    }`}
                  >
                    {status === 'correct'
                      ? '太棒了！+10 XP'
                      : currentStep.type === 'affix-choice'
                        ? `正確答案：${currentStep.affix.meaningZh}`
                        : currentStep.type === 'choice' ||
                            currentStep.type === 'builder' ||
                            currentStep.type === 'cloze'
                          ? `正解：${currentStep.word.word}（${currentStep.word.meaningZh}）`
                          : '差一點，待會再練一次！'}
                  </span>
                </div>

                {(currentStep.type === 'choice' ||
                  currentStep.type === 'builder' ||
                  currentStep.type === 'cloze') && (
                  <button
                    onClick={() => onSpeak(currentStep.word.word, `fb-${currentStep.word.id}`)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#44403C] shadow-2xs cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {(currentStep.type === 'choice' ||
                currentStep.type === 'builder' ||
                currentStep.type === 'cloze') && (
                <div className="space-y-1.5">
                  <MorphemeAnatomy morphemes={currentStep.word.morphemes} size="sm" />
                  <p className="text-xs font-medium text-[#44403C]">{currentStep.word.logic}</p>
                </div>
              )}

              {currentStep.type === 'affix-choice' && (
                <p className="text-xs font-medium text-[#44403C]">{currentStep.affix.nuance}</p>
              )}
            </div>
          )}

          {/* Primary CTA Button */}
          {currentStep?.type === 'intro-root' ? (
            <button
              onClick={handleAdvance}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[#9A3412] bg-[#EA580C] py-3.5 text-sm font-extrabold text-white transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer"
            >
              我記住了！開始互動挑戰
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : status === 'idle' ? (
            currentStep?.type === 'match-pairs' ? (
              <div className="py-2 text-center text-xs font-semibold text-[#78716C]">
                配對進度：{matchedKeys.length} / {currentStep.pairs.length} 組
              </div>
            ) : (
              <button
                disabled={!canCheck}
                onClick={handleCheckAnswer}
                className="w-full rounded-2xl border-b-4 border-[#047857] bg-[#059669] py-3.5 text-sm font-extrabold text-white transition-all active:translate-y-0.5 active:border-b-2 disabled:border-[#D6D3D1] disabled:bg-[#E7E2D8] disabled:text-[#A8A29E] cursor-pointer disabled:cursor-default"
              >
                檢查答案
              </button>
            )
          ) : (
            <button
              onClick={handleAdvance}
              className={`w-full rounded-2xl border-b-4 py-3.5 text-sm font-extrabold text-white transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer ${
                status === 'correct'
                  ? 'border-[#047857] bg-[#059669]'
                  : 'border-[#B91C1C] bg-[#DC2626]'
              }`}
            >
              {status === 'wrong' ? '記下來了，繼續' : '繼續下一題'}
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}
