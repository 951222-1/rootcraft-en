import { User } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ROOTS } from '../data/roots'
import { supabase } from '../lib/supabase'
import { TTSAccent, TTSSpeed, UserProgress } from '../types'

const STORAGE_KEY = 'rootcraft-en-progress-v1'

export type SyncState = 'local' | 'syncing' | 'synced' | 'error'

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
  settings: {
    accent: 'en-US',
    speed: 0.95,
  },
}

function normalizeProgress(parsed?: Partial<UserProgress> | null): UserProgress {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_PROGRESS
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
    settings: {
      ...DEFAULT_PROGRESS.settings,
      ...(parsed.settings ?? {}),
    },
  }
}

function loadLocalProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PROGRESS
    return normalizeProgress(JSON.parse(raw) as Partial<UserProgress>)
  } catch {
    return DEFAULT_PROGRESS
  }
}

function mergeProgress(local: UserProgress, cloud: UserProgress): UserProgress {
  const masteredWordIds = Array.from(
    new Set([...local.masteredWordIds, ...cloud.masteredWordIds])
  )
  const masteredRootIds = Array.from(
    new Set([...local.masteredRootIds, ...cloud.masteredRootIds])
  )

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
    settings: {
      ...cloud.settings,
      ...local.settings,
    },
  }
}

export function useProgress(user: User | null) {
  const [progress, setProgress] = useState<UserProgress>(loadLocalProgress)
  const [syncState, setSyncState] = useState<SyncState>('local')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const hydratedUserIdRef = useRef<string | null>(null)
  const progressRef = useRef<UserProgress>(progress)

  progressRef.current = progress

  // Always persist locally immediately (offline-first)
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
      setLastSyncedAt(new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }))
    }
  }, [])

  // Hydrate & merge when user logs in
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

  // Debounced auto-save to cloud when progress changes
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
      if (rootEntry) {
        const allMastered = rootEntry.words.every((w) => nextWords.includes(w.id))
        if (allMastered && !nextRoots.includes(rootId)) {
          nextRoots = [...nextRoots, rootId]
        } else if (!allMastered && exists && nextRoots.includes(rootId)) {
          nextRoots = nextRoots.filter((id) => id !== rootId)
        }
      }

      return {
        ...prev,
        masteredWordIds: nextWords,
        masteredRootIds: nextRoots,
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
      return {
        ...prev,
        masteredRootIds: [...prev.masteredRootIds, rootId],
        masteredWordIds: mergedWords,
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
      }
    })
  }, [])

  const updateAccent = useCallback((accent: TTSAccent) => {
    setProgress((prev) => ({ ...prev, settings: { ...prev.settings, accent } }))
  }, [])

  const updateSpeed = useCallback((speed: TTSSpeed) => {
    setProgress((prev) => ({ ...prev, settings: { ...prev.settings, speed } }))
  }, [])

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS)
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
    updateAccent,
    updateSpeed,
    resetProgress,
    exportBackupCode,
    importBackupCode,
  }
}
