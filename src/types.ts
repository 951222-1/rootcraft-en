export type MorphemeType = 'prefix' | 'root' | 'suffix'

export interface MorphemePart {
  text: string
  type: MorphemeType
  meaningZh: string
}

export interface DerivedWord {
  id: string
  word: string
  ipa: string
  pos: string
  meaningZh: string
  morphemes: MorphemePart[]
  logic: string
  exampleEn: string
  exampleZh: string
}

export type UnitId = 'unit-1' | 'unit-2' | 'unit-3' | 'unit-4'

export interface UnitInfo {
  id: UnitId
  level: number
  title: string
  subtitle: string
  description: string
  accent: string
}

export interface RootEntry {
  id: string
  unitId: UnitId
  root: string
  variants: string[]
  origin: '拉丁語' | '希臘語'
  originWord: string
  meaningZh: string
  meaningEn: string
  memoryHook: string
  summary: string
  words: DerivedWord[]
}

export interface AffixEntry {
  id: string
  affix: string
  type: 'prefix' | 'suffix'
  meaningZh: string
  nuance: string
  examples: { word: string; breakdown: string; meaningZh: string }[]
}

export type TTSAccent = 'en-US' | 'en-GB'
export type TTSSpeed = 0.75 | 0.95 | 1.1

export interface QuizStats {
  totalAnswered: number
  totalCorrect: number
  streak: number
  bestStreak: number
  weakWordIds: string[]
}

export interface UserProgress {
  masteredWordIds: string[]
  masteredRootIds: string[]
  lastVisitedRootId: string | null
  quizStats: QuizStats
  settings: {
    accent: TTSAccent
    speed: TTSSpeed
  }
}

export type ActiveTab = 'learn' | 'quiz' | 'affixes'
