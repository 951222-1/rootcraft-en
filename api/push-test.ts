import * as webpush from 'web-push'

interface PushSubscriptionJSON {
  endpoint: string
  expirationTime?: number | null
  keys?: {
    p256dh?: string
    auth?: string
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const publicKey = process.env.VAPID_PUBLIC_KEY
    const privateKey = process.env.VAPID_PRIVATE_KEY
    const subject = process.env.VAPID_SUBJECT || 'mailto:rootcraft@example.com'

    if (!publicKey || !privateKey) {
      return Response.json({ error: '伺服器尚未設定 VAPID 金鑰' }, { status: 500 })
    }

    const body = (await request.json()) as {
      subscription?: PushSubscriptionJSON
      dailyStreak?: number
    }

    if (!body.subscription?.endpoint || !body.subscription.keys?.p256dh || !body.subscription.keys?.auth) {
      return Response.json({ error: '缺少推播訂閱資訊' }, { status: 400 })
    }

    webpush.setVapidDetails(subject, publicKey, privateKey)

    const streak = typeof body.dailyStreak === 'number' ? body.dailyStreak : 0
    const payload = JSON.stringify({
      title: '🎉 RootCraft 推播測試成功！',
      body:
        streak > 0
          ? `太棒了！目前連勝 ${streak} 天，之後每天設定時間都會準時提醒你保住火焰！`
          : '太棒了！之後每天到了設定時間，就算關閉網頁也會收到字根闖關提醒！',
      url: '/',
      tag: 'rootcraft-test',
    })

    await webpush.sendNotification(
      {
        endpoint: body.subscription.endpoint,
        keys: {
          p256dh: body.subscription.keys.p256dh,
          auth: body.subscription.keys.auth,
        },
      },
      payload
    )

    return Response.json({ ok: true })
  } catch (err) {
    console.error('[push-test POST] error:', err)
    return Response.json({ error: '發送測試推播失敗，請重新開啟推播權限再試一次。' }, { status: 500 })
  }
}
