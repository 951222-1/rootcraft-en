import { del, get, put } from '@vercel/blob'
import { createHash } from 'node:crypto'

export interface PushSubscriptionJSON {
  endpoint: string
  expirationTime?: number | null
  keys?: {
    p256dh?: string
    auth?: string
  }
}

export interface StoredPushRecord {
  subscription: PushSubscriptionJSON
  reminderHour: number // 0..23 in Asia/Taipei
  skipIfStudiedToday: boolean
  dailyStreak: number
  lastStudiedDate: string | null // YYYY-MM-DD
  lastNotifiedDate: string | null // YYYY-MM-DD
  updatedAt: string
}

function getBlobPath(endpoint: string): string {
  const hash = createHash('sha256').update(endpoint).digest('hex').slice(0, 32)
  return `push-subs/${hash}.json`
}

async function readStreamText(stream: ReadableStream<Uint8Array>): Promise<string> {
  return await new Response(stream).text()
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as {
      subscription?: PushSubscriptionJSON
      reminderHour?: number
      skipIfStudiedToday?: boolean
      dailyStreak?: number
      lastStudiedDate?: string | null
    }

    const subscription = body.subscription
    if (!subscription?.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
      return Response.json({ error: '缺少有效的推播訂閱資訊' }, { status: 400 })
    }

    const reminderHour =
      typeof body.reminderHour === 'number' && body.reminderHour >= 0 && body.reminderHour <= 23
        ? Math.floor(body.reminderHour)
        : 21

    const pathname = getBlobPath(subscription.endpoint)

    // Preserve lastNotifiedDate if already stored
    let existingNotifiedDate: string | null = null
    try {
      const existing = await get(pathname, { access: 'private', useCache: false })
      if (existing?.statusCode === 200 && existing.stream) {
        const parsed = JSON.parse(await readStreamText(existing.stream)) as Partial<StoredPushRecord>
        existingNotifiedDate = parsed.lastNotifiedDate ?? null
      }
    } catch {
      // No previous record
    }

    const record: StoredPushRecord = {
      subscription,
      reminderHour,
      skipIfStudiedToday: body.skipIfStudiedToday ?? true,
      dailyStreak: typeof body.dailyStreak === 'number' ? body.dailyStreak : 0,
      lastStudiedDate: body.lastStudiedDate ?? null,
      lastNotifiedDate: existingNotifiedDate,
      updatedAt: new Date().toISOString(),
    }

    await put(pathname, JSON.stringify(record), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
    })

    return Response.json({ ok: true, reminderHour })
  } catch (err) {
    console.error('[push-subscribe POST] error:', err)
    return Response.json({ error: '儲存推播訂閱失敗' }, { status: 500 })
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { endpoint?: string }
    if (!body.endpoint) {
      return Response.json({ error: '缺少 endpoint' }, { status: 400 })
    }
    const pathname = getBlobPath(body.endpoint)
    await del(pathname)
    return Response.json({ ok: true })
  } catch (err) {
    console.error('[push-subscribe DELETE] error:', err)
    return Response.json({ error: '取消訂閱失敗' }, { status: 500 })
  }
}
