'use client'

import { useEffect, useRef, useState } from 'react'
import { useGameSession } from '@/hooks/useGameSession'
import { burstConfetti } from '@/lib/confetti'
import { getStars } from '@/lib/localProgress'
import { praiseAloud, cheerAloud } from '@/lib/speech'
import { KidHeader, DoneScreen, praise, type ReadingDone } from './kidUi'
import { Art } from '@/components/Art'

export interface MemoryPair {
  a: string
  b: string
}

interface Tile { id: number; pairId: number; label: string; side: 'a' | 'b' }

const MAX_PAIRS = 6

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function deal(pairs: MemoryPair[]): Tile[] {
  const chosen = shuffle(pairs).slice(0, MAX_PAIRS)
  const list: Tile[] = []
  chosen.forEach((p, i) => {
    list.push({ id: i * 2, pairId: i, label: p.a, side: 'a' })
    list.push({ id: i * 2 + 1, pairId: i, label: p.b, side: 'b' })
  })
  return shuffle(list)
}

/**
 * משחק זיכרון: קלפים סגולים = "שאלה" (תרגיל / מילה), קלפים כתומים = "תשובה".
 * הופכים קלף סגול וקלף כתום — אם הם זוג, הם נשארים פתוחים בירוק.
 */
export function Memory({ pairs, hint = 'מִצְאוּ זוּגוֹת מַתְאִימִים', onComplete }: { pairs: MemoryPair[]; hint?: string; onComplete?: ReadingDone }) {
  const session = useGameSession()
  const live = useRef(session)
  useEffect(() => { live.current = session })
  const [seed, setSeed] = useState(0)
  const [tiles, setTiles] = useState<Tile[] | null>(null)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- חלוקה אקראית בצד הלקוח בלבד
  useEffect(() => { setTiles(deal(pairs)) }, [pairs, seed])
  const [flipped, setFlipped] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [miss, setMiss] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [doneMsg, setDoneMsg] = useState('')
  const [wallet, setWallet] = useState(0)
  const timer = useRef<number | null>(null)
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current) }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- קריאת ארנק הכוכבים לאחר hydration
  useEffect(() => { setWallet(getStars()) }, [])

  if (pairs.length === 0) return null
  if (!tiles) return <div className="min-h-[24rem]" />
  const nPairs = tiles.length / 2

  if (done) {
    return <DoneScreen message={doneMsg} score={session.score} correct={nPairs} total={nPairs} wallet={wallet}
      onRestart={() => { session.reset(); setSeed((x) => x + 1); setFlipped([]); setMatched([]); setMiss([]); setBusy(false); setDone(false) }} />
  }

  const onFlip = (tile: Tile) => {
    if (busy || flipped.includes(tile.id) || matched.includes(tile.id)) return
    // שני קלפים מאותו צבע לא יכולים להיות זוג — מחליפים את הקלף הפתוח
    if (flipped.length === 1) {
      const first = tiles.find((x) => x.id === flipped[0])!
      if (first.side === tile.side) { setFlipped([tile.id]); return }
    }
    const nf = [...flipped, tile.id]
    setFlipped(nf)
    if (nf.length < 2) return
    setBusy(true)
    const a = tiles.find((x) => x.id === nf[0])!, b = tiles.find((x) => x.id === nf[1])!
    const isMatch = a.pairId === b.pairId
    if (!isMatch) setMiss(nf)
    timer.current = window.setTimeout(() => {
      if (isMatch) {
        const nm = [...matched, a.id, b.id]
        setMatched(nm)
        session.record(true)
        if (nm.length === tiles.length) {
          timer.current = window.setTimeout(() => {
            onComplete?.(live.current.correct, nPairs, live.current.score)
            setWallet(getStars()); setDoneMsg(praise()); cheerAloud(); burstConfetti(80); setDone(true)
          }, 700)
        } else praiseAloud()
      } else session.record(false)
      setFlipped([]); setMiss([]); setBusy(false)
    }, isMatch ? 450 : 1200)
  }

  return (
    <div dir="rtl">
      <KidHeader session={session} wallet={wallet} />

      {/* הסבר ברור איך משחקים */}
      <div className="mb-4 flex items-center justify-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-[0_4px_0_var(--border)]">
        <Art name="owl_point" fallback="🦉" className="h-auto w-12 shrink-0" />
        <div className="text-start leading-snug">
          <div className="font-display text-lg font-bold md:text-xl">{hint}</div>
          <div className="text-sm text-muted-foreground">
            הַפְכוּ קְלָף <b className="text-[var(--plum)]">סָגֹל</b> וּקְלָף <b className="text-[#E9772C]">כָּתֹם</b> — אִם הֵם מַתְאִימִים, הֵם נִשְׁאָרִים פְּתוּחִים!
          </div>
        </div>
        <div className="mr-auto shrink-0 rounded-2xl bg-secondary px-3 py-1.5 text-center font-display text-sm font-bold">
          {matched.length / 2}/{nPairs}<div className="text-[10px] font-semibold text-muted-foreground">זוּגוֹת</div>
        </div>
      </div>

      <div className="mx-auto grid max-w-2xl grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {tiles.map((tile, i) => {
          const isUp = flipped.includes(tile.id) || matched.includes(tile.id)
          const isMatched = matched.includes(tile.id)
          const isMiss = miss.includes(tile.id)
          const isA = tile.side === 'a'
          return (
            <button key={`${seed}-${tile.id}`} onClick={() => onFlip(tile)} disabled={isMatched || busy}
              aria-label={isUp ? tile.label : isA ? 'קלף שאלה סגור' : 'קלף תשובה סגור'}
              className="scene-in aspect-square [perspective:800px]" style={{ animationDelay: `${i * 0.03}s` }}>
              <span className={`relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] ${isUp ? '[transform:rotateY(180deg)]' : 'hover:-translate-y-1'}`}>
                {/* גב הקלף */}
                <span className={`absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-3xl border-4 border-white/60 text-white shadow-[0_6px_0_rgb(0_0_0/0.18)] [backface-visibility:hidden] ${isA ? 'bg-[linear-gradient(145deg,#9B7BE6,#6C4AB6)]' : 'bg-[linear-gradient(145deg,#FFB27A,#E9772C)]'}`}>
                  <span className="text-4xl drop-shadow md:text-5xl">{isA ? '❓' : '💡'}</span>
                  <span className="font-display text-sm font-bold opacity-90 md:text-base">{isA ? 'שְׁאֵלָה' : 'תְּשׁוּבָה'}</span>
                </span>
                {/* פני הקלף */}
                <span className={`absolute inset-0 flex items-center justify-center rounded-3xl border-4 p-2 text-center [backface-visibility:hidden] [transform:rotateY(180deg)] ${
                  isMatched ? 'border-[var(--leaf)] bg-[#E3F6E6] text-[#2F7A3B]' : isMiss ? 'animate-shake border-destructive bg-destructive/10' : isA ? 'border-[#9B7BE6] bg-card' : 'border-[#FFB27A] bg-card'}`}>
                  <span className={`font-display font-black leading-tight ${tile.label.length > 14 ? 'text-sm md:text-base' : tile.label.length > 7 ? 'text-lg md:text-xl' : 'text-2xl md:text-3xl'}`} dir="auto">{tile.label}</span>
                  {isMatched && <span className="absolute left-2 top-1.5 text-lg">✅</span>}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
