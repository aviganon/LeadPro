'use client'

import { useEffect, useRef, useState } from 'react'
import { RotateCcw, Check, X, BookOpen, Gamepad2 } from 'lucide-react'
import { useGameSession } from '@/hooks/useGameSession'
import { burstConfetti } from '@/lib/confetti'
import { getStars } from '@/lib/localProgress'
import { praiseAloud, cheerAloud } from '@/lib/speech'
import { KidHeader, ProgressDots, DoneScreen, praise, type ReadingDone } from './kidUi'
import { Art } from '@/components/Art'

export interface FlashCard {
  front: string
  back: string
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const MAX_ROUNDS = 10
interface Round { card: FlashCard; options: string[] }

function makeRounds(cards: FlashCard[]): Round[] {
  const backs = [...new Set(cards.map((c) => c.back))]
  return shuffle(cards).slice(0, MAX_ROUNDS).map((card) => {
    // מסיחים: תשובות של כרטיסים אחרים (שונות מהתשובה הנכונה)
    const others = shuffle(backs.filter((b) => b !== card.back)).slice(0, 3)
    return { card, options: shuffle([card.back, ...others]) }
  })
}

/**
 * כרטיסיות — ברירת המחדל היא משחק: רואים את הכרטיס ובוחרים את התשובה מתוך 4.
 * "מצב שינון" (הפיכת כרטיסים) נשאר כאפשרות למי שרוצה לחזור על החומר.
 */
export function Flashcards({ cards, ask = 'מָה הַתְּשׁוּבָה?', onComplete }: { cards: FlashCard[]; ask?: string; onComplete?: ReadingDone }) {
  const canQuiz = new Set(cards.map((c) => c.back)).size >= 4
  const [mode, setMode] = useState<'quiz' | 'study'>(canQuiz ? 'quiz' : 'study')
  if (cards.length === 0) return null
  return (
    <div dir="rtl">
      {canQuiz && (
        <div className="mb-4 flex justify-center">
          <div className="inline-flex rounded-2xl bg-secondary p-1 text-sm font-bold">
            <button onClick={() => setMode('quiz')} className={`flex items-center gap-1.5 rounded-xl px-4 py-2 ${mode === 'quiz' ? 'bg-card shadow' : 'text-muted-foreground'}`}><Gamepad2 className="h-4 w-4" />משחק</button>
            <button onClick={() => setMode('study')} className={`flex items-center gap-1.5 rounded-xl px-4 py-2 ${mode === 'study' ? 'bg-card shadow' : 'text-muted-foreground'}`}><BookOpen className="h-4 w-4" />שינון</button>
          </div>
        </div>
      )}
      {mode === 'quiz' ? <CardQuiz cards={cards} ask={ask} onComplete={onComplete} /> : <CardStudy cards={cards} />}
    </div>
  )
}

function CardQuiz({ cards, ask, onComplete }: { cards: FlashCard[]; ask: string; onComplete?: ReadingDone }) {
  const session = useGameSession()
  const live = useRef(session)
  useEffect(() => { live.current = session })
  const [seed, setSeed] = useState(0)
  const [rounds, setRounds] = useState<Round[] | null>(null)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- הגרלה בצד הלקוח בלבד
  useEffect(() => { setRounds(makeRounds(cards)) }, [cards, seed])
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [doneMsg, setDoneMsg] = useState('')
  const [wallet, setWallet] = useState(0)
  const timer = useRef<number | null>(null)
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current) }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- קריאת ארנק הכוכבים לאחר hydration
  useEffect(() => { setWallet(getStars()) }, [])

  if (!rounds) return <div className="min-h-[20rem]" />
  if (done) {
    return <DoneScreen message={doneMsg} score={session.score} correct={session.correct} total={rounds.length} wallet={wallet}
      onRestart={() => { session.reset(); setSeed((x) => x + 1); setIdx(0); setPicked(null); setDone(false) }} />
  }
  const r = rounds[idx]
  const revealed = picked !== null

  const choose = (opt: string) => {
    if (revealed) return
    setPicked(opt)
    const ok = opt === r.card.back
    session.record(ok)
    if (ok) praiseAloud()
    timer.current = window.setTimeout(() => {
      if (idx + 1 >= rounds.length) {
        onComplete?.(live.current.correct, rounds.length, live.current.score)
        setWallet(getStars()); setDoneMsg(praise()); cheerAloud(); burstConfetti(80); setDone(true)
      } else { setIdx(idx + 1); setPicked(null) }
    }, ok ? 900 : 1800)
  }

  return (
    <div>
      <KidHeader session={session} wallet={wallet} />
      <ProgressDots total={rounds.length} current={idx} />
      <div key={idx} className="animate-pop paper-card mb-5 rounded-[2rem] p-6 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <Art name={revealed ? (picked === r.card.back ? 'owl_cheer' : 'owl_oops') : 'owl_think'} fallback="🦉" className="h-auto w-12" />
          <span className="font-display text-xl font-bold text-muted-foreground">{ask}</span>
        </div>
        <div className="font-display text-4xl font-black md:text-5xl" dir="auto">{r.card.front}</div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {r.options.map((opt) => {
          const isAns = opt === r.card.back, isPicked = opt === picked
          let cls = 'bg-card border-border shadow-[0_5px_0_var(--border)] hover:-translate-y-0.5'
          if (revealed && isAns) cls = 'animate-pop bg-[#E3F6E6] border-[var(--leaf)] text-[#2F7A3B] shadow-[0_5px_0_#3E9A4B]'
          else if (revealed && isPicked) cls = 'animate-shake bg-destructive/15 border-destructive text-destructive'
          return (
            <button key={opt} onClick={() => choose(opt)} disabled={revealed} dir="auto"
              className={`min-h-[4.5rem] rounded-3xl border-2 px-4 py-3 font-display text-2xl font-bold transition-all md:text-3xl ${cls}`}>
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** מצב שינון — הופכים את הכרטיס ומסמנים "ידעתי / לא ידעתי". */
function CardStudy({ cards }: { cards: FlashCard[] }) {
  const [deck, setDeck] = useState<FlashCard[] | null>(null)
  useEffect(() => { setDeck(shuffle(cards)) }, [cards])
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState(0)
  const [done, setDone] = useState(false)
  if (!deck) return <div className="min-h-[16rem]" />
  const card = deck[idx]

  const next = (k: boolean) => {
    if (k) setKnown((n) => n + 1)
    if (idx + 1 >= deck.length) { setDone(true); burstConfetti(50); return }
    setIdx(idx + 1); setFlipped(false)
  }

  if (done) {
    return (
      <div className="animate-pop py-8 text-center">
        <Art name="owl_read" fallback="📖" className="mx-auto mb-3 h-auto w-28" />
        <h3 className="mb-1 font-display text-2xl font-bold">סיימתם לעבור על כל הכרטיסים!</h3>
        <p className="mb-5 text-muted-foreground">ידעתם {known} מתוך {deck.length}. עכשיו נסו את מצב המשחק 🎮</p>
        <button onClick={() => { setDeck(shuffle(cards)); setIdx(0); setFlipped(false); setKnown(0); setDone(false) }}
          className="btn-candy btn-paper inline-flex h-12 items-center gap-2 rounded-2xl px-6"><RotateCcw className="h-4 w-4" />עוד סיבוב</button>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-2 text-center text-sm text-muted-foreground">{idx + 1} / {deck.length}</div>
      <button onClick={() => setFlipped((f) => !f)}
        className={`mb-4 flex min-h-[14rem] w-full items-center justify-center rounded-[2rem] border-2 p-8 text-center transition-colors ${flipped ? 'border-[var(--leaf)] bg-[#E3F6E6]' : 'paper-card border-border'}`}>
        <div className="animate-pop" key={flipped ? 'b' : 'f'}>
          <div className="font-display text-3xl font-bold md:text-4xl" dir="auto">{flipped ? card.back : card.front}</div>
          <div className="mt-4 text-sm text-muted-foreground">{flipped ? 'זו התשובה' : 'חשבו על התשובה — ולחצו כדי להפוך'}</div>
        </div>
      </button>
      {flipped ? (
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => next(false)} className="btn-candy btn-paper flex h-12 items-center justify-center gap-2 rounded-2xl text-destructive"><X className="h-4 w-4" />לא ידעתי</button>
          <button onClick={() => next(true)} className="btn-candy btn-leaf flex h-12 items-center justify-center gap-2 rounded-2xl"><Check className="h-4 w-4" />ידעתי</button>
        </div>
      ) : (
        <button onClick={() => setFlipped(true)} className="btn-candy btn-sun h-12 w-full rounded-2xl">הפכו את הכרטיס</button>
      )}
    </div>
  )
}
