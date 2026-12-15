import { useEffect, useState } from 'react'
import { AffixSheetView } from './components/AffixSheetView'
import { AuthModal } from './components/AuthModal'
import { Header } from './components/Header'
import { LearningPathView } from './components/LearningPathView'
import { LessonModeConfig, LessonPlayer } from './components/LessonPlayer'
import { MobileBottomNav } from './components/MobileBottomNav'
import { QuizView } from './components/QuizView'
import { ReminderModal } from './components/ReminderModal'
import { RootDetailView } from './components/RootDetailView'
import { ROOTS } from './data/roots'
import { useAuth } from './hooks/useAuth'
import { useProgress } from './hooks/useProgress'
import { useSpeech } from './hooks/useSpeech'
import { ActiveTab } from './types'
import {
  getActivePushSubscription,
  loadReminderPref,
  syncPushProgressSilently,
} from './utils/notifications'

export default function App() {
  const {
    user,
    isCloudConfigured,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  } = useAuth()

  const {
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
  } = useProgress(user)

  const { speak, speakingId } = useSpeech(progress.settings.accent, progress.settings.speed)

  const [activeTab, setActiveTab] = useState<ActiveTab>('learn')
  const [selectedRootId, setSelectedRootId] = useState<string | null>(null)
  const [quizRootFilter, setQuizRootFilter] = useState<string | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [reminderModalOpen, setReminderModalOpen] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(() => loadReminderPref().enabled)
  const [activeLesson, setActiveLesson] = useState<LessonModeConfig | null>(null)

  // Check active browser push subscription on mount
  useEffect(() => {
    getActivePushSubscription().then((sub) => {
      setPushEnabled(Boolean(sub))
    })
  }, [])

  // Keep push server aware of today's streak/study status so smart skip works accurately
  useEffect(() => {
    if (!pushEnabled) return
    syncPushProgressSilently(
      progress.gamification.dailyStreak,
      progress.gamification.lastStudyDate
    )
  }, [pushEnabled, progress.gamification.dailyStreak, progress.gamification.lastStudyDate])

  const selectedRoot = selectedRootId
    ? ROOTS.find((r) => r.id === selectedRootId) ?? null
    : null

  const handleOpenRoot = (rootId: string) => {
    markVisitedRoot(rootId)
    setSelectedRootId(rootId)
    setActiveTab('learn')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab)
    if (tab === 'learn') {
      setSelectedRootId(null)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleStartRootLesson = (rootId: string) => {
    markVisitedRoot(rootId)
    setActiveLesson({ kind: 'root', rootId })
  }

  const handleStartDailyReview = () => {
    setActiveLesson({
      kind: 'daily-review',
      weakWordIds: progress.quizStats.weakWordIds,
      masteredWordIds: progress.masteredWordIds,
    })
  }

  const handleStartAffixDrill = () => {
    setActiveLesson({ kind: 'affix-drill' })
  }

  return (
    <div className="min-h-dvh bg-[#FAF8F4] text-[#1C1917]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        accent={progress.settings.accent}
        speed={progress.settings.speed}
        soundEnabled={progress.settings.soundEnabled}
        onChangeAccent={updateAccent}
        onChangeSpeed={updateSpeed}
        onToggleSound={toggleSound}
        onResetProgress={resetProgress}
        xp={progress.gamification.xp}
        dailyStreak={progress.gamification.dailyStreak}
        user={user}
        syncState={syncState}
        pushEnabled={pushEnabled}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        onOpenReminderModal={() => setReminderModalOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-7 md:pb-12">
        {activeTab === 'learn' &&
          (selectedRoot ? (
            <RootDetailView
              root={selectedRoot}
              masteredWordIds={progress.masteredWordIds}
              isRootMastered={progress.masteredRootIds.includes(selectedRoot.id)}
              speakingId={speakingId}
              onBack={() => setSelectedRootId(null)}
              onSelectRoot={handleOpenRoot}
              onToggleWord={toggleWordMastered}
              onToggleRoot={toggleRootMastered}
              onSpeak={speak}
              onQuizThisRoot={handleStartRootLesson}
            />
          ) : (
            <LearningPathView
              progress={progress}
              pushEnabled={pushEnabled}
              onStartRootLesson={handleStartRootLesson}
              onStartDailyReview={handleStartDailyReview}
              onOpenRootDetail={handleOpenRoot}
              onOpenReminderModal={() => setReminderModalOpen(true)}
              onSpeak={speak}
            />
          ))}

        {activeTab === 'quiz' && (
          <QuizView
            progress={progress}
            initialRootFilter={quizRootFilter}
            onClearRootFilter={() => setQuizRootFilter(null)}
            onRecordAnswer={recordQuizAnswer}
            onSpeak={speak}
            onOpenRoot={handleOpenRoot}
          />
        )}

        {activeTab === 'affixes' && (
          <AffixSheetView
            onSpeak={speak}
            speakingId={speakingId}
            onStartAffixDrill={handleStartAffixDrill}
          />
        )}
      </main>

      <footer className="hidden border-t border-[#E7E2D8] py-6 text-center text-xs text-[#A8A29E] md:block">
        RootCraft 字根學堂 · 40 大核心字根 · 183 高頻單字 · 50 字首字尾互動闖關平台
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        isSignedIn={Boolean(user)}
        syncState={syncState}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        isCloudConfigured={isCloudConfigured}
        syncState={syncState}
        lastSyncedAt={lastSyncedAt}
        progress={progress}
        onSignInGoogle={signInWithGoogle}
        onSignInEmail={signInWithEmail}
        onSignUpEmail={signUpWithEmail}
        onSignOut={signOut}
        onSyncNow={syncNow}
        onExportBackup={exportBackupCode}
        onImportBackup={importBackupCode}
      />

      <ReminderModal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        dailyStreak={progress.gamification.dailyStreak}
        lastStudiedDate={progress.gamification.lastStudyDate}
        onPushStateChange={setPushEnabled}
      />

      {activeLesson && (
        <LessonPlayer
          config={activeLesson}
          soundEnabled={progress.settings.soundEnabled}
          currentStreakDays={progress.gamification.dailyStreak}
          currentStarsForRoot={
            activeLesson.kind === 'root'
              ? progress.gamification.rootStars[activeLesson.rootId] ?? 0
              : 0
          }
          onSpeak={speak}
          onRecordAnswer={recordQuizAnswer}
          onCompleteLesson={completeLesson}
          onExit={() => setActiveLesson(null)}
          onOpenRootDetail={(rootId) => {
            setActiveLesson(null)
            handleOpenRoot(rootId)
          }}
        />
      )}
    </div>
  )
}
