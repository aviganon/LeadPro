'use client'

import { useState } from 'react'
import { Lightbulb, Loader2, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

/**
 * "הציעו שאלה / חומר" — משתמשים (תלמידים, הורים, מורים, סטודנטים) מציעים תוכן.
 * ההצעה נשמרת כ"ממתינה לאישור" ומגיעה לתלמידים רק אחרי אישור מנהל.
 */
export function SuggestContentButton({ subjectId, subjectName, level, grade, compact }: {
  subjectId: string; subjectName: string; level: string; grade: number; compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<'question' | 'material'>('question')
  const [prompt, setPrompt] = useState('')
  const [correct, setCorrect] = useState('')
  const [wrong, setWrong] = useState(['', '', ''])
  const [explanation, setExplanation] = useState('')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [author, setAuthor] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const reset = () => {
    setPrompt(''); setCorrect(''); setWrong(['', '', '']); setExplanation(''); setTitle(''); setText(''); setSent(false)
  }

  const submit = async () => {
    setSending(true)
    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(kind === 'question'
          ? { kind, subjectId, subjectName, level, grade, author, prompt, correct, wrong: wrong.filter((w) => w.trim()), explanation }
          : { kind, subjectId, subjectName, level, grade, author, title, text }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(data.error || 'השליחה נכשלה'); return }
      setSent(true)
    } catch { toast.error('השליחה נכשלה') }
    finally { setSending(false) }
  }

  const canSend = kind === 'question'
    ? prompt.trim().length >= 5 && correct.trim() && wrong.filter((w) => w.trim()).length >= 2
    : title.trim().length >= 2 && text.trim().length >= 20

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset() }}>
      <DialogTrigger asChild>
        <Button variant="outline" size={compact ? 'sm' : 'default'} className="rounded-2xl gap-1.5 border-amber-400/50 text-amber-700 hover:bg-amber-400/10">
          <Lightbulb className="w-4 h-4" />הציעו שאלה או חומר
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Lightbulb className="w-5 h-5 text-amber-500" />עזרו לנו להעשיר את {subjectName}</DialogTitle>
          <DialogDescription>ההצעה תיבדק ותאושר לפני שתופיע לתלמידים. תודה שאתם עוזרים!</DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
            <div className="font-bold text-lg">תודה! ההצעה נשלחה לבדיקה 🙏</div>
            <Button onClick={reset} variant="outline" className="rounded-2xl">להציע עוד</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button type="button" variant={kind === 'question' ? 'default' : 'outline'} size="sm" className="flex-1 rounded-2xl" onClick={() => setKind('question')}>שאלה אמריקאית</Button>
              <Button type="button" variant={kind === 'material' ? 'default' : 'outline'} size="sm" className="flex-1 rounded-2xl" onClick={() => setKind('material')}>חומר לימוד / סיכום</Button>
            </div>

            {kind === 'question' ? (
              <>
                <div className="space-y-1.5"><Label>השאלה</Label><Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={600} rows={2} placeholder="למשל: כמה רגליים יש לעכביש?" /></div>
                <div className="space-y-1.5"><Label className="text-success">התשובה הנכונה</Label><Input value={correct} onChange={(e) => setCorrect(e.target.value)} maxLength={200} placeholder="8" /></div>
                <div className="space-y-1.5">
                  <Label className="text-destructive">תשובות שגויות (לפחות 2)</Label>
                  {wrong.map((w, i) => (
                    <Input key={i} value={w} onChange={(e) => setWrong((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))} maxLength={200} placeholder={`תשובה שגויה ${i + 1}`} />
                  ))}
                </div>
                <div className="space-y-1.5"><Label>הסבר קצר (לא חובה)</Label><Input value={explanation} onChange={(e) => setExplanation(e.target.value)} maxLength={400} /></div>
              </>
            ) : (
              <>
                <div className="space-y-1.5"><Label>כותרת</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="סיכום: מרכז כובד" /></div>
                <div className="space-y-1.5"><Label>התוכן</Label><Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={6000} rows={8} placeholder="הסבר, נוסחאות, סדר פעולות, דוגמה פתורה…" /></div>
              </>
            )}

            <div className="space-y-1.5"><Label>השם שלכם (לא חובה)</Label><Input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={60} /></div>

            <Button onClick={submit} disabled={!canSend || sending} className="w-full rounded-2xl">
              {sending ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : null}שליחה לבדיקה
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
