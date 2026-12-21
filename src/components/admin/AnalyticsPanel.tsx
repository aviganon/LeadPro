'use client'

import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Users, UserPlus, Radio, CalendarDays, Clock, Smartphone, Globe, Info, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface Recent {
  id: string; name: string | null; verified: boolean; isMe: boolean
  startedAtMs: number; durationSec: number; pages: number; firstPage: string
  device: string; browser: string; os: string; lang: string; tz: string; referrer: string
}
interface Analytics {
  liveCount: number; liveRegistered: number
  today: { visits: number; unique: number; registered: number }
  last7: { visits: number; unique: number }
  last30Visits: number; registeredTotal: number; newToday: number
  series: { day: string; visits: number; unique: number; registered: number }[]
  recent: Recent[]
  breakdown?: { tz: { k: string; n: number }[]; referrer: { k: string; n: number }[]; device: { k: string; n: number }[] }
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

function pageLabel(p: string): string {
  if (!p || p === '/') return 'בית'
  if (p === '/learn') return 'בחירת מקצוע'
  if (p.startsWith('/learn/')) return 'בתוך קורס'
  if (p.startsWith('/admin')) return 'ניהול'
  if (p.startsWith('/auth')) return 'התחברות'
  return p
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
          <span>הספירה <b>לא כוללת אותך</b> — לא את החשבון שלך ולא אף מכשיר שבו נכנסת פעם כמנהל. <b>רובוטים</b> של גוגל/בינג מסוננים. משתמש רשום נספר פעם אחת לפי החשבון; מבקר לא-רשום — לפי מכשיר. &quot;ביקור&quot; = רצף פעילות; פער של מעל 10 דקות פותח ביקור חדש. הנתונים נאספים מ-21.12 ואילך.</span>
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
                      <th className="p-2 font-medium">דפים</th>
                      <th className="p-2 font-medium"><Smartphone className="w-3.5 h-3.5 inline" /> מכשיר</th>
                      <th className="p-2 font-medium"><Globe className="w-3.5 h-3.5 inline" /> אזור</th>
                      <th className="p-2 font-medium">מאיפה</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((r) => (
                      <tr key={r.id} className={`border-t border-border ${r.isMe ? 'bg-primary/5' : ''}`}>
                        <td className="p-2 font-medium whitespace-nowrap">
                          {r.verified ? (r.name || 'רשום') : 'אנונימי'}
                          {r.isMe && <span className="text-[10px] text-primary mr-1">(אתה)</span>}
                        </td>
                        <td className="p-2 whitespace-nowrap text-muted-foreground">{when(r.startedAtMs)}</td>
                        <td className="p-2 whitespace-nowrap tabular-nums">{dur(r.durationSec)}</td>
                        <td className="p-2 whitespace-nowrap">{pageLabel(r.firstPage)} {r.pages > 1 ? `+${r.pages - 1}` : ''}</td>
                        <td className="p-2 whitespace-nowrap text-muted-foreground">{r.device} · {r.browser}</td>
                        <td className="p-2 whitespace-nowrap text-muted-foreground" title={r.tz}>{countryOf(r.tz)}</td>
                        <td className="p-2 whitespace-nowrap text-muted-foreground">{refLabel(r.referrer)}</td>
                      </tr>
                    ))}
                    {data.recent.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">אין ביקורים עדיין</td></tr>}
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
