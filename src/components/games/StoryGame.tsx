'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Volume2, X } from 'lucide-react'
import { useGameSession } from '@/hooks/useGameSession'
import { WordImage } from './WordImage'
import { burstConfetti } from '@/lib/confetti'
import { getStars } from '@/lib/localProgress'
import { praiseAloud, cheerAloud, speakHe, voiceEnabled } from '@/lib/speech'
import { KidHeader, ProgressDots, DoneScreen, praise, type ReadingDone } from './kidUi'
import { Art } from '@/components/Art'
import type { Story } from '@/lib/content/stories'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

// רקע צבעוני לכל עמוד — מתחלף כמו דפים בספר
const PAGE_BG = [
  'bg-[linear-gradient(160deg,#FFF3C4,#FFE08A)]',
  'bg-[linear-gradient(160deg,#DFF7F4,#A8E6DE)]',
  'bg-[linear-gradient(160deg,#FFE3E3,#FFC2C2)]',
  'bg-[linear-gradient(160deg,#E4F4FF,#BFE6FF)]',
  'bg-[linear-gradient(160deg,#EAF8EC,#C3EBC8)]',
  'bg-[linear-gradient(160deg,#EFE8FF,#D6C8FF)]',
]
const COVER_BG = ['bg-[var(--sun)]', 'bg-[var(--sea)]', 'bg-[var(--coral)]', 'bg-[var(--leaf)]', 'bg-[var(--sky)]', 'bg-[#B9A3F0]']

/**
 * "סיפור עם תמונות" — בוחרים סיפור, קוראים עמוד-עמוד (כל עמוד: משפט מנוקד + סצנה מונפשת,
 * לחיצה על המשפט משמיעה אותו), ובסוף עונים על שאלות הבנה.
 */
export function StoryGame({ stories, onComplete }: { stories: Story[]; onComplete?: ReadingDone }) {
  const [story, setStory] = useState<Story | null>(null)

  if (!story) {
    return (
      <div dir="rtl">
        <div className="mb-5 flex items-center justify-center gap-3">
          <Art name="owl_read" fallback="🦉" className="h-auto w-20 owl-idle" />
          <div className="rounded-3xl bg-card px-4 py-2.5 font-display text-lg font-bold shadow-[0_4px_0_var(--border)]">אֵיזֶה סִפּוּר נִקְרָא הַיּוֹם?</div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stories.map((s, i) => (
            <button key={s.id} onClick={() => setStory(s)}
              className="rise paper-card paper-card-hover group flex flex-col items-center gap-2 rounded-3xl p-4 text-center" style={{ '--i': i } as React.CSSProperties}>
              <span className={`flex h-24 w-24 items-center justify-center rounded-3xl ${COVER_BG[i % COVER_BG.length]} shadow-[inset_0_-6px_0_rgb(0_0_0/0.12)] transition-transform group-hover:-rotate-3 group-hover:scale-105`}>
                <WordImage emoji={s.cover} size={64} />
              </span>
              <span className="font-display text-lg font-bold leading-tight">{s.title}</span>
              <span className="text-xs font-semibold text-muted-foreground">{s.pages.length} עַמּוּדִים · {s.level === 1 ? 'קַל' : 'קְצָת יוֹתֵר'}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }
  return <StoryPlay key={story.id} story={story} onBack={() => setStory(null)} onComplete={onComplete} />
}

function StoryPlay({ story, onBack, onComplete }: { story: Story; onBack: () => void; onComplete?: ReadingDone }) {
  const session = useGameSession()
  // הערכים העדכניים של הניקוד (ה-timeout נסגר על רינדור ישן)
  const live = useRef(session)
  useEffect(() => { live.current = session })
  const [phase, setPhase] = useState<'read' | 'quiz' | 'done'>('read')
  const [page, setPage] = useState(0)
  const [qi, setQi] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [wallet, setWallet] = useState(0)
  const [doneMsg, setDoneMsg] = useState('')
  const timer = useRef<number | null>(null)
  const clearTimer = () => { if (timer.current) { window.clearTimeout(timer.current); timer.current = null } }
  useEffect(() => clearTimer, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- קריאת ארנק הכוכבים לאחר hydration
  useEffect(() => { setWallet(getStars()) }, [])

  // הקראה אוטומטית של כל עמוד (אם הקול פעיל)
  useEffect(() => {
    if (phase === 'read' && voiceEnabled()) speakHe(story.pages[page].text, { rate: 0.85 })
  }, [phase, page, story])

  const questions = useMemo(() => story.questions.map((q) => ({ ...q, opts: shuffle([q.correct, ...q.wrong]) })), [story])

  if (phase === 'done') {
    return <DoneScreen message={doneMsg} score={session.score} correct={session.correct} total={questions.length} wallet={wallet}
      onRestart={() => { session.reset(); setPhase('read'); setPage(0); setQi(0); setPicked(null) }} />
  }

  if (phase === 'read') {
    const p = story.pages[page]
    const last = page === story.pages.length - 1
    return (
      <div dir="rtl">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={onBack} className="text-sm font-bold text-muted-foreground hover:text-foreground">→ כָּל הַסִּפּוּרִים</button>
          <span className="font-display text-lg font-bold text-[var(--plum)]">{story.title}</span>
        </div>
        <ProgressDots total={story.pages.length} current={page} />

        {/* הדף: סצנה מונפשת + משפט */}
        <div key={page} className={`animate-pop relative overflow-hidden rounded-[2rem] border-2 border-border ${PAGE_BG[page % PAGE_BG.length]} p-5 shadow-[0_6px_0_var(--border)]`}>
          <span aria-hidden className="cloud-drift absolute -top-3 right-6 text-5xl opacity-40">☁️</span>
          <span aria-hidden className="twinkle absolute left-6 top-6 text-xl text-[var(--sun)]">✦</span>
          <div className="relative flex min-h-[11rem] items-end justify-center gap-3 md:min-h-[14rem] md:gap-6">
            {p.scene.map((e, i) => (
              <span key={i} className="scene-in inline-block" style={{ animationDelay: `${i * 0.18}s` }}>
                <span className="bob inline-block" style={{ animationDelay: `${i * 0.4}s` }}>
                  <WordImage emoji={e} size={p.scene.length > 2 ? 84 : 112} />
                </span>
              </span>
            ))}
          </div>
          <button onClick={() => speakHe(p.text, { rate: 0.85 })} className="group relative mx-auto mt-4 flex items-center justify-center gap-3 rounded-3xl bg-white/80 px-5 py-4 backdrop-blur-sm" title="הַשְׁמִיעוּ">
            <span className="font-display text-3xl font-bold leading-relaxed md:text-4xl">{p.text}</span>
            <Volume2 className="h-7 w-7 shrink-0 text-[var(--plum)] transition-transform group-hover:scale-110" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <button onClick={() => setPage((x) => Math.max(0, x - 1))} disabled={page === 0}
            className="btn-candy btn-paper inline-flex h-14 items-center gap-2 rounded-2xl px-5 text-lg disabled:opacity-40"><ArrowRight className="h-5 w-5" />אָחוֹרָה</button>
          <button onClick={() => { if (last) setPhase('quiz'); else setPage(page + 1) }}
            className={`btn-candy ${last ? 'btn-leaf' : 'btn-sun'} inline-flex h-14 items-center gap-2 rounded-2xl px-7 text-lg`}>
            {last ? 'לַשְּׁאֵלוֹת!' : 'הַבָּא'}<ArrowLeft className="h-5 w-5" />
          </button>
        </div>
      </div>
    )
  }

  // שאלות הבנה
  const q = questions[qi]
  const revealed = picked !== null
  const choose = (opt: string) => {
    if (revealed) return
    setPicked(opt)
    const ok = opt === q.correct
    session.record(ok)
    if (ok) praiseAloud()
    clearTimer()
    timer.current = window.setTimeout(() => {
      if (qi + 1 >= questions.length) {
        onComplete?.(live.current.correct, questions.length, live.current.score)
        setWallet(getStars()); setDoneMsg(praise()); cheerAloud(); burstConfetti(80); setPhase('done')
      } else { setQi(qi + 1); setPicked(null) }
    }, ok ? 1100 : 1800)
  }

  return (
    <div dir="rtl">
      <KidHeader session={session} wallet={wallet} />
      <ProgressDots total={questions.length} current={qi} />
      <div className="paper-card mb-5 flex items-center justify-center gap-3 rounded-3xl p-5">
        <Art name={revealed ? (picked === q.correct ? 'owl_cheer' : 'owl_oops') : 'owl_think'} fallback="🦉" className="h-auto w-16 shrink-0" />
        <button onClick={() => speakHe(q.q, { rate: 0.85 })} className="flex items-center gap-2">
          <span className="font-display text-2xl font-bold md:text-3xl">{q.q}</span>
          <Volume2 className="h-6 w-6 shrink-0 text-muted-foreground" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {q.opts.map((opt) => {
          const isCorrect = opt === q.correct, isPicked = picked === opt
          let cls = 'bg-card border-border hover:border-primary/40 shadow-[0_4px_0_var(--border)]'
          if (revealed && isCorrect) cls = 'animate-pop bg-[#E3F6E6] border-[var(--leaf)] text-[#2F7A3B] shadow-[0_4px_0_#3E9A4B]'
          else if (revealed && isPicked) cls = 'animate-shake bg-destructive/15 border-destructive text-destructive'
          return (
            <button key={opt} onClick={() => choose(opt)} disabled={revealed}
              className={`flex min-h-[4.5rem] items-center justify-center gap-2 rounded-2xl border-2 p-4 font-display text-2xl font-bold transition-all ${cls}`}>
              {revealed && isCorrect && <Check className="h-6 w-6" />}
              {revealed && isPicked && !isCorrect && <X className="h-6 w-6" />}
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}
