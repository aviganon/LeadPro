'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'
import { RefreshCw, Users, UserPlus, Radio, CalendarDays, Clock, Smartphone, Globe, Info, Loader2, Filter, LogOut, Gamepad2, AlertTriangle, ChevronDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface Recent {
  id: string; name: string | null; verified: boolean; isMe: boolean
  startedAtMs: number; durationSec: number; pages: number; firstPage: string
  device: string; browser: string; os: string; lang: string; tz: string; referrer: string
  lastPage?: string; errors?: number; gamesDone?: number; timeline?: Ev[]; pageList?: string[]
}
interface Ev { t: string; at: number; p?: string; g?: string; n?: string; s?: string; m?: string; gr?: number; c?: number; of?: number; sc?: number; sec?: number }
interface Behavior {
  funnel: { visits: number; learn: number; subject: number; gameStart: number; gameEnd: number }
  bounced: number; medianSec: number
  exits: { k: string; n: number }[]
  games: { id: string; title: string; subject: string; grade: number | null; starts: number; ends: number; quits: number; avgPct: number | null; avgSec: number | null }[]
  errors: { at: number; m: string; p: string; device: string }[]
}
interface Analytics {
  liveCount: number; liveRegistered: number
  today: { visits: number; unique: number; registered: number }
  last7: { visits: number; unique: number }
  last30Visits: number; registeredTotal: number; newToday: number
  series: { day: string; visits: number; unique: number; registered: number }[]
  recent: Recent[]
  breakdown?: { tz: { k: string; n: number }[]; referrer: { k: string; n: number }[]; device: { k: string; n: number }[] }
  behavior?: Behavior
}

function TopList({ title, items, fmt }: { title: string; items: { k: string; n: number }[]; fmt?: (k: string) => string }) {
  const max = Math.max(1, ...items.map((i) => i.n))
  return (
    <div className="rounded-2xl border border-border bg-background p-3">
      <div className="text-xs font-medium text-muted-foreground mb-2">{title}</div>
      {items.length === 0 ? <div className="text-xs text-muted-foreground">אין נתונים</div> : (
        <div className="space-y-1.5">
          {items.map((i) => (
            <div key={i.k} className="text-sm">
              <div className="flex justify-between gap-2"><span className="truncate">{fmt ? fmt(i.k) : i.k}</span><span className="tabular-nums text-muted-foreground">{i.n}</span></div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary/70" style={{ width: `${(i.n / max) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const SUBJ_HE: Record<string, string> = { hebrew: 'עברית', math: 'חשבון', english: 'אנגלית', science: 'מדע', 'math-middle': 'מתמטיקה חט״ב' }
function pageLabel(p: string): string {
  if (!p || p === '/') return 'דף הבית'
  const [path, q] = p.split('?')
  const grade = q ? new URLSearchParams(q).get('grade') : null
  const g = grade ? ` · כיתה ${grade}` : ''
  if (path === '/learn') return 'בחירת כיתה/מקצוע'
  const m = path.match(/^\/learn\/(.+)$/)
  if (m) {
    const slug = m[1]
    const course = slug.match(/(\d{3,6})$/)
    if (slug.startsWith('crs-') && course) return `קורס ${course[1]}`
    return `${SUBJ_HE[slug] ?? slug}${g}`
  }
  if (path === '/parents') return 'דף להורים'
  if (path.startsWith('/games')) return 'דף גוגל: ' + path.replace('/games', 'משחקים')
  if (path.startsWith('/courses/')) return 'דף גוגל: קורס ' + path.split('/')[2]
  if (path.startsWith('/admin')) return 'ניהול'
  if (path.startsWith('/auth')) return 'התחברות/הרשמה'
  return path
}
function evLabel(e: Ev): { icon: string; text: string; tone: string } {
  switch (e.t) {
    case 'page': return { icon: '📄', text: pageLabel(e.p ?? ''), tone: '' }
    case 'game_start': return { icon: '🎮', text: `התחיל משחק: ${e.n || e.g}`, tone: 'text-primary' }
    case 'game_end': return { icon: '🏁', text: `סיים משחק: ${e.c ?? 0}/${e.of ?? 0} נכונות · ${e.sc ?? 0} כוכבים · ${dur(e.sec ?? 0)}`, tone: 'text-success' }
    case 'game_quit': return { icon: '🚪', text: `עזב משחק באמצע (אחרי ${dur(e.sec ?? 0)})`, tone: 'text-amber-600' }
    case 'error': return { icon: '⚠️', text: `שגיאה: ${e.m}`, tone: 'text-destructive' }
    default: return { icon: '•', text: e.t, tone: '' }
  }
}
function clock(ms: number): string {
  return new Date(ms).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

// מדינה לפי אזור הזמן של הדפדפן — מקומי, בלי לשלוח IP לשירות חיצוני.
const TZ_COUNTRY: Record<string, string> = {
  'Asia/Jerusalem': '🇮🇱 ישראל', 'Asia/Tel_Aviv': '🇮🇱 ישראל', 'Asia/Hebron': '🇵🇸 שטחים', 'Asia/Gaza': '🇵🇸 שטחים',
  'America/New_York': '🇺🇸 ארה״ב', 'America/Chicago': '🇺🇸 ארה״ב', 'America/Denver': '🇺🇸 ארה״ב', 'America/Los_Angeles': '🇺🇸 ארה״ב', 'America/Phoenix': '🇺🇸 ארה״ב',
  'America/Toronto': '🇨🇦 קנדה', 'America/Vancouver': '🇨🇦 קנדה', 'America/Sao_Paulo': '🇧🇷 ברזיל', 'America/Mexico_City': '🇲🇽 מקסיקו', 'America/Argentina/Buenos_Aires': '🇦🇷 ארגנטינה',
  'Europe/London': '🇬🇧 בריטניה', 'Europe/Paris': '🇫🇷 צרפת', 'Europe/Berlin': '🇩🇪 גרמניה', 'Europe/Madrid': '🇪🇸 ספרד', 'Europe/Rome': '🇮🇹 איטליה',
  'Europe/Amsterdam': '🇳🇱 הולנד', 'Europe/Moscow': '🇷🇺 רוסיה', 'Europe/Kiev': '🇺🇦 אוקראינה', 'Europe/Kyiv': '🇺🇦 אוקראינה', 'Europe/Istanbul': '🇹🇷 טורקיה',
  'Europe/Athens': '🇬🇷 יוון', 'Asia/Nicosia': '🇨🇾 קפריסין', 'Asia/Dubai': '🇦🇪 איחוד האמירויות', 'Asia/Amman': '🇯🇴 ירדן', 'Africa/Cairo': '🇪🇬 מצרים',
  'Asia/Kolkata': '🇮🇳 הודו', 'Asia/Shanghai': '🇨🇳 סין', 'Asia/Tokyo': '🇯🇵 יפן', 'Australia/Sydney': '🇦🇺 אוסטרליה', 'Africa/Johannesburg': '🇿🇦 דרום אפריקה',
}
function countryOf(tz: string): string {
  if (!tz) return '—'
  return TZ_COUNTRY[tz] ?? tz.split('/')[0].replace('America', 'אמריקה').replace('Europe', 'אירופה').replace('Asia', 'אסיה').replace('Africa', 'אפריקה')
}

function refLabel(r: string): string {
  if (!r) return 'ישיר'
  try { return new URL(r).hostname.replace(/^www\./, '') } catch { return r.slice(0, 24) }
}
function dur(s: number): string {
  if (s < 60) return `${s} ש׳`
  const m = Math.floor(s / 60); const sec = s % 60
  return `${m}:${String(sec).padStart(2, '0')} ד׳`
}
function when(ms: number): string {
  if (!ms) return '—'
  return new Date(ms).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function Stat({ icon: Icon, label, value, sub, accent }: { icon: typeof Users; label: string; value: string | number; sub?: string; accent?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className={`flex items-center gap-1.5 text-sm text-muted-foreground mb-1 ${accent ?? ''}`}><Icon className="w-4 h-4" />{label}</div>
      <div className="text-3xl font-bold font-display tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  )
}

export function AnalyticsPanel() {
  const [data, setData] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setErr('')
    try {
      const res = await fetch('/api/admin/analytics', { credentials: 'same-origin' })
      if (!res.ok) throw new Error('failed')
      setData(await res.json())
    } catch { setErr('טעינת הנתונים נכשלה') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    load()
    const id = window.setInterval(load, 60_000) // רענון אוטומטי כל דקה
    return () => window.clearInterval(id)
  }, [load])

  const maxV = Math.max(1, ...(data?.series.map((s) => s.visits) ?? [1]))

  return (
    <Card>
      <CardContent className="p-5 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-bold font-display text-lg flex items-center gap-2"><Users className="w-5 h-5 text-primary" />אנליטיקס משתמשים</h3>
          <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1.5 rounded-2xl">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}רענון
          </Button>
        </div>

        <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/40 rounded-2xl p-3">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>הספירה <b>לא כוללת אותך</b> — לא את החשבון שלך ולא אף מכשיר שבו נכנסת פעם כמנהל. <b>רובוטים</b> של גוגל/בינג מסוננים. משתמש רשום נספר פעם אחת לפי החשבון; מבקר לא-רשום — לפי מכשיר. &quot;ביקור&quot; = רצף פעילות; פער של מעל 10 דקות פותח ביקור חדש. הנתונים נאספים מ-21.12 ואילך; מסלול מלא (משחקים, נטישות, שגיאות) — מ-26.12. <b>כדי שהטלפון וה-Safari שלך לא ייספרו:</b> פתח בכל מכשיר פעם אחת את <span dir="ltr" className="font-mono">apexleads.vip/?internal=1</span>.</span>
        </div>

        {err ? (
          <p className="text-sm text-destructive py-4">{err}</p>
        ) : !data ? (
          <p className="text-sm text-muted-foreground py-8 text-center"><Loader2 className="w-5 h-5 animate-spin inline ml-2" />טוען…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <Stat icon={Radio} label="מחוברים עכשיו" value={data.liveCount} sub={`${data.liveRegistered} רשומים`} accent="text-success" />
              <Stat icon={CalendarDays} label="היום" value={data.today.unique} sub={`${data.today.visits} ביקורים · ${data.today.registered} רשומים`} />
              <Stat icon={Users} label="7 ימים (מבקרים)" value={data.last7.unique} sub={`${data.last7.visits} ביקורים`} />
              <Stat icon={Users} label="רשומים בסה״כ" value={data.registeredTotal} />
              <Stat icon={UserPlus} label="נרשמו היום" value={data.newToday} accent="text-primary" />
              <Stat icon={CalendarDays} label="ביקורים (30 יום)" value={data.last30Visits} />
            </div>

            {/* גרף יומי — 14 ימים */}
            <div>
              <div className="text-sm font-medium mb-2 flex items-center gap-1.5"><CalendarDays className="w-4 h-4 text-primary" />ביקורים ב-14 הימים האחרונים</div>
              <div className="flex items-end gap-1.5 h-32 border-b border-border pb-0">
                {data.series.map((s) => (
                  <div key={s.day} className="flex-1 flex flex-col items-center justify-end gap-1 group relative">
                    <div className="text-[10px] text-muted-foreground tabular-nums opacity-0 group-hover:opacity-100 absolute -top-4">{s.visits}</div>
                    <div className="w-full rounded-t-md bg-gradient-to-t from-primary to-accent transition-all" style={{ height: `${(s.visits / maxV) * 100}%`, minHeight: s.visits ? 3 : 0 }} title={`${s.day}: ${s.visits} ביקורים, ${s.unique} ייחודיים`} />
                    <div className="text-[9px] text-muted-foreground">{s.day.slice(8)}/{s.day.slice(5, 7)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* פילוחים — 30 יום, מבקרים ייחודיים */}
            {data.breakdown && (
              <div className="grid sm:grid-cols-3 gap-3">
                <TopList title="🌍 מאיפה (מדינה)" items={data.breakdown.tz} fmt={countryOf} />
                <TopList title="🔗 איך הגיעו (מקור)" items={data.breakdown.referrer} />
                <TopList title="📱 מכשירים" items={data.breakdown.device} />
              </div>
            )}

            {data.behavior && <BehaviorSection b={data.behavior} />}

            {/* ביקורים אחרונים */}
            <div>
              <div className="text-sm font-medium mb-2 flex items-center gap-1.5"><Clock className="w-4 h-4 text-primary" />ביקורים אחרונים</div>
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full text-sm text-right">
                  <thead className="bg-muted/50 text-muted-foreground text-xs">
                    <tr>
                      <th className="p-2 font-medium">מי</th>
                      <th className="p-2 font-medium">מתי</th>
                      <th className="p-2 font-medium">משך</th>
                      <th className="p-2 font-medium">נכנס ל…</th>
                      <th className="p-2 font-medium">עזב ב…</th>
                      <th className="p-2 font-medium">משחקים</th>
                      <th className="p-2 font-medium"><Smartphone className="w-3.5 h-3.5 inline" /> מכשיר</th>
                      <th className="p-2 font-medium"><Globe className="w-3.5 h-3.5 inline" /> אזור</th>
                      <th className="p-2 font-medium">מאיפה</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((r) => {
                      const tl = r.timeline ?? []
                      const lastP = [...tl].reverse().find((e) => e.t === 'page')?.p || r.lastPage || r.firstPage
                      const starts = tl.filter((e) => e.t === 'game_start').length
                      const isOpen = open === r.id
                      return (
                        <Fragment key={r.id}>
                          <tr onClick={() => setOpen(isOpen ? null : r.id)} className={`cursor-pointer border-t border-border hover:bg-muted/40 ${r.isMe ? 'bg-primary/5' : ''}`}>
                            <td className="p-2 font-medium whitespace-nowrap">
                              <ChevronDown className={`ml-1 inline h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                              {r.verified ? (r.name || 'רשום') : 'אנונימי'}
                              {r.isMe && <span className="text-[10px] text-primary mr-1">(אתה)</span>}
                              {(r.errors ?? 0) > 0 && <span className="mr-1 text-[10px] text-destructive">⚠️{r.errors}</span>}
                            </td>
                            <td className="p-2 whitespace-nowrap text-muted-foreground">{when(r.startedAtMs)}</td>
                            <td className="p-2 whitespace-nowrap tabular-nums">{dur(r.durationSec)}</td>
                            <td className="p-2 whitespace-nowrap">{pageLabel(r.firstPage)}</td>
                            <td className="p-2 whitespace-nowrap">{pageLabel(lastP)}</td>
                            <td className="p-2 whitespace-nowrap tabular-nums">{starts ? `${r.gamesDone ?? 0}/${starts} סיים` : '—'}</td>
                            <td className="p-2 whitespace-nowrap text-muted-foreground">{r.device} · {r.browser}</td>
                            <td className="p-2 whitespace-nowrap text-muted-foreground" title={r.tz}>{countryOf(r.tz)}</td>
                            <td className="p-2 whitespace-nowrap text-muted-foreground">{refLabel(r.referrer)}</td>
                          </tr>
                          {isOpen && (
                            <tr className="border-t border-border bg-muted/20">
                              <td colSpan={9} className="p-3">
                                {tl.length ? (
                                  <ol className="space-y-1 text-xs">
                                    {tl.map((e, i) => {
                                      const L = evLabel(e)
                                      const next = tl[i + 1]
                                      const stay = e.t === 'page' && next ? Math.round((next.at - e.at) / 1000) : null
                                      return (
                                        <li key={i} className={`flex gap-2 ${L.tone}`}>
                                          <span className="w-16 shrink-0 tabular-nums text-muted-foreground">{clock(e.at)}</span>
                                          <span>{L.icon}</span><span>{L.text}</span>
                                          {stay !== null && <span className="text-muted-foreground">· {dur(stay)}</span>}
                                        </li>
                                      )
                                    })}
                                  </ol>
                                ) : (
                                  <div className="text-xs text-muted-foreground">דפים שנצפו: {(r.pageList ?? []).map(pageLabel).join(' · ') || '—'} <span className="opacity-70">(מסלול מפורט נרשם רק מ-26.12)</span></div>
                                )}
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      )
                    })}
                    {data.recent.length === 0 && <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">אין ביקורים עדיין</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

/** התנהגות המבקרים: משפך, איפה עוזבים, איך המשחקים עובדים, ושגיאות. */
function BehaviorSection({ b }: { b: Behavior }) {
  const f = b.funnel
  const steps = [
    { label: 'נכנסו לאתר', n: f.visits },
    { label: 'הגיעו לבחירת כיתה/מקצוע', n: f.learn },
    { label: 'פתחו מקצוע או קורס', n: f.subject },
    { label: 'התחילו משחק', n: f.gameStart },
    { label: 'סיימו משחק', n: f.gameEnd },
  ]
  const top = Math.max(1, f.visits)
  return (
    <div className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-border bg-background p-4">
          <div className="mb-3 flex items-center gap-1.5 text-sm font-medium"><Filter className="h-4 w-4 text-primary" />המשפך — עד איפה מגיעים (30 יום)</div>
          <div className="space-y-2">
            {steps.map((st, i) => {
              const prev = i ? steps[i - 1].n : st.n
              const drop = i && prev ? Math.round(100 - (100 * st.n) / prev) : 0
              return (
                <div key={st.label}>
                  <div className="flex justify-between text-sm"><span>{st.label}</span><span className="tabular-nums">{st.n}{i > 0 && prev > 0 && drop > 0 && <span className="mr-2 text-xs text-destructive">−{drop}%</span>}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-l from-primary to-accent" style={{ width: `${(st.n / top) * 100}%` }} /></div>
                </div>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span>⏱️ זמן חציוני בביקור: <b className="text-foreground">{dur(b.medianSec)}</b></span>
            <span>↩️ יצאו מיד (פחות מ-10 ש׳, דף אחד): <b className="text-foreground">{b.bounced}</b></span>
          </div>
        </div>
        <TopList title="🚪 איפה עוזבים (הדף האחרון בביקור)" items={b.exits} fmt={pageLabel} />
      </div>

      <div className="rounded-2xl border border-border bg-background p-4">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Gamepad2 className="h-4 w-4 text-primary" />משחקים — מה משחקים, מה מסיימים ואיפה נוטשים</div>
        {b.games.length === 0 ? <div className="text-xs text-muted-foreground">עוד אין נתוני משחקים (נרשם מ-26.12)</div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="text-xs text-muted-foreground"><tr>
                <th className="p-1.5 font-medium">משחק</th><th className="p-1.5 font-medium">התחילו</th><th className="p-1.5 font-medium">סיימו</th>
                <th className="p-1.5 font-medium">נטשו באמצע</th><th className="p-1.5 font-medium">ציון ממוצע</th><th className="p-1.5 font-medium">זמן ממוצע</th>
              </tr></thead>
              <tbody>
                {b.games.map((g) => {
                  const quitRate = g.starts ? Math.round((100 * g.quits) / g.starts) : 0
                  return (
                    <tr key={g.id} className="border-t border-border">
                      <td className="p-1.5">{g.title}<span className="mr-1 text-xs text-muted-foreground">{SUBJ_HE[g.subject] ?? g.subject}{g.grade ? ` · כיתה ${g.grade}` : ''}</span></td>
                      <td className="p-1.5 tabular-nums">{g.starts}</td>
                      <td className="p-1.5 tabular-nums">{g.ends}</td>
                      <td className={`p-1.5 tabular-nums ${quitRate >= 50 ? 'font-bold text-destructive' : ''}`}>{g.quits}{g.starts ? ` (${quitRate}%)` : ''}</td>
                      <td className="p-1.5 tabular-nums">{g.avgPct === null ? '—' : `${g.avgPct}%`}</td>
                      <td className="p-1.5 tabular-nums">{g.avgSec === null ? '—' : dur(g.avgSec)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-background p-4">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-medium"><AlertTriangle className="h-4 w-4 text-destructive" />שגיאות אצל משתמשים (כולל &quot;טעינה נכשלה&quot;)</div>
        {b.errors.length === 0 ? <div className="text-xs text-muted-foreground">✅ אין שגיאות שנרשמו</div> : (
          <ul className="space-y-1 text-xs">
            {b.errors.map((e, i) => (
              <li key={i} className="flex flex-wrap gap-2"><span className="tabular-nums text-muted-foreground">{when(e.at)}</span><span className="font-medium">{e.m}</span><span className="text-muted-foreground">· {pageLabel(e.p)} · {e.device}</span></li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><LogOut className="h-3.5 w-3.5" />לחיצה על שורה בטבלת הביקורים פותחת את המסלול המלא של אותו ביקור — דף אחרי דף, כמה זמן בכל דף, אילו משחקים ובאיזה ציון.</div>
    </div>
  )
}
