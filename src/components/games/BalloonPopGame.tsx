'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { useGameSession } from '@/hooks/useGameSession'
import { burstConfetti } from '@/lib/confetti'
import { getStars } from '@/lib/localProgress'
import { praiseAloud, cheerAloud, speakHe, voiceEnabled } from '@/lib/speech'
import { READING_CATEGORIES, confusable } from '@/lib/readingContent'
import { KidHeader, ProgressDots, DoneScreen, praise, type ReadingDone } from './kidUi'
import { WordImage } from './WordImage'
import { Art } from '@/components/Art'

/**
 * "פוצצו את הבלון" — בלונים צבעוניים עולים בשמיים, ופוצצים את הבלון הנכון.
 * - word:   רואים תמונה, ומוצאים את הבלון עם המילה (קריאה!)
 * - letter: הבלון עם האות שמבקשים
 * - number: הבלון עם המספר שמבקשים
 * בלון נכון שבורח למעלה — חוזר מלמטה. טעות: הבלון מתנדנד ואפשר לנסות שוב.
 */
export type BalloonKind = 'word' | 'letter' | 'number'

const LETTERS: [string, string][] = [
  ['א', 'אָלֶף'], ['ב', 'בֵּית'], ['ג', 'גִּימֶל'], ['ד', 'דָּלֶת'], ['ה', 'הֵא'], ['ו', 'וָו'], ['ז', 'זַיִן'], ['ח', 'חֵית'],
  ['ט', 'טֵית'], ['י', 'יוֹד'], ['כ', 'כַּף'], ['ל', 'לָמֶד'], ['מ', 'מֵם'], ['נ', 'נוּן'], ['ס', 'סָמֶךְ'], ['ע', 'עַיִן'],
  ['פ', 'פֵּא'], ['צ', 'צָדִי'], ['ק', 'קוֹף'], ['ר', 'רֵישׁ'], ['ש', 'שִׁין'], ['ת', 'תָּו'],
]
const COLORS = [
  ['#FF8A8A', '#E04848'], ['#FFD86B', '#E9A800'], ['#7FD68A', '#3E9A4B'],
  ['#7CC8F2', '#2F8FCB'], ['#B9A2F0', '#7A5AD0'], ['#FFB27A', '#E9772C'],
]
const ROUNDS = 8
const N = 6
const strip = (s: string) => s.replace(/[\u0591-\u05C7]/g, '')
const rnd = (a: number, b: number) => Math.random() * (b - a) + a
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

interface Balloon { id: string; label: string; ok: boolean; x: number; dur: number; delay: number; color: number }
interface Round { prompt: string; say: string; emoji?: string; balloons: Balloon[] }

/** המילים מהמאגר עד maxLen אותיות (בלי ניקוד), בלי כפילויות. */
function shortWords(maxLen: number) {
  const seen = new Set<string>()
  const out: { word: string; emoji: string }[] = []
  for (const c of READING_CATEGORIES) for (const it of c.items) {
    const k = strip(it.word)
    if (k.length <= maxLen && !seen.has(k)) { seen.add(k); out.push(it) }
  }
  return out
}

function makeRounds(kind: BalloonKind, max: number, maxLen: number): Round[] {
  const lanes = [3, 19, 35, 51, 67, 83]
  const build = (labels: string[], answer: string): Balloon[] => {
    const xs = shuffle(lanes)
    return shuffle(labels).map((label, i) => {
      const dur = rnd(9, 13)
      return { id: `${label}-${i}`, label, ok: label === answer, x: xs[i], dur, delay: -(dur * (0.12 + 0.6 * (i / (labels.length - 1))) + rnd(0, dur * 0.06)), color: i % COLORS.length }
    })
  }
  if (kind === 'word') {
    const pool = shuffle(shortWords(maxLen))
    return pool.slice(0, ROUNDS).map((t) => {
      const others = shuffle(pool.filter((w) => w.emoji !== t.emoji && !confusable(w.word, t.word))).slice(0, N - 1).map((w) => w.word)
      return { prompt: 'אֵיפֹה כָּתוּב?', say: 'פּוֹצְצוּ אֶת הַבָּלוֹן עִם הַמִּלָּה שֶׁל הַתְּמוּנָה', emoji: t.emoji, balloons: build([t.word, ...others], t.word) }
    })
  }
  if (kind === 'letter') {
    return shuffle(LETTERS).slice(0, ROUNDS).map(([ch, name]) => {
      const others = shuffle(LETTERS.filter(([c]) => c !== ch)).slice(0, N - 1).map(([c]) => c)
      return { prompt: `הָאוֹת ${name}`, say: `פּוֹצְצוּ אֶת הַבָּלוֹן עִם הָאוֹת ${name}`, balloons: build([ch, ...others], ch) }
    })
  }
  const nums = shuffle(Array.from({ length: max + 1 }, (_, i) => i))
  return nums.slice(0, ROUNDS).map((n) => {
    const others = shuffle(Array.from({ length: max + 1 }, (_, i) => i).filter((v) => v !== n)).slice(0, N - 1).map(String)
    return { prompt: `הַמִּסְפָּר ${n}`, say: `פּוֹצְצוּ אֶת הַבָּלוֹן עִם הַמִּסְפָּר ${n}`, balloons: build([String(n), ...others], String(n)) }
  })
}

export function BalloonPopGame({ kind, max = 10, maxLen = 4, onComplete }: { kind: BalloonKind; max?: number; maxLen?: number; onComplete?: ReadingDone }) {
  const session = useGameSession()
  const live = useRef(session)
  useEffect(() => { live.current = session })
  const [seed, setSeed] = useState(0)
  const [rounds, setRounds] = useState<Round[] | null>(null)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- הגרלה בצד הלקוח בלבד
  useEffect(() => { setRounds(makeRounds(kind, max, maxLen)) }, [kind, max, maxLen, seed])
  const [idx, setIdx] = useState(0)
  const [missed, setMissed] = useState(false)
  const [wobble, setWobble] = useState<string | null>(null)
  const [popped, setPopped] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [doneMsg, setDoneMsg] = useState('')
  const [wallet, setWallet] = useState(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)) }, [])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- קריאת ארנק הכוכבים לאחר hydration
  useEffect(() => { setWallet(getStars()) }, [])
  useEffect(() => { if (rounds && !done && voiceEnabled()) speakHe(rounds[idx].say, { rate: 0.9 }) }, [rounds, idx, done])

  if (!rounds) return <div className="min-h-[30rem]" />
  const r = rounds[idx]

  const tap = (b: Balloon) => {
    if (popped) return
    if (!b.ok) {
      if (!missed) { session.record(false); setMissed(true) }
      setWobble(b.id); later(() => setWobble(null), 600)
      return
    }
    if (!missed) session.record(true)
    setPopped(b.id); praiseAloud(); burstConfetti(25)
    later(() => {
      if (idx + 1 >= rounds.length) {
        onComplete?.(live.current.correct, rounds.length, live.current.score)
        setWallet(getStars()); setDoneMsg(praise()); cheerAloud(); burstConfetti(90); setDone(true)
      } else { setIdx(idx + 1); setMissed(false); setPopped(null) }
    }, 900)
  }

  if (done) {
    return <DoneScreen message={doneMsg} score={session.score} correct={session.correct} total={rounds.length} wallet={wallet}
      onRestart={() => { session.reset(); setSeed((x) => x + 1); setIdx(0); setMissed(false); setPopped(null); setDone(false) }} />
  }

  const isWord = kind === 'word'
  return (
    <div dir="rtl">
      <KidHeader session={session} wallet={wallet} />
      <ProgressDots total={rounds.length} current={idx} />

      {/* מה מחפשים */}
      <button key={`p-${idx}`} onClick={() => speakHe(r.say, { rate: 0.9 })}
        className="animate-pop mx-auto mb-3 flex w-fit items-center gap-3 rounded-3xl bg-card px-5 py-3 shadow-[0_4px_0_var(--border)]">
        <Art name="owl_point" fallback="🦉" className="h-auto w-12 shrink-0" />
        {r.emoji ? <WordImage emoji={r.emoji} size={64} /> : null}
        <span className="font-display text-2xl font-bold md:text-3xl">{r.prompt}</span>
        <Volume2 className="h-6 w-6 shrink-0 text-muted-foreground" />
      </button>

      {/* השמיים */}
      <div key={`sky-${idx}`} className="relative h-[28rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(180deg,#8FD3FF_0%,#C8ECFF_60%,#EAF8FF_100%)] shadow-[0_6px_0_var(--border)] md:h-[32rem]">
        <span aria-hidden className="cloud-drift absolute left-[8%] top-[10%] h-10 w-28 rounded-full bg-white/80 blur-[1px]" />
        <span aria-hidden className="cloud-drift absolute right-[10%] top-[38%] h-8 w-24 rounded-full bg-white/70 blur-[1px]" style={{ animationDelay: '-9s' }} />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-[linear-gradient(180deg,#A8E6B0,#7CCB88)]" />
        {r.balloons.map((b) => {
          const [c1, c2] = COLORS[b.color]
          const isPop = popped === b.id
          return (
            <div key={b.id} className="balloon-rise absolute w-[15%] min-w-[4.5rem] max-w-[7.5rem]"
              style={{ left: `${b.x}%`, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s`, animationPlayState: popped ? 'paused' : 'running' }}>
              <div className="balloon-sway" style={{ animationDuration: `${2.4 + b.color * 0.3}s` }}>
                <button onClick={() => tap(b)} aria-label={b.label} disabled={!!popped}
                  className={`relative block w-full transition-[transform,opacity] duration-300 ${isPop ? 'scale-[1.8] opacity-0' : ''} ${wobble === b.id ? 'animate-shake' : ''}`}>
                  <span className="flex aspect-[5/6] w-full items-center justify-center rounded-[50%_50%_46%_46%/55%_55%_45%_45%] shadow-[inset_-8px_-10px_0_rgb(0_0_0/0.12)]"
                    style={{ background: `radial-gradient(circle at 32% 28%, #ffffffcc 0 8%, ${c1} 9%, ${c2} 85%)` }}>
                    <span className={`rounded-2xl bg-white/90 font-display font-black leading-tight text-[var(--ink)] shadow-[0_2px_0_rgb(0_0_0/0.15)] ${isWord ? 'px-2 py-0.5 text-xl md:text-2xl' : 'px-2.5 text-4xl md:text-5xl'}`}>{b.label}</span>
                  </span>
                  <span aria-hidden className="mx-auto block h-2 w-3 -translate-y-0.5 rounded-b-md" style={{ background: c2 }} />
                  <svg aria-hidden viewBox="0 0 10 40" className="mx-auto h-10 w-2"><path d="M5 0 Q 1 10 5 20 T 5 40" stroke="#8a8a8a" strokeWidth="1" fill="none" /></svg>
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
