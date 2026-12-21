'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { useGameSession } from '@/hooks/useGameSession'
import { burstConfetti } from '@/lib/confetti'
import { getStars } from '@/lib/localProgress'
import { praiseAloud, cheerAloud, speakHe, voiceEnabled } from '@/lib/speech'
import { KidHeader, ProgressDots, DoneScreen, praise, type ReadingDone } from './kidUi'
import { Art, type ArtName } from '@/components/Art'

/**
 * "האכילו את המפלצת" — המפלצת מבקשת אות / מספר / תוצאה של תרגיל,
 * הילד לוחץ על העוגייה הנכונה והיא עפה לתוך הפה.
 * - letter: אותיות א'–ת' (שם האות מוקרא)
 * - number: מספרים 0..max
 * - sum:    תרגיל חיבור/חיסור, העוגייה עם התוצאה
 * - mult:   לוח הכפל עד max × max
 * טעות לא נגמרת בכישלון: המפלצת עושה "איכס" ואפשר לנסות שוב (הניקוד נספר רק בניסיון הראשון).
 */
export type MonsterKind = 'letter' | 'number' | 'sum' | 'mult'

const LETTERS: [string, string][] = [
  ['א', 'אָלֶף'], ['ב', 'בֵּית'], ['ג', 'גִּימֶל'], ['ד', 'דָּלֶת'], ['ה', 'הֵא'], ['ו', 'וָו'], ['ז', 'זַיִן'], ['ח', 'חֵית'],
  ['ט', 'טֵית'], ['י', 'יוֹד'], ['כ', 'כַּף'], ['ל', 'לָמֶד'], ['מ', 'מֵם'], ['נ', 'נוּן'], ['ס', 'סָמֶךְ'], ['ע', 'עַיִן'],
  ['פ', 'פֵּא'], ['צ', 'צָדִי'], ['ק', 'קוֹף'], ['ר', 'רֵישׁ'], ['ש', 'שִׁין'], ['ת', 'תָּו'],
]
const COOKIE = [
  'radial-gradient(circle at 35% 30%,#FFE9A6,#F6B93B 70%)',
  'radial-gradient(circle at 35% 30%,#FFC9C9,#FF6B6B 70%)',
  'radial-gradient(circle at 35% 30%,#CFF5D5,#4CAF50 70%)',
  'radial-gradient(circle at 35% 30%,#CDEBFF,#3FA7E0 70%)',
  'radial-gradient(circle at 35% 30%,#E5DAFF,#8E6FD8 70%)',
]
const ROUNDS = 10
const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

interface Round { ask: string; say: string; answer: string; options: string[] }

function makeRounds(kind: MonsterKind, max: number): Round[] {
  const out: Round[] = []
  if (kind === 'letter') {
    for (const [ch, name] of shuffle(LETTERS).slice(0, ROUNDS)) {
      const others = shuffle(LETTERS.filter(([c]) => c !== ch)).slice(0, 3).map(([c]) => c)
      out.push({ ask: `אֶת הָאוֹת ${name}`, say: `אֲנִי רוֹצֶה אֶת הָאוֹת ${name}`, answer: ch, options: shuffle([ch, ...others]) })
    }
    return out
  }
  const used = new Set<string>()
  while (out.length < ROUNDS) {
    let ask = '', say = '', ans = 0
    if (kind === 'mult') {
      const a = rnd(2, max), b = rnd(2, max); ans = a * b
      ask = `\u2066${a} × ${b}\u2069`; say = `כַּמָּה זֶה ${a} כָּפוּל ${b}?`
      if (used.has(ask)) continue
      used.add(ask)
      // מסיחים "שכנים" בלוח הכפל — הטעויות הנפוצות
      const near = shuffle([a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ans + 1, ans - 1, ans + 10]).filter((v) => v > 0 && v !== ans)
      const opts = [...new Set(near)].slice(0, 3)
      out.push({ ask, say, answer: String(ans), options: shuffle([ans, ...opts].map(String)) })
      continue
    }
    if (kind === 'number') {
      ans = rnd(0, max); ask = `אֶת הַמִּסְפָּר ${ans}`; say = `אֲנִי רוֹצֶה אֶת הַמִּסְפָּר ${ans}`
    } else if (Math.random() < 0.6) {
      const a = rnd(1, max - 1), b = rnd(1, max - a); ans = a + b
      ask = `\u2066${a} + ${b}\u2069`; say = `כַּמָּה זֶה ${a} וְעוֹד ${b}?`
    } else {
      const a = rnd(2, max), b = rnd(1, a - 1); ans = a - b
      ask = `\u2066${a} − ${b}\u2069`; say = `כַּמָּה זֶה ${a} פָּחוֹת ${b}?`
    }
    if (used.has(ask) && used.size < max) continue
    used.add(ask)
    const opts = new Set<number>([ans])
    for (const d of shuffle([-3, -2, -1, 1, 2, 3])) { const v = ans + d; if (v >= 0 && opts.size < 4) opts.add(v) }
    out.push({ ask, say, answer: String(ans), options: shuffle([...opts].map(String)) })
  }
  return out
}

type Pose = 'idle' | 'open' | 'happy' | 'yuck'
const POSE_ART: Record<Pose, ArtName> = { idle: 'monster_idle', open: 'monster_open', happy: 'monster_happy', yuck: 'monster_yuck' }

export function FeedMonsterGame({ kind, max = 10, onComplete }: { kind: MonsterKind; max?: number; onComplete?: ReadingDone }) {
  const session = useGameSession()
  const live = useRef(session)
  useEffect(() => { live.current = session })
  const [seed, setSeed] = useState(0)
  const [rounds, setRounds] = useState<Round[] | null>(null)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- הגרלה בצד הלקוח בלבד
  useEffect(() => { setRounds(makeRounds(kind, max)) }, [kind, max, seed])
  const [idx, setIdx] = useState(0)
  const [pose, setPose] = useState<Pose>('idle')
  const [tried, setTried] = useState<string[]>([])
  const [flying, setFlying] = useState<{ opt: string; dx: number; dy: number } | null>(null)
  const [done, setDone] = useState(false)
  const [doneMsg, setDoneMsg] = useState('')
  const [wallet, setWallet] = useState(0)
  const mouth = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)) }, [])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- קריאת ארנק הכוכבים לאחר hydration
  useEffect(() => { setWallet(getStars()) }, [])
  useEffect(() => { if (rounds && !done && voiceEnabled()) speakHe(rounds[idx].say, { rate: 0.9 }) }, [rounds, idx, done])

  if (!rounds) return <div className="min-h-[24rem]" />
  const r = rounds[idx]
  const busy = flying !== null

  const pick = (opt: string, el: HTMLElement) => {
    if (busy || tried.includes(opt)) return
    const first = tried.length === 0
    if (opt !== r.answer) {
      if (first) session.record(false)
      setTried((t) => [...t, opt]); setPose('yuck')
      if (voiceEnabled()) speakHe('אִיכְס! נַסּוּ שׁוּב', { rate: 1 })
      later(() => setPose('idle'), 1100)
      return
    }
    if (first) session.record(true)
    const a = el.getBoundingClientRect(), m = mouth.current?.getBoundingClientRect()
    const dx = m ? m.left + m.width / 2 - (a.left + a.width / 2) : 0
    const dy = m ? m.top + m.height * 0.55 - (a.top + a.height / 2) : -200
    setPose('open'); setFlying({ opt, dx, dy })
    later(() => { setPose('happy'); praiseAloud() }, 650)
    later(() => {
      if (idx + 1 >= rounds.length) {
        onComplete?.(live.current.correct, rounds.length, live.current.score)
        setWallet(getStars()); setDoneMsg(praise()); cheerAloud(); burstConfetti(90); setDone(true)
      } else { setIdx(idx + 1); setTried([]); setFlying(null); setPose('idle') }
    }, 1700)
  }

  if (done) {
    return <DoneScreen message={doneMsg} score={session.score} correct={session.correct} total={rounds.length} wallet={wallet}
      onRestart={() => { session.reset(); setSeed((x) => x + 1); setIdx(0); setTried([]); setFlying(null); setPose('idle'); setDone(false) }} />
  }

  return (
    <div dir="rtl">
      <KidHeader session={session} wallet={wallet} />
      <ProgressDots total={rounds.length} current={idx} />

      <div className="relative mb-5 overflow-hidden rounded-[2rem] bg-[linear-gradient(180deg,#BFE6FF_0%,#E4F4FF_55%,#CFF5D5_56%,#A8E6B0_100%)] p-5 shadow-[0_6px_0_var(--border)]">
        {/* בועת דיבור */}
        <button onClick={() => speakHe(r.say, { rate: 0.9 })}
          className="animate-pop relative z-10 mx-auto mb-2 flex w-fit items-center gap-2 rounded-3xl bg-white px-5 py-3 shadow-[0_4px_0_var(--border)]" key={`ask-${idx}`}>
          <span className="font-display text-2xl font-bold md:text-3xl">אֲנִי רוֹצֶה <span className="text-[var(--coral)]">{r.ask}</span>!</span>
          <Volume2 className="h-6 w-6 shrink-0 text-muted-foreground" />
          <span aria-hidden className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-white" />
        </button>
        {/* המפלצת */}
        <div ref={mouth} className="relative mx-auto h-44 w-44 md:h-52 md:w-52">
          <div className={`h-full w-full ${pose === 'yuck' ? 'animate-shake' : pose === 'happy' ? 'owl-hop' : 'owl-idle'}`}>
            <Art name={POSE_ART[pose]} fallback={pose === 'yuck' ? '🤢' : pose === 'happy' ? '😋' : '👾'} className="h-full w-full" />
          </div>
        </div>
      </div>

      {/* העוגיות */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {r.options.map((opt, i) => {
          const isFly = flying?.opt === opt
          const wrong = tried.includes(opt)
          return (
            <div key={`${idx}-${opt}`} className="scene-in" style={{ animationDelay: `${i * 0.08}s` }}>
            <button onClick={(e) => pick(opt, e.currentTarget)} disabled={busy || wrong}
              aria-label={opt}
              className={`mx-auto flex aspect-square w-full max-w-[9rem] items-center justify-center rounded-full border-4 border-white/70 font-display text-6xl font-black text-[var(--ink)] shadow-[0_6px_0_rgb(0_0_0/0.15)] ${wrong ? 'animate-shake opacity-40 grayscale' : 'hover:-translate-y-1'} ${isFly ? 'z-50' : ''}`}
              style={{
                background: COOKIE[i % COOKIE.length],
                transition: 'transform 0.6s cubic-bezier(.5,-0.3,.7,1), opacity 0.6s',
                transform: isFly ? `translate(${flying.dx}px, ${flying.dy}px) scale(0.25) rotate(-200deg)` : undefined,
                opacity: isFly ? 0.2 : undefined,
              }}>
              <span className="drop-shadow-[0_2px_0_rgb(255_255_255/0.7)]">{opt}</span>
            </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
