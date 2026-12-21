import { NextRequest, NextResponse } from 'next/server'
import { FieldValue } from 'firebase-admin/firestore'
import { getAdminAuth, getAdminFirestore } from '@/lib/firebaseAdmin'
import { decodeSessionCookieToken } from '@/lib/sessionCookieCodec'
import { rateLimitCheck, rateLimitResponse } from '@/lib/rateLimit'
import { parseUA } from '@/lib/ua'

// פער זמן שמעליו פעימת לב נחשבת לביקור חדש (ולא המשך של הקיים).
const SESSION_GAP_MS = 10 * 60 * 1000
// רובוטים של מנועי חיפוש מריצים JavaScript ושולחים פעימות — לא סופרים אותם כמבקרים.
const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|python-requests|curl|wget/i

// POST /api/presence — פעימת לב לנוכחות בזמן אמת. ציבורי (אנונימי לפי מזהה מכשיר),
// משתמש מחובר מסומן "מאומת". נכתב בשרת (Admin SDK).
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon'
  if (BOT_UA.test(req.headers.get('user-agent') || '')) return NextResponse.json({ ok: true, ignored: 'bot' })
  const rl = await rateLimitCheck(ip, 'presence')
  if (!rl.ok) return rateLimitResponse(rl)

  let body: { deviceId?: string; name?: string; page?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const deviceId = (body.deviceId ?? '').toString().trim().slice(0, 80)
  if (!deviceId) return NextResponse.json({ error: 'Missing deviceId' }, { status: 400 })

  const page = (body.page ?? '').toString().slice(0, 80)
  let clientName = (body.name ?? '').toString().trim().slice(0, 40)

  // אימות אופציונלי — סשן תקף => "מאומת" + מפתח לפי uid
  let userId: string | null = null
  const token = decodeSessionCookieToken(req.cookies.get('__session')?.value)
  if (token) {
    try {
      const decoded = await getAdminAuth().verifyIdToken(token)
      userId = decoded.uid
    } catch { /* anonymous */ }
  }
  if (!userId) clientName = '' // לאנונימי אין שם

  const key = (userId ?? deviceId).replace(/[^a-zA-Z0-9_:.\-]/g, '_').slice(0, 200)

  // הקשר נוסף לרישום הביקור (מאיפה, איזה מכשיר, איזו שפה/אזור)
  const { device, browser, os } = parseUA(req.headers.get('user-agent') || '')
  const referrer = (body as { referrer?: string }).referrer?.toString().slice(0, 200) || ''
  const lang = (body as { lang?: string }).lang?.toString().slice(0, 20) || ''
  const tz = (body as { tz?: string }).tz?.toString().slice(0, 40) || ''
  const screen = (body as { screen?: string }).screen?.toString().slice(0, 15) || ''
  const internal = (body as { internal?: boolean }).internal === true

  try {
    const db = getAdminFirestore()
    const presenceRef = db.collection('presence').doc(key)
    const prevSnap = await presenceRef.get()
    const prev = prevSnap.exists ? (prevSnap.data() as { lastSeen?: { toMillis?: () => number }; visitId?: string }) : null
    const nowMs = Date.now()
    const prevLastMs = prev?.lastSeen?.toMillis ? prev.lastSeen.toMillis() : 0

    // המשך ביקור קיים אם הפעימה האחרונה הייתה לאחרונה; אחרת — ביקור חדש.
    let visitId = prev?.visitId
    const continuing = !!visitId && prevLastMs > 0 && nowMs - prevLastMs < SESSION_GAP_MS

    if (continuing && visitId) {
      await db.collection('visits').doc(visitId).set({
        lastSeen: FieldValue.serverTimestamp(),
        endedAtMs: nowMs,
        beats: FieldValue.increment(1),
        pages: FieldValue.arrayUnion(page),
      }, { merge: true })
    } else {
      const ref = db.collection('visits').doc()
      visitId = ref.id
      await ref.set({
        key,
        userId: userId ?? null,
        verified: !!userId,
        name: clientName || null,
        startedAt: FieldValue.serverTimestamp(),
        startedAtMs: nowMs,
        lastSeen: FieldValue.serverTimestamp(),
        endedAtMs: nowMs,
        beats: 1,
        firstPage: page,
        pages: [page],
        device, browser, os, lang, tz, screen, referrer, ip, internal,
        day: new Date(nowMs).toISOString().slice(0, 10),
      })
    }

    await presenceRef.set({
      deviceId,
      userId: userId ?? null,
      verified: !!userId,
      name: clientName || null,
      page,
      visitId,
      internal,
      lastSeen: FieldValue.serverTimestamp(),
    }, { merge: true })

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('presence POST', e)
    return NextResponse.json({ error: 'Save failed' }, { status: 500 })
  }
}
