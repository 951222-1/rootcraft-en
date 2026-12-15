import { useState } from 'react'
import { AffixSheetView } from './components/AffixSheetView'
import { AuthModal } from './components/AuthModal'
import { Header } from './components/Header'
import { MobileBottomNav } from './components/MobileBottomNav'
import { QuizView } from './components/QuizView'
import { RootDetailView } from './components/RootDetailView'
import { RootListView } from './components/RootListView'
import { ALL_WORDS, ROOTS } from './data/roots'
import { useAuth } from './hooks/useAuth'
import { useProgress } from './hooks/useProgress'
import { useSpeech } from './hooks/useSpeech'
import { ActiveTab } from './types'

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
    updateAccent,
    updateSpeed,
    resetProgress,
    exportBackupCode,
    importBackupCode,
  } = useProgress(user)

  const { speak, speakingId } = useSpeech(progress.settings.accent, progress.settings.speed)

  const [activeTab, setActiveTab] = useState<ActiveTab>('learn')
  const [selectedRootId, setSelectedRootId] = useState<string | null>(null)
  const [quizRootFilter, setQuizRootFilter] = useState<string | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)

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

  const handleQuizRoot = (rootId: string) => {
    setQuizRootFilter(rootId)
    setActiveTab('quiz')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-dvh bg-[#FAF8F4] text-[#1C1917]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        accent={progress.settings.accent}
        speed={progress.settings.speed}
        onChangeAccent={updateAccent}
        onChangeSpeed={updateSpeed}
        onResetProgress={resetProgress}
        masteredWordsCount={progress.masteredWordIds.length}
        totalWordsCount={ALL_WORDS.length}
        user={user}
        syncState={syncState}
        onOpenAuthModal={() => setAuthModalOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-8 md:pb-12">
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
              onQuizThisRoot={handleQuizRoot}
            />
          ) : (
            <RootListView
              progress={progress}
              onSelectRoot={handleOpenRoot}
              onStartQuickQuiz={() => {
                setQuizRootFilter(null)
                setActiveTab('quiz')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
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
          <AffixSheetView onSpeak={speak} speakingId={speakingId} />
        )}
      </main>

      <footer className="hidden border-t border-[#E7E2D8] py-6 text-center text-xs text-[#A8A29E] md:block">
        RootCraft 字根學堂 · 支援手機 PWA 與雲端跨裝置同步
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
    </div>
  )
}
