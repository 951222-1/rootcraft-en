import {
  Bell,
  BellOff,
  BellRing,
  CalendarPlus,
  CheckCircle2,
  Send,
  Smartphone,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  downloadDailyCalendarReminder,
  getActivePushSubscription,
  isPushSupported,
  loadReminderPref,
  sendTestWebPush,
  subscribeWebPush,
  unsubscribeWebPush,
} from '../utils/notifications'

interface ReminderModalProps {
  open: boolean
  onClose: () => void
  dailyStreak: number
  lastStudiedDate: string | null
  onPushStateChange: (enabled: boolean) => void
}

const HOUR_PRESETS = [
  { hour: 8, label: '08:00', tag: '早晨通勤' },
  { hour: 12, label: '12:00', tag: '午休充電' },
  { hour: 19, label: '19:00', tag: '下班放鬆' },
  { hour: 20, label: '20:00', tag: '晚間複習' },
  { hour: 21, label: '21:00', tag: '黃金時段' },
  { hour: 22, label: '22:00', tag: '睡前闖關' },
  { hour: 23, label: '23:00', tag: '保衛連勝' },
]

export function ReminderModal({
  open,
  onClose,
  dailyStreak,
  lastStudiedDate,
  onPushStateChange,
}: ReminderModalProps) {
  const [reminderHour, setReminderHour] = useState(() => loadReminderPref().reminderHour)
  const [skipIfStudiedToday, setSkipIfStudiedToday] = useState(
    () => loadReminderPref().skipIfStudiedToday
  )
  const [subscribed, setSubscribed] = useState(() => loadReminderPref().enabled)
  const [busy, setBusy] = useState(false)
  const [testing, setTesting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const supported = isPushSupported()

  useEffect(() => {
    if (!open) return
    setStatusMsg(null)
    getActivePushSubscription().then((sub) => {
      const active = Boolean(sub)
      setSubscribed(active)
      onPushStateChange(active)
    })
  }, [open, onPushStateChange])

  if (!open) return null

  const handleEnableOrUpdate = async () => {
    setBusy(true)
    setStatusMsg(null)
    const res = await subscribeWebPush({
      reminderHour,
      skipIfStudiedToday,
      dailyStreak,
      lastStudiedDate,
    })
    setBusy(false)
    if (res.ok) {
      setSubscribed(true)
      onPushStateChange(true)
      setStatusMsg({
        type: 'ok',
        text: `設定完成！每天 ${String(reminderHour).padStart(2, '0')}:00（台灣時間）會自動推播提醒你。`,
      })
    } else {
      setStatusMsg({
        type: 'err',
        text: res.error || '開啟推播失敗，請再試一次。',
      })
    }
  }

  const handleDisable = async () => {
    setBusy(true)
    setStatusMsg(null)
    await unsubscribeWebPush()
    setBusy(false)
    setSubscribed(false)
    onPushStateChange(false)
    setStatusMsg({ type: 'ok', text: '已關閉這支手機的背景推播通知。' })
  }

  const handleSendTest = async () => {
    setTesting(true)
    setStatusMsg(null)
    const res = await sendTestWebPush(dailyStreak)
    setTesting(false)
    if (res.ok) {
      setStatusMsg({
        type: 'ok',
        text: '測試推播已送出！幾秒內你的手機通知欄就會跳出通知。',
      })
    } else {
      setStatusMsg({
        type: 'err',
        text: res.error || '發送測試推播失敗。',
      })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="animate-pop-in relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-[#E7E2D8] bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                subscribed
                  ? 'bg-[#ECFDF5] text-[#059669]'
                  : 'bg-[#FFF7ED] text-[#EA580C]'
              }`}
            >
              {subscribed ? <BellRing className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1917]">每日連勝推播提醒</h2>
              <p className="text-[11px] text-[#78716C]">
                {subscribed
                  ? `背景推播已啟用 · 每天 ${String(reminderHour).padStart(2, '0')}:00`
                  : '像多鄰國一樣，關掉網頁也會準時提醒你'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="關閉提醒設定"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F4] text-[#57534E] hover:bg-[#F5F2EB] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hour Picker */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#44403C]">選擇每天提醒時間（台灣時間）</div>
          <div className="grid grid-cols-4 gap-2">
            {HOUR_PRESETS.map((item) => {
              const active = reminderHour === item.hour
              return (
                <button
                  key={item.hour}
                  type="button"
                  onClick={() => setReminderHour(item.hour)}
                  className={`flex flex-col items-center rounded-xl border py-2 transition-all cursor-pointer ${
                    active
                      ? 'border-[#EA580C] bg-[#FFF7ED] text-[#9A3412] ring-1 ring-[#FDBA74]'
                      : 'border-[#E7E2D8] bg-[#FAF8F4] text-[#57534E] hover:bg-[#F5F2EB]'
                  }`}
                >
                  <span className="font-mono-code text-sm font-extrabold">{item.label}</span>
                  <span className="text-[10px] opacity-80">{item.tag}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Smart Skip Toggle */}
        <label className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] px-3.5 py-3 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-[#1C1917]">今天已經學過就不打擾我</div>
            <div className="text-[11px] text-[#78716C]">
              若當天還沒闖關才跳出「🔥 連勝保衛戰」推播
            </div>
          </div>
          <input
            type="checkbox"
            checked={skipIfStudiedToday}
            onChange={(e) => setSkipIfStudiedToday(e.target.checked)}
            className="h-5 w-5 accent-[#059669] cursor-pointer"
          />
        </label>

        {/* Feedback banner */}
        {statusMsg && (
          <div
            className={`mt-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold ${
              statusMsg.type === 'ok'
                ? 'bg-[#ECFDF5] text-[#065F46]'
                : 'bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Primary Web Push Controls */}
        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            disabled={busy || !supported}
            onClick={handleEnableOrUpdate}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[#047857] bg-[#059669] py-3.5 text-sm font-extrabold text-white transition-all active:translate-y-0.5 active:border-b-2 disabled:opacity-50 cursor-pointer"
          >
            {subscribed ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {busy ? '更新中...' : '儲存新的推播時間設定'}
              </>
            ) : (
              <>
                <BellRing className="h-4 w-4" />
                {busy ? '開啟中...' : '開啟手機背景推播通知'}
              </>
            )}
          </button>

          {subscribed && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={testing}
                onClick={handleSendTest}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] py-2.5 text-xs font-bold text-[#9A3412] hover:bg-[#FFEDD5] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {testing ? '發送中...' : '發送測試推播'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDisable}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-white py-2.5 text-xs font-semibold text-[#57534E] hover:bg-[#FAF8F4] cursor-pointer"
              >
                <BellOff className="h-3.5 w-3.5" />
                關閉背景推播
              </button>
            </div>
          )}
        </div>

        {/* Backup: Calendar ICS Reminder */}
        <div className="mt-5 border-t border-[#F0ECE4] pt-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#1C1917]">雙重保險：手機系統行事曆提醒</div>
              <p className="mt-0.5 text-[11px] text-[#78716C]">
                匯入每日重複行程（含開啟網址），離線也 100% 準時響
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadDailyCalendarReminder(reminderHour)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] px-3 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#F5F2EB] cursor-pointer"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-[#C2410C]" />
              加入行事曆
            </button>
          </div>
        </div>

        {/* Android Tip */}
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-[#FAF8F4] p-3 text-[11px] leading-relaxed text-[#57534E]">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" />
          <span>
            <strong>Android 手機小建議：</strong>在 Chrome 點右上角「<strong>安裝應用程式</strong>」加到桌面後，通知樣式和啟動速度會更像原生 App！（背景排程會於每小時整點前後約 15 分鐘內送達）
          </span>
        </div>
      </div>
    </div>
  )
}
