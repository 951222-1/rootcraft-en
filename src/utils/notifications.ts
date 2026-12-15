const FALLBACK_VAPID_PUBLIC_KEY =
  'BNJgd1yYXZ0KHlHBfhl6DIgz_jGcXIZcpZVBIMUTT3dbpU0nWN22vM9_P5Lh0xHcsYucMQ1IFTogm0ah6pt7Kvs'

const REMINDER_PREF_KEY = 'rootcraft-reminder-pref-v1'

export interface ReminderPref {
  enabled: boolean
  reminderHour: number
  skipIfStudiedToday: boolean
}

export function loadReminderPref(): ReminderPref {
  try {
    const raw = localStorage.getItem(REMINDER_PREF_KEY)
    if (!raw) return { enabled: false, reminderHour: 21, skipIfStudiedToday: true }
    const parsed = JSON.parse(raw) as Partial<ReminderPref>
    return {
      enabled: Boolean(parsed.enabled),
      reminderHour: typeof parsed.reminderHour === 'number' ? parsed.reminderHour : 21,
      skipIfStudiedToday: parsed.skipIfStudiedToday ?? true,
    }
  } catch {
    return { enabled: false, reminderHour: 21, skipIfStudiedToday: true }
  }
}

export function saveReminderPref(pref: ReminderPref) {
  try {
    localStorage.setItem(REMINDER_PREF_KEY, JSON.stringify(pref))
  } catch {
    // ignore
  }
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    return reg
  } catch (err) {
    console.warn('Service Worker registration failed:', err)
    return null
  }
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null
  try {
    const reg = await navigator.serviceWorker.ready
    return await reg.pushManager.getSubscription()
  } catch {
    return null
  }
}

export async function subscribeWebPush(options: {
  reminderHour: number
  skipIfStudiedToday: boolean
  dailyStreak: number
  lastStudiedDate: string | null
}): Promise<{ ok: boolean; error?: string }> {
  if (!isPushSupported()) {
    return {
      ok: false,
      error: '此瀏覽器不支援背景推播。請用 Android Chrome 開啟，或使用下方「加入手機行事曆提醒」。',
    }
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      return {
        ok: false,
        error: '你尚未允許通知權限，請到瀏覽器網址列旁的網站設定開啟「通知」。',
      }
    }

    const reg = (await registerServiceWorker()) || (await navigator.serviceWorker.ready)
    let sub = await reg.pushManager.getSubscription()

    const vapidKey =
      (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() ||
      FALLBACK_VAPID_PUBLIC_KEY

    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      })
    }

    const res = await fetch('/api/push-subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        reminderHour: options.reminderHour,
        skipIfStudiedToday: options.skipIfStudiedToday,
        dailyStreak: options.dailyStreak,
        lastStudiedDate: options.lastStudiedDate,
      }),
    })

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      return {
        ok: false,
        error: data.error || '無法連線推播伺服器（本機預覽不含背景 API，請用正式網址測試）。',
      }
    }

    saveReminderPref({
      enabled: true,
      reminderHour: options.reminderHour,
      skipIfStudiedToday: options.skipIfStudiedToday,
    })

    return { ok: true }
  } catch (err) {
    console.error('subscribeWebPush error:', err)
    return {
      ok: false,
      error: '訂閱推播時發生錯誤，請確認網路連線後再試一次。',
    }
  }
}

export async function unsubscribeWebPush(): Promise<{ ok: boolean }> {
  try {
    const sub = await getActivePushSubscription()
    if (sub) {
      await fetch('/api/push-subscribe', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {})
      await sub.unsubscribe()
    }
    const prev = loadReminderPref()
    saveReminderPref({ ...prev, enabled: false })
    return { ok: true }
  } catch {
    return { ok: false }
  }
}

export async function sendTestWebPush(
  dailyStreak: number
): Promise<{ ok: boolean; error?: string }> {
  try {
    const sub = await getActivePushSubscription()
    if (!sub) {
      return { ok: false, error: '請先點擊上方按鈕開啟推播通知。' }
    }
    const res = await fetch('/api/push-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), dailyStreak }),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      return { ok: false, error: data.error || '發送測試推播失敗。' }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: '無法連線推播伺服器，請在正式網址上測試。' }
  }
}

export async function syncPushProgressSilently(
  dailyStreak: number,
  lastStudiedDate: string | null
) {
  const pref = loadReminderPref()
  if (!pref.enabled) return
  try {
    const sub = await getActivePushSubscription()
    if (!sub) return
    await fetch('/api/push-subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        reminderHour: pref.reminderHour,
        skipIfStudiedToday: pref.skipIfStudiedToday,
        dailyStreak,
        lastStudiedDate,
      }),
    })
  } catch {
    // Ignore background sync failures silently
  }
}

export function downloadDailyCalendarReminder(hour: number) {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const hh = String(hour).padStart(2, '0')
  const endHh = String((hour + 1) % 24).padStart(2, '0')
  const appUrl = window.location.origin

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RootCraft//Daily Word Roots Reminder//ZH',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:rootcraft-daily-${y}${m}${d}@rootcraft-en.vercel.app`,
    `DTSTAMP:${y}${m}${d}T000000Z`,
    `DTSTART;TZID=Asia/Taipei:${y}${m}${d}T${hh}0000`,
    `DTEND;TZID=Asia/Taipei:${y}${m}${d}T${endHh}0000`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:🔥 RootCraft 字根學堂 · 每日 5 分鐘闖關',
    `DESCRIPTION:保住你的連勝火焰！點擊直接開始今天的一關：${appUrl}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:該來玩 RootCraft 英文字根闖關囉！',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `rootcraft-daily-${hh}00.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
