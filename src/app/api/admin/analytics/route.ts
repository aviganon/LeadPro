import { NextResponse } from 'next/server'
import { getAdminFirestore } from '@/lib/firebaseAdmin'
import { requireAdminSession } from '@/lib/adminAuth'

export const runtime = 'nodejs'

const DAY = 86_400_000
const LIVE_WINDOW = 90_000

type VisitDoc = {
  key?: string; userId?: string | null; verified?: boolean; name?: string | null
  startedAtMs?: number; endedAtMs?: number; beats?: number; pages?: string[]; firstPage?: string
  device?: string; browser?: string; os?: string; lang?: string; tz?: string; referrer?: string; ip?: string; day?: string
  internal?: boolean
}

/** GET /api/admin/analytics — נתוני משתמשים לאדמין. מחושב בשרת (Admin SDK). */
export async function GET() {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  try {
    const db = getAdminFirestore()
    const adminKey = auth.adminUid
    const now = Date.now()
    const since = now - 30 * DAY
    const todayKey = new Date(now).toISOString().slice(0, 10)
    const todayMs = Date.parse(todayKey + 'T00:00:00Z')

    const snap = await db.collection('visits')
      .where('startedAtMs', '>=', since)
      .orderBy('startedAtMs', 'desc')
      .limit(3000)
      .get()
    const all = snap.docs.map((d) => ({ id: d.id, ...(d.data() as VisitDoc) }))
    // לא סופרים את האדמין עצמו — לא את החשבון ולא מכשירים שסומנו "פנימיים"
    const isMine = (v: { key?: string; internal?: boolean }) => v.key === adminKey || v.internal === true
    const visits = all.filter((v) => !isMine(v))

    const uniq = (arr: typeof visits) => new Set(arr.map((v) => v.key)).size
    const inRange = (fromMs: number) => visits.filter((v) => (v.startedAtMs ?? 0) >= fromMs)
    const today = inRange(todayMs)
    const last7 = inRange(now - 7 * DAY)

    // סדרה יומית — 14 ימים אחרונים
    const series: { day: string; visits: number; unique: number; registered: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date(todayMs - i * DAY).toISOString().slice(0, 10)
      const dv = visits.filter((v) => v.day === d)
      series.push({ day: d, visits: dv.length, unique: uniq(dv), registered: uniq(dv.filter((v) => v.verified)) })
    }

    // משתמשים רשומים + הרשמות היום
    const usersSnap = await db.collection('users').get()
    const registeredTotal = usersSnap.size
    const newToday = usersSnap.docs.filter((d) => {
      const c = (d.data() as { createdAt?: { toMillis?: () => number } }).createdAt
      return (c?.toMillis ? c.toMillis() : 0) >= todayMs
    }).length

    // מחוברים עכשיו (ללא האדמין)
    const presSnap = await db.collection('presence').get()
    const liveCut = now - LIVE_WINDOW
    const live = presSnap.docs
      .map((d) => d.data() as { lastSeen?: { toMillis?: () => number }; userId?: string | null; verified?: boolean; internal?: boolean })
      .filter((p) => (p.lastSeen?.toMillis ? p.lastSeen.toMillis() : 0) >= liveCut && p.userId !== adminKey && !p.internal)
    const liveCount = live.length
    const liveRegistered = live.filter((p) => p.verified).length

    // פילוחים ל-30 יום (מבקרים ייחודיים) — אזור זמן, מקור תנועה, מכשיר
    const top = (pick: (v: (typeof visits)[number]) => string, n = 6) => {
      const seen = new Map<string, Set<string>>()
      for (const v of visits) {
        const k = pick(v) || '—'
        if (!seen.has(k)) seen.set(k, new Set())
        seen.get(k)!.add(v.key ?? v.id)
      }
      return [...seen.entries()].map(([k, s]) => ({ k, n: s.size })).sort((a, b) => b.n - a.n).slice(0, n)
    }
    const refHost = (r?: string) => { if (!r) return 'ישיר'; try { return new URL(r).hostname.replace(/^www\./, '') } catch { return 'אחר' } }
    const breakdown = {
      tz: top((v) => v.tz ?? ''),
      referrer: top((v) => refHost(v.referrer)),
      device: top((v) => `${v.device ?? ''} · ${v.os ?? ''}`),
    }

    // ביקורים אחרונים (כולל שלך — מסומנים) להצגה בטבלה
    const recent = all.slice(0, 150).map((v) => ({
      id: v.id,
      name: v.name ?? null,
      verified: !!v.verified,
      isMe: isMine(v),
      startedAtMs: v.startedAtMs ?? 0,
      durationSec: Math.max(0, Math.round(((v.endedAtMs ?? v.startedAtMs ?? 0) - (v.startedAtMs ?? 0)) / 1000)),
      pages: (v.pages ?? []).length,
      firstPage: v.firstPage ?? '',
      device: v.device ?? '', browser: v.browser ?? '', os: v.os ?? '',
      lang: v.lang ?? '', tz: v.tz ?? '', referrer: v.referrer ?? '',
    }))

    return NextResponse.json({
      adminExcluded: true,
      liveCount, liveRegistered,
      today: { visits: today.length, unique: uniq(today), registered: uniq(today.filter((v) => v.verified)) },
      last7: { visits: last7.length, unique: uniq(last7) },
      last30Visits: visits.length,
      registeredTotal, newToday,
      series, recent, breakdown,
    })
  } catch (e) {
    console.error('admin/analytics', e)
    return NextResponse.json({ error: 'Analytics failed' }, { status: 500 })
  }
}
