'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { useGameSession } from '@/hooks/useGameSession'
import { WordImage } from './WordImage'
import { burstConfetti } from '@/lib/confetti'
import { getStars } from '@/lib/localProgress'
import { praiseAloud, cheerAloud, speakHe, voiceEnabled } from '@/lib/speech'
import { KidHeader, ProgressDots, DoneScreen, praise, type ReadingDone } from './kidUi'
import { Art } from '@/components/Art'

/**
 * חשבון בתמונות לכיתות א'–ב':
 * - count   — כמה יש? סופרים ציורים
 * - add     — שתי קבוצות, כמה ביחד?
 * - sub     — חלק מהציורים "עפים", כמה נשארו?
 * - compare — איפה יש יותר?
 * הכול נוצר אקראית בכל משחק; התשובה מחושבת.
 */
export type PicMathMode = 'count' | 'add' | 'sub' | 'compare'

const ITEMS = ['🍎', '⭐', '🐟', '🎈', '🍓', '🐥', '🌸', '⚽', '🍪', '🦋', '🚗', '🍌']
const ROUNDS = 10
const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

interface Round { item: string; a: number; b: number; answer: number; options: number[] }

const PROMPT: Record<PicMathMode, string> = {
  count: 'כַּמָּה יֵשׁ?',
  add: 'כַּמָּה בְּיַחַד?',
  sub: 'כַּמָּה נִשְׁאֲרוּ?',
  compare: 'אֵיפֹה יֵשׁ יוֹתֵר?',
}

function makeRound(mode: PicMathMode, max: number): Round {
  const item = ITEMS[rnd(0, ITEMS.length - 1)]
  let a = 0, b = 0, answer = 0
  if (mode === 'count') { a = rnd(1, max); answer = a }
  else if (mode === 'add') { a = rnd(1, max - 1); b = rnd(1, max - a); answer = a + b }
  else if (mode === 'sub') { a = rnd(2, max); b = rnd(1, a - 1); answer = a - b }
  else { a = rnd(1, max); do { b = rnd(1, max) } while (b === a); answer = a > b ? 0 : 1 }
  if (mode === 'compare') return { item, a, b, answer, options: [0, 1] }
  const opts = new Set<number>([answer])
  for (const d of shuffle([-2, -1, 1, 2, 3])) { const v = answer + d; if (v >= 0 && v <= max + 2 && opts.size < 4) opts.add(v) }
  let k = 4; while (opts.size < 4) opts.add(answer + k++)
  return { item, a, b, answer, options: shuffle([...opts]) }
}

/** קבוצת ציורים בגריד, עם הופעה מונפשת; crossed = כמה מהסוף "עפים". */
function Group({ item, n, crossed = 0, size }: { item: string; n: number; crossed?: number; size: number }) {
  return (
    <div className="flex max-w-[22rem] flex-wrap items-center justify-center gap-1.5">
      {Array.from({ length: n }).map((_, i) => {
        const gone = i >= n - crossed
        return (
          <span key={i} className="scene-in relative inline-block" style={{ animationDelay: `${i * 0.06}s` }}>
            <span className={`inline-block transition-all duration-700 ${gone ? 'translate-y-[-14px] rotate-12 opacity-30 grayscale' : 'bob'}`} style={{ animationDelay: `${(i % 5) * 0.3}s` }}>
              <WordImage emoji={item} size={size} />
            </span>
            {gone && <span className="absolute inset-0 flex items-center justify-center text-3xl font-black text-[var(--coral)]">✕</span>}
          </span>
        )
      })}
    </div>
  )
}

export function PicMathGame({ mode, max = 10, onComplete }: { mode: PicMathMode; max?: number; onComplete?: ReadingDone }) {
  const session = useGameSession()
  const live = useRef(session)
  useEffect(() => { live.current = session })
  const [seed, setSeed] = useState(0)
  // הסבבים מוגרלים רק בדפדפן (אחרת יש אי-התאמה בין השרת לדפדפן)
  const [rounds, setRounds] = useState<Round[] | null>(null)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- הגרלה בצד הלקוח בלבד
  useEffect(() => { setRounds(Array.from({ length: ROUNDS }, () => makeRound(mode, max))) }, [mode, max, seed])
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const [doneMsg, setDoneMsg] = useState('')
  const [wallet, setWallet] = useState(0)
  const timer = useRef<number | null>(null)
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current) }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- קריאת ארנק הכוכבים לאחר hydration
  useEffect(() => { setWallet(getStars()) }, [])
  useEffect(() => { if (!done && voiceEnabled()) speakHe(PROMPT[mode], { rate: 0.9 }) }, [idx, done, mode])

  if (!rounds) return <div className="min-h-[24rem]" />
  const r = rounds[idx]
  const revealed = picked !== null
  const size = (mode === 'count' ? r.a : r.a + r.b) > 12 ? 40 : 52

  const choose = (v: number) => {
    if (revealed) return
    setPicked(v)
    const ok = v === r.answer
    session.record(ok)
    if (ok) praiseAloud()
    timer.current = window.setTimeout(() => {
      if (idx + 1 >= rounds.length) {
        onComplete?.(live.current.correct, rounds.length, live.current.score)
        setWallet(getStars()); setDoneMsg(praise()); cheerAloud(); burstConfetti(80); setDone(true)
      } else { setIdx(idx + 1); setPicked(null) }
    }, ok ? 1000 : 1900)
  }

  if (done) {
    return <DoneScreen message={doneMsg} score={session.score} correct={session.correct} total={rounds.length} wallet={wallet}
      onRestart={() => { session.reset(); setSeed((x) => x + 1); setIdx(0); setPicked(null); setDone(false) }} />
  }

  const numBtn = (v: number) => {
    const isAns = v === r.answer, isPicked = v === picked
    let cls = 'bg-card border-border shadow-[0_5px_0_var(--border)] hover:-translate-y-0.5'
    if (revealed && isAns) cls = 'animate-pop bg-[#E3F6E6] border-[var(--leaf)] text-[#2F7A3B] shadow-[0_5px_0_#3E9A4B]'
    else if (revealed && isPicked) cls = 'animate-shake bg-destructive/15 border-destructive text-destructive'
    return (
      <button key={v} onClick={() => choose(v)} disabled={revealed}
        className={`h-20 rounded-3xl border-2 font-display text-5xl font-black tabular-nums transition-all ${cls}`}>{v}</button>
    )
  }

  return (
    <div dir="rtl">
      <KidHeader session={session} wallet={wallet} />
      <ProgressDots total={rounds.length} current={idx} />

      <div key={idx} className="paper-card mb-5 rounded-[2rem] p-5">
        <div className="mb-4 flex items-center justify-center gap-3">
          <Art name={revealed ? (picked === r.answer ? 'owl_cheer' : 'owl_oops') : 'owl_think'} fallback="🦉" className="h-auto w-14 shrink-0" />
          <button onClick={() => speakHe(PROMPT[mode], { rate: 0.9 })} className="flex items-center gap-2">
            <span className="font-display text-3xl font-bold md:text-4xl">{PROMPT[mode]}</span>
            <Volume2 className="h-6 w-6 text-muted-foreground" />
          </button>
        </div>

        {mode === 'count' && <div className="flex justify-center rounded-3xl bg-[linear-gradient(160deg,#E4F4FF,#BFE6FF)] p-5"><Group item={r.item} n={r.a} size={size} /></div>}

        {mode === 'add' && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-3xl bg-[linear-gradient(160deg,#FFF3C4,#FFE08A)] p-5" dir="ltr">
            <div className="rounded-2xl bg-white/70 p-3"><Group item={r.item} n={r.a} size={size} /></div>
            <span className="font-display text-5xl font-black text-[var(--plum)]">+</span>
            <div className="rounded-2xl bg-white/70 p-3"><Group item={r.item} n={r.b} size={size} /></div>
            {revealed && <span className="animate-pop font-display text-4xl font-black text-[var(--ink)]">= {r.answer}</span>}
          </div>
        )}

        {mode === 'sub' && (
          <div className="flex flex-col items-center gap-2 rounded-3xl bg-[linear-gradient(160deg,#FFE3E3,#FFC2C2)] p-5">
            <Group item={r.item} n={r.a} crossed={r.b} size={size} />
            <span className="font-display text-xl font-bold text-[var(--ink)]/80" dir="ltr">{r.a} − {r.b} {revealed ? `= ${r.answer}` : '= ?'}</span>
          </div>
        )}

        {mode === 'compare' && (
          <div className="grid grid-cols-2 gap-3">
            {[r.a, r.b].map((n, side) => {
              const isAns = side === r.answer, isPicked = picked === side
              let ring = 'border-border hover:-translate-y-0.5 shadow-[0_5px_0_var(--border)]'
              if (revealed && isAns) ring = 'animate-pop border-[var(--leaf)] bg-[#E3F6E6] shadow-[0_5px_0_#3E9A4B]'
              else if (revealed && isPicked) ring = 'animate-shake border-destructive bg-destructive/10'
              return (
                <button key={side} onClick={() => choose(side)} disabled={revealed}
                  className={`flex min-h-[10rem] flex-col items-center justify-center gap-2 rounded-3xl border-2 bg-card p-3 transition-all ${ring}`}>
                  <Group item={r.item} n={n} size={n > 9 ? 34 : 44} />
                  {revealed && <span className="font-display text-3xl font-black">{n}</span>}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {mode !== 'compare' && <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{r.options.map(numBtn)}</div>}
    </div>
  )
}
