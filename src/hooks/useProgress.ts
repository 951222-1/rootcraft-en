import { User } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ROOTS } from '../data/roots'
import { supabase } from '../lib/supabase'
import { GamificationStats, TTSAccent, TTSSpeed, UserProgress } from '../types'

const STORAGE_KEY = 'rootcraft-en-progress-v1'

export type SyncState = 'local' | 'syncing' | 'synced' | 'error'

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getYesterdayKey(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return getLocalDateKey(d)
}

export function getLearnerLevel(xp: number): {
  level: number
  title: string
  currentLevelXp: number
  nextLevelXp: number
} {
  const tiers = [
    { min: 0, title: '字根學徒' },
    { min: 100, title: '詞彙新星' },
    { min: 250, title: '積木拆解手' },
    { min: 500, title: '字根探險家' },
    { min: 900, title: '詞源工匠' },
    { min: 1400, title: '單字建築師' },
    { min: 2100, title: '語言大師' },
    { min: 3000, title: '字根宗師' },
  ]
  let idx = 0
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].min) idx = i
  }
  const currentMin = tiers[idx].min
  const nextMin = tiers[idx + 1]?.min ?? currentMin + 1000
  return {
    level: idx + 1,
    title: tiers[idx].title,
    currentLevelXp: xp - currentMin,
    nextLevelXp: nextMin - currentMin,
  }
}

const DEFAULT_GAMIFICATION: GamificationStats = {
  xp: 0,
  dailyGoalXp: 50,
  todayXp: 0,
  todayDate: getLocalDateKey(),
  dailyStreak: 0,
  lastStudyDate: null,
  completedLessons: 0,
  rootStars: {},
}

const DEFAULT_PROGRESS: UserProgress = {
  masteredWordIds: [],
  masteredRootIds: [],
  lastVisitedRootId: null,
  quizStats: {
    totalAnswered: 0,
    totalCorrect: 0,
    streak: 0,
    bestStreak: 0,
    weakWordIds: [],
  },
  gamification: DEFAULT_GAMIFICATION,
  settings: {
    accent: 'en-US',
    speed: 0.95,
    soundEnabled: true,
  },
}

function normalizeProgress(parsed?: Partial<UserProgress> | null): UserProgress {
  const today = getLocalDateKey()
  if (!parsed || typeof parsed !== 'object') {
    return {
      ...DEFAULT_PROGRESS,
      gamification: { ...DEFAULT_GAMIFICATION, todayDate: today },
    }
  }

  const rawGame = parsed.gamification ?? ({} as Partial<GamificationStats>)
  const sameDay = rawGame.todayDate === today
  const yesterday = getYesterdayKey()
  const streakStillAlive =
    rawGame.lastStudyDate === today || rawGame.lastStudyDate === yesterday

  return {
    masteredWordIds: Array.isArray(parsed.masteredWordIds) ? parsed.masteredWordIds : [],
    masteredRootIds: Array.isArray(parsed.masteredRootIds) ? parsed.masteredRootIds : [],
    lastVisitedRootId: parsed.lastVisitedRootId ?? null,
    quizStats: {
      ...DEFAULT_PROGRESS.quizStats,
      ...(parsed.quizStats ?? {}),
      weakWordIds: Array.isArray(parsed.quizStats?.weakWordIds)
        ? parsed.quizStats.weakWordIds
        : [],
    },
    gamification: {
      xp: typeof rawGame.xp === 'number' ? rawGame.xp : 0,
      dailyGoalXp: typeof rawGame.dailyGoalXp === 'number' ? rawGame.dailyGoalXp : 50,
      todayXp: sameDay && typeof rawGame.todayXp === 'number' ? rawGame.todayXp : 0,
      todayDate: today,
      dailyStreak:
        streakStillAlive && typeof rawGame.dailyStreak === 'number' ? rawGame.dailyStreak : 0,
      lastStudyDate: rawGame.lastStudyDate ?? null,
      completedLessons:
        typeof rawGame.completedLessons === 'number' ? rawGame.completedLessons : 0,
      rootStars:
        rawGame.rootStars && typeof rawGame.rootStars === 'object' ? rawGame.rootStars : {},
    },
    settings: {
      ...DEFAULT_PROGRESS.settings,
      ...(parsed.settings ?? {}),
      soundEnabled: parsed.settings?.soundEnabled ?? true,
    },
  }
}

function loadLocalProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return normalizeProgress(null)
    return normalizeProgress(JSON.parse(raw) as Partial<UserProgress>)
  } catch {
    return normalizeProgress(null)
  }
}

function mergeProgress(local: UserProgress, cloud: UserProgress): UserProgress {
  const masteredWordIds = Array.from(
    new Set([...local.masteredWordIds, ...cloud.masteredWordIds])
  )
  const masteredRootIds = Array.from(
    new Set([...local.masteredRootIds, ...cloud.masteredRootIds])
  )
  const mergedStars: Record<string, number> = { ...cloud.gamification.rootStars }
  for (const [k, v] of Object.entries(local.gamification.rootStars)) {
    mergedStars[k] = Math.max(mergedStars[k] ?? 0, v)
  }

  const useCloudStats = cloud.quizStats.totalAnswered >= local.quizStats.totalAnswered
  const baseStats = useCloudStats ? cloud.quizStats : local.quizStats

  return {
    masteredWordIds,
    masteredRootIds,
    lastVisitedRootId: local.lastVisitedRootId || cloud.lastVisitedRootId,
    quizStats: {
      totalAnswered: Math.max(local.quizStats.totalAnswered, cloud.quizStats.totalAnswered),
      totalCorrect: Math.max(local.quizStats.totalCorrect, cloud.quizStats.totalCorrect),
      streak: baseStats.streak,
      bestStreak: Math.max(local.quizStats.bestStreak, cloud.quizStats.bestStreak),
      weakWordIds: Array.from(
        new Set([...local.quizStats.weakWordIds, ...cloud.quizStats.weakWordIds])
      ),
    },
    gamification: {
      xp: Math.max(local.gamification.xp, cloud.gamification.xp),
      dailyGoalXp: local.gamification.dailyGoalXp,
      todayXp: Math.max(local.gamification.todayXp, cloud.gamification.todayXp),
      todayDate: getLocalDateKey(),
      dailyStreak: Math.max(local.gamification.dailyStreak, cloud.gamification.dailyStreak),
      lastStudyDate:
        local.gamification.lastStudyDate && cloud.gamification.lastStudyDate
          ? local.gamification.lastStudyDate > cloud.gamification.lastStudyDate
            ? local.gamification.lastStudyDate
            : cloud.gamification.lastStudyDate
          : local.gamification.lastStudyDate || cloud.gamification.lastStudyDate,
      completedLessons: Math.max(
        local.gamification.completedLessons,
        cloud.gamification.completedLessons
      ),
      rootStars: mergedStars,
    },
    settings: {
      ...cloud.settings,
      ...local.settings,
    },
  }
}

function applyXpGain(prev: GamificationStats, amount: number): GamificationStats {
  const today = getLocalDateKey()
  const yesterday = getYesterdayKey()
  const sameDay = prev.todayDate === today
  const baseTodayXp = sameDay ? prev.todayXp : 0

  let nextStreak = prev.dailyStreak
  if (prev.lastStudyDate !== today) {
    if (prev.lastStudyDate === yesterday) {
      nextStreak = prev.dailyStreak + 1
    } else {
      nextStreak = 1
    }
  }

  return {
    ...prev,
    xp: prev.xp + amount,
    todayXp: baseTodayXp + amount,
    todayDate: today,
    dailyStreak: Math.max(1, nextStreak),
    lastStudyDate: today,
  }
}

export function useProgress(user: User | null) {
  const [progress, setProgress] = useState<UserProgress>(loadLocalProgress)
  const [syncState, setSyncState] = useState<SyncState>('local')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const hydratedUserIdRef = useRef<string | null>(null)
  const progressRef = useRef<UserProgress>(progress)

  progressRef.current = progress

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
    } catch {
      // Ignore storage quota errors
    }
  }, [progress])

  const pushToCloud = useCallback(async (activeUser: User, data: UserProgress) => {
    if (!supabase) return
    setSyncState('syncing')
    const displayName =
      (activeUser.user_metadata?.display_name as string | undefined) ||
      (activeUser.user_metadata?.full_name as string | undefined) ||
      activeUser.email?.split('@')[0] ||
      '學習者'

    const { error } = await supabase.from('user_progress').upsert(
      {
        user_id: activeUser.id,
        display_name: displayName,
        progress: data,
        mastered_words_count: data.masteredWordIds.length,
        mastered_roots_count: data.masteredRootIds.length,
        best_streak: data.quizStats.bestStreak,
      },
      { onConflict: 'user_id' }
    )

    if (error) {
      setSyncState('error')
    } else {
      setSyncState('synced')
      setLastSyncedAt(
        new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })
      )
    }
  }, [])

  useEffect(() => {
    if (!user || !supabase) {
      hydratedUserIdRef.current = null
      setSyncState('local')
      return
    }
    if (hydratedUserIdRef.current === user.id) return

    let cancelled = false
    const hydrate = async () => {
      setSyncState('syncing')
      const { data, error } = await supabase!
        .from('user_progress')
        .select('progress, updated_at')
        .eq('user_id', user.id)
        .maybeSingle()

      if (cancelled) return
      if (error) {
        setSyncState('error')
        return
      }

      hydratedUserIdRef.current = user.id
      if (data?.progress) {
        const cloudProgress = normalizeProgress(data.progress as Partial<UserProgress>)
        const merged = mergeProgress(progressRef.current, cloudProgress)
        setProgress(merged)
        await pushToCloud(user, merged)
      } else {
        await pushToCloud(user, progressRef.current)
      }
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [user, pushToCloud])

  useEffect(() => {
    if (!user || !supabase || hydratedUserIdRef.current !== user.id) return
    const timer = window.setTimeout(() => {
      pushToCloud(user, progress)
    }, 800)
    return () => window.clearTimeout(timer)
  }, [progress, user, pushToCloud])

  const syncNow = useCallback(async () => {
    if (!user) return
    await pushToCloud(user, progressRef.current)
  }, [user, pushToCloud])

  const markVisitedRoot = useCallback((rootId: string) => {
    setProgress((prev) =>
      prev.lastVisitedRootId === rootId ? prev : { ...prev, lastVisitedRootId: rootId }
    )
  }, [])

  const toggleWordMastered = useCallback((wordId: string, rootId: string) => {
    setProgress((prev) => {
      const exists = prev.masteredWordIds.includes(wordId)
      const nextWords = exists
        ? prev.masteredWordIds.filter((id) => id !== wordId)
        : [...prev.masteredWordIds, wordId]

      const rootEntry = ROOTS.find((r) => r.id === rootId)
      let nextRoots = prev.masteredRootIds
      const nextStars = { ...prev.gamification.rootStars }

      if (rootEntry) {
        const allMastered = rootEntry.words.every((w) => nextWords.includes(w.id))
        if (allMastered && !nextRoots.includes(rootId)) {
          nextRoots = [...nextRoots, rootId]
          nextStars[rootId] = Math.max(nextStars[rootId] ?? 0, 1)
        } else if (!allMastered && exists && nextRoots.includes(rootId)) {
          nextRoots = nextRoots.filter((id) => id !== rootId)
        }
      }

      const nextGamification = exists
        ? { ...prev.gamification, rootStars: nextStars }
        : { ...applyXpGain(prev.gamification, 5), rootStars: nextStars }

      return {
        ...prev,
        masteredWordIds: nextWords,
        masteredRootIds: nextRoots,
        gamification: nextGamification,
      }
    })
  }, [])

  const toggleRootMastered = useCallback((rootId: string) => {
    setProgress((prev) => {
      const rootEntry = ROOTS.find((r) => r.id === rootId)
      const isMastered = prev.masteredRootIds.includes(rootId)
      const wordIds = rootEntry ? rootEntry.words.map((w) => w.id) : []

      if (isMastered) {
        return {
          ...prev,
          masteredRootIds: prev.masteredRootIds.filter((id) => id !== rootId),
          masteredWordIds: prev.masteredWordIds.filter((id) => !wordIds.includes(id)),
        }
      }

      const mergedWords = Array.from(new Set([...prev.masteredWordIds, ...wordIds]))
      const nextStars = {
        ...prev.gamification.rootStars,
        [rootId]: Math.max(prev.gamification.rootStars[rootId] ?? 0, 1),
      }
      return {
        ...prev,
        masteredRootIds: [...prev.masteredRootIds, rootId],
        masteredWordIds: mergedWords,
        gamification: {
          ...applyXpGain(prev.gamification, 15),
          rootStars: nextStars,
        },
      }
    })
  }, [])

  const recordQuizAnswer = useCallback((wordId: string, isCorrect: boolean) => {
    setProgress((prev) => {
      const nextStreak = isCorrect ? prev.quizStats.streak + 1 : 0
      const nextBest = Math.max(prev.quizStats.bestStreak, nextStreak)
      const weakSet = new Set(prev.quizStats.weakWordIds)
      if (isCorrect) {
        weakSet.delete(wordId)
      } else {
        weakSet.add(wordId)
      }

      return {
        ...prev,
        quizStats: {
          totalAnswered: prev.quizStats.totalAnswered + 1,
          totalCorrect: prev.quizStats.totalCorrect + (isCorrect ? 1 : 0),
          streak: nextStreak,
          bestStreak: nextBest,
          weakWordIds: Array.from(weakSet),
        },
        gamification: isCorrect
          ? applyXpGain(prev.gamification, 10)
          : prev.gamification,
      }
    })
  }, [])

  const completeLesson = useCallback(
    (rootId: string | null, bonusXp: number, masteredWordIdsInLesson: string[]) => {
      setProgress((prev) => {
        const mergedWords = Array.from(
          new Set([...prev.masteredWordIds, ...masteredWordIdsInLesson])
        )
        const nextStars = { ...prev.gamification.rootStars }
        let nextRoots = prev.masteredRootIds

        if (rootId) {
          const curStars = nextStars[rootId] ?? 0
          nextStars[rootId] = Math.min(3, curStars + 1)
          const rootEntry = ROOTS.find((r) => r.id === rootId)
          if (
            rootEntry &&
            rootEntry.words.every((w) => mergedWords.includes(w.id)) &&
            !nextRoots.includes(rootId)
          ) {
            nextRoots = [...nextRoots, rootId]
          }
        }

        const gained = applyXpGain(prev.gamification, bonusXp)
        return {
          ...prev,
          masteredWordIds: mergedWords,
          masteredRootIds: nextRoots,
          lastVisitedRootId: rootId ?? prev.lastVisitedRootId,
          gamification: {
            ...gained,
            completedLessons: gained.completedLessons + 1,
            rootStars: nextStars,
          },
        }
      })
    },
    []
  )

  const updateAccent = useCallback((accent: TTSAccent) => {
    setProgress((prev) => ({ ...prev, settings: { ...prev.settings, accent } }))
  }, [])

  const updateSpeed = useCallback((speed: TTSSpeed) => {
    setProgress((prev) => ({ ...prev, settings: { ...prev.settings, speed } }))
  }, [])

  const toggleSound = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
    }))
  }, [])

  const resetProgress = useCallback(() => {
    setProgress(normalizeProgress(null))
  }, [])

  const exportBackupCode = useCallback((): string => {
    const json = JSON.stringify(progressRef.current)
    return btoa(unescape(encodeURIComponent(json)))
  }, [])

  const importBackupCode = useCallback((code: string): boolean => {
    try {
      const json = decodeURIComponent(escape(atob(code.trim())))
      const parsed = normalizeProgress(JSON.parse(json) as Partial<UserProgress>)
      setProgress(parsed)
      return true
    } catch {
      return false
    }
  }, [])

  return {
    progress,
    syncState,
    lastSyncedAt,
    syncNow,
    markVisitedRoot,
    toggleWordMastered,
    toggleRootMastered,
    recordQuizAnswer,
    completeLesson,
    updateAccent,
    updateSpeed,
    toggleSound,
    resetProgress,
    exportBackupCode,
    importBackupCode,
  }
}
