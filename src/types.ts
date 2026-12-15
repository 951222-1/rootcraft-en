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

export type UnitId =
  | 'unit-1'
  | 'unit-2'
  | 'unit-3'
  | 'unit-4'
  | 'unit-5'
  | 'unit-6'
  | 'unit-7'
  | 'unit-8'

export interface UnitInfo {
  id: UnitId
  level: number
  title: string
  subtitle: string
  description: string
  accent: string
  bgTint: string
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

export type AffixCategory =
  | '方向與位置'
  | '否定與反轉'
  | '程度、時間與數量'
  | '名詞字尾'
  | '形容詞字尾'
  | '動詞與副詞字尾'

export interface AffixEntry {
  id: string
  affix: string
  type: 'prefix' | 'suffix'
  category: AffixCategory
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

export interface GamificationStats {
  xp: number
  dailyGoalXp: number
  todayXp: number
  todayDate: string // YYYY-MM-DD
  dailyStreak: number
  lastStudyDate: string | null // YYYY-MM-DD
  completedLessons: number
  rootStars: Record<string, number> // 0..3 crowns/stars per root
}

export interface UserProgress {
  masteredWordIds: string[]
  masteredRootIds: string[]
  lastVisitedRootId: string | null
  quizStats: QuizStats
  gamification: GamificationStats
  settings: {
    accent: TTSAccent
    speed: TTSSpeed
    soundEnabled: boolean
  }
}

export type ActiveTab = 'learn' | 'quiz' | 'affixes'
