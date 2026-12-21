'use client'

import { useCallback, useEffect, useState } from 'react'
import { Lightbulb, Check, X, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface Suggestion {
  id: string; kind: 'question' | 'material'; subjectId: string; subjectName?: string; grade: number; level?: string
  author?: string | null; userId?: string | null; createdAtMs: number
  prompt?: string; correct?: string; wrong?: string[]; explanation?: string
  title?: string; text?: string
}

function SuggestionCard({ s, onDone }: { s: Suggestion; onDone: (id: string) => void }) {
  const [prompt, setPrompt] = useState(s.prompt ?? '')
  const [correct, setCorrect] = useState(s.correct ?? '')
  const [wrong, setWrong] = useState<string[]>([...(s.wrong ?? []), '', '', ''].slice(0, 3))
  const [explanation, setExplanation] = useState(s.explanation ?? '')
  const [title, setTitle] = useState(s.title ?? '')
  const [text, setText] = useState(s.text ?? '')
  const [busy, setBusy] = useState<'' | 'approve' | 'reject'>('')

  const act = async (action: 'approve' | 'reject') => {
    setBusy(action)
    try {
      const edits = s.kind === 'question'
        ? { prompt, correct, wrong: wrong.filter((w) => w.trim()), explanation }
        : { title, text }
      const res = await fetch('/api/admin/suggestions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ id: s.id, action, edits: action === 'approve' ? edits : undefined }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(data.error || 'הפעולה נכשלה'); return }
      toast.success(action === 'approve' ? 'אושר ונוסף למאגר ✓' : 'ההצעה נדחתה')
      onDone(s.id)
    } finally { setBusy('') }
  }

  return (
    <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground">
        <span className="font-medium text-foreground">
          {s.kind === 'question' ? '❓ שאלה' : '📄 חומר'} · {s.subjectName || s.subjectId} · {s.level === 'student' ? 'שנה' : 'כיתה'} {s.grade}
        </span>
        <span>{s.author || 'אנונימי'}{s.userId ? ' (רשום)' : ''} · {s.createdAtMs ? new Date(s.createdAtMs).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }) : ''}</span>
      </div>

      {s.kind === 'question' ? (
        <div className="space-y-2">
          <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} />
          <Input value={correct} onChange={(e) => setCorrect(e.target.value)} className="border-success/50" placeholder="תשובה נכונה" />
          <div className="grid sm:grid-cols-3 gap-2">
            {wrong.map((w, i) => (
              <Input key={i} value={w} onChange={(e) => setWrong((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))} className="border-destructive/40" placeholder={`שגויה ${i + 1}`} />
            ))}
          </div>
          <Input value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="הסבר (לא חובה)" />
        </div>
      ) : (
        <div className="space-y-2">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} />
        </div>
      )}

      <div className="flex gap-2 justify-end">
        <Button size="sm" variant="outline" onClick={() => act('reject')} disabled={!!busy} className="rounded-2xl gap-1 text-destructive">
          {busy === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}דחייה
        </Button>
        <Button size="sm" onClick={() => act('approve')} disabled={!!busy} className="rounded-2xl gap-1 bg-success hover:bg-success/90">
          {busy === 'approve' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}אישור והוספה למאגר
        </Button>
      </div>
    </div>
  )
}

/** תור הצעות תוכן ממשתמשים — המנהל עורך, מאשר (מתפרסם למאגר) או דוחה. */
export function SuggestionsPanel() {
  const [items, setItems] = useState<Suggestion[] | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/suggestions', { credentials: 'same-origin' })
      const data = await res.json()
      setItems(res.ok ? data.items : [])
    } catch { setItems([]) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold font-display text-lg flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-500" />הצעות תוכן ממשתמשים
            {items && items.length > 0 && <span className="text-sm bg-amber-400/20 text-amber-700 rounded-full px-2.5 py-0.5">{items.length} ממתינות</span>}
          </h3>
          <Button variant="outline" size="sm" onClick={load} disabled={loading} className="rounded-2xl gap-1.5">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}רענון
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">אפשר לערוך לפני האישור. רק תוכן מאושר מופיע לתלמידים.</p>
        {!items ? null : items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">אין הצעות ממתינות</p>
        ) : (
          <div className="space-y-3">
            {items.map((s) => <SuggestionCard key={s.id} s={s} onDone={(id) => setItems((arr) => (arr ?? []).filter((x) => x.id !== id))} />)}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
