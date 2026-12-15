import { del, get, list, put } from '@vercel/blob'
import { handleSchedule } from '@vercel/schedules'
import * as webpush from 'web-push'

interface StoredPushRecord {
  subscription: {
    endpoint: string
    keys: {
      p256dh: string
      auth: string
    }
  }
  reminderHour: number
  skipIfStudiedToday: boolean
  dailyStreak: number
  lastStudiedDate: string | null
  lastNotifiedDate: string | null
  updatedAt: string
}

function getTaipeiNow(date = new Date()): { dateKey: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '00'
  const hour = parseInt(getPart('hour'), 10) % 24
  const dateKey = `${getPart('year')}-${getPart('month')}-${getPart('day')}`
  return { dateKey, hour }
}

export const POST = handleSchedule(async (metadata) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT || 'mailto:rootcraft@example.com'

  if (!publicKey || !privateKey) {
    console.error('[push-dispatch] Missing VAPID keys')
    return
  }

  webpush.setVapidDetails(subject, publicKey, privateKey)

  const { dateKey: todayKey, hour: currentHour } = getTaipeiNow()
  console.log(
    `[push-dispatch] run=${metadata.executionId} taipei=${todayKey} hour=${currentHour}`
  )

  const { blobs } = await list({ prefix: 'push-subs/' })
  let sentCount = 0
  let skippedCount = 0
  let removedCount = 0

  for (const blob of blobs) {
    try {
      const res = await get(blob.pathname, { access: 'private', useCache: false })
      if (!res || res.statusCode !== 200 || !res.stream) continue

      const record = JSON.parse(await new Response(res.stream).text()) as StoredPushRecord

      // Only notify if it matches user's chosen hour and hasn't notified today yet
      if (record.reminderHour !== currentHour || record.lastNotifiedDate === todayKey) {
        skippedCount++
        continue
      }

      // Skip if user already studied today and enabled smart skip
      if (record.skipIfStudiedToday && record.lastStudiedDate === todayKey) {
        skippedCount++
        continue
      }

      const payload = JSON.stringify({
        title:
          record.dailyStreak > 0
            ? `🔥 連勝保衛戰！已連續 ${record.dailyStreak} 天`
            : '🧩 今天來拼幾個英文字根吧！',
        body:
          record.dailyStreak > 0
            ? '別讓連勝火焰熄滅！花 3 分鐘在 RootCraft 闖一關，輕鬆保住紀錄！'
            : '只要 3 分鐘玩一關 RootCraft 字根學堂，用積木一次記住 5 個單字！',
        url: '/',
        tag: `rootcraft-daily-${todayKey}`,
      })

      try {
        await webpush.sendNotification(record.subscription, payload)
        sentCount++

        const updated: StoredPushRecord = {
          ...record,
          lastNotifiedDate: todayKey,
          updatedAt: new Date().toISOString(),
        }
        await put(blob.pathname, JSON.stringify(updated), {
          access: 'private',
          allowOverwrite: true,
          addRandomSuffix: false,
          contentType: 'application/json',
        })
      } catch (pushErr: unknown) {
        const statusCode = (pushErr as { statusCode?: number })?.statusCode
        if (statusCode === 404 || statusCode === 410) {
          await del(blob.pathname)
          removedCount++
        } else {
          console.error('[push-dispatch] send failed for', blob.pathname, pushErr)
        }
      }
    } catch (itemErr) {
      console.error('[push-dispatch] item error:', blob.pathname, itemErr)
    }
  }

  console.log(
    `[push-dispatch] done sent=${sentCount} skipped=${skippedCount} removed=${removedCount}`
  )
})
