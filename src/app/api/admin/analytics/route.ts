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
  lastPage?: string; events?: Ev[]; errors?: number; gamesDone?: number
}
type Ev = { t: string; at: number; p?: string; g?: string; n?: string; s?: string; m?: string; gr?: number; c?: number; of?: number; sc?: number; sec?: number }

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

    // ── התנהגות: משפך, איפה עוזבים, משחקים ושגיאות (רק מבקרים אמיתיים, 30 יום) ──
    const durOf = (v: VisitDoc) => Math.max(0, Math.round(((v.endedAtMs ?? v.startedAtMs ?? 0) - (v.startedAtMs ?? 0)) / 1000))
    const evs = (v: VisitDoc) => v.events ?? []
    const pagesOf = (v: VisitDoc) => [...(v.pages ?? []), ...evs(v).filter((e) => e.t === 'page').map((e) => e.p ?? '')]
    const funnel = {
      visits: visits.length,
      learn: visits.filter((v) => pagesOf(v).some((p) => p.startsWith('/learn'))).length,
      subject: visits.filter((v) => pagesOf(v).some((p) => /^\/learn\/[^/?]+/.test(p))).length,
      gameStart: visits.filter((v) => evs(v).some((e) => e.t === 'game_start')).length,
      gameEnd: visits.filter((v) => evs(v).some((e) => e.t === 'game_end') || (v.gamesDone ?? 0) > 0).length,
    }
    const bounced = visits.filter((v) => durOf(v) < 10 && new Set(pagesOf(v)).size <= 1).length
    const durs = visits.map(durOf).filter((d) => d > 0).sort((a, b) => a - b)
    const medianSec = durs.length ? durs[Math.floor(durs.length / 2)] : 0
    // הדף האחרון של כל ביקור = איפה עזבו
    const exitCount = new Map<string, number>()
    for (const v of visits) {
      const pe = evs(v).filter((e) => e.t === 'page')
      const last = (pe.length ? pe[pe.length - 1].p : v.lastPage) || v.firstPage || '/'
      exitCount.set(last, (exitCount.get(last) ?? 0) + 1)
    }
    const exits = [...exitCount.entries()].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n).slice(0, 8)
    // משחקים: כמה התחילו, סיימו, נטשו, ציון ממוצע
    const gm = new Map<string, { id: string; title: string; subject: string; grade?: number; starts: number; ends: number; quits: number; pctSum: number; secSum: number }>()
    const gget = (e: Ev) => {
      const id = e.g ?? '?'
      if (!gm.has(id)) gm.set(id, { id, title: e.n || id, subject: e.s || '', grade: e.gr, starts: 0, ends: 0, quits: 0, pctSum: 0, secSum: 0 })
      const x = gm.get(id)!
      if (e.n) x.title = e.n
      if (e.s) x.subject = e.s
      if (e.gr) x.grade = e.gr
      return x
    }
    for (const v of visits) for (const e of evs(v)) {
      if (e.t === 'game_start') gget(e).starts++
      else if (e.t === 'game_end') { const x = gget(e); x.ends++; x.pctSum += e.of ? (100 * (e.c ?? 0)) / e.of : 0; x.secSum += e.sec ?? 0 }
      else if (e.t === 'game_quit') gget(e).quits++
    }
    const games = [...gm.values()].map((g) => ({
      id: g.id, title: g.title, subject: g.subject, grade: g.grade ?? null, starts: g.starts, ends: g.ends, quits: g.quits,
      avgPct: g.ends ? Math.round(g.pctSum / g.ends) : null, avgSec: g.ends ? Math.round(g.secSum / g.ends) : null,
    })).sort((a, b) => b.starts - a.starts).slice(0, 30)
    // שגיאות אחרונות (כולל "טעינה נכשלה")
    const errors = visits.flatMap((v) => evs(v).filter((e) => e.t === 'error').map((e) => ({ at: e.at, m: e.m ?? '', p: e.p ?? '', device: `${v.device ?? ''} · ${v.browser ?? ''} · ${v.os ?? ''}` })))
      .sort((a, b) => b.at - a.at).slice(0, 40)
    const behavior = { funnel, bounced, medianSec, exits, games, errors }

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
      lastPage: v.lastPage ?? '', errors: v.errors ?? 0, gamesDone: v.gamesDone ?? 0,
      // המסלול המלא של הביקור (דפים + משחקים + שגיאות לפי הסדר)
      timeline: (v.events ?? []).slice(-120),
      pageList: v.pages ?? [],
    }))

    return NextResponse.json({
      adminExcluded: true,
      liveCount, liveRegistered,
      today: { visits: today.length, unique: uniq(today), registered: uniq(today.filter((v) => v.verified)) },
      last7: { visits: last7.length, unique: uniq(last7) },
      last30Visits: visits.length,
      registeredTotal, newToday,
      series, recent, breakdown, behavior,
    })
  } catch (e) {
    console.error('admin/analytics', e)
    return NextResponse.json({ error: 'Analytics failed' }, { status: 500 })
  }
}
