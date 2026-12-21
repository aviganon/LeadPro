'use client'

import { RotateCcw, Share2 } from 'lucide-react'
import { Art } from '@/components/Art'
import { useLocale } from '@/context/LocaleContext'
import { Button } from '@/components/ui/button'
import type { GameSession } from '@/hooks/useGameSession'
import { VoiceToggle } from './VoiceToggle'
import { shareScore } from '@/lib/share'

/** קריאה בסיום משחק: (correct, total, score). */
export interface ReadingDone { (correct: number, total: number, score: number): void }

/** מחמאות אקראיות — חיזוק חיובי לכיתה א'. */
export const PRAISE = ['כָּל הַכָּבוֹד!', 'מְעוּלֶה!', 'אַלּוּף/ה!', 'וָואו!', 'מַדְהִים!', 'יָפֶה מְאוֹד!', 'מָמָשׁ טוֹב!', 'אֵיזֶה כֵּיף!']
export function praise(): string { return PRAISE[Math.floor(Math.random() * PRAISE.length)] }

/** כותרת ניקוד גדולה וידידותית לילדים: ניקוד המשחק, רצף, וארנק הכוכבים המצטבר. */
export function KidHeader({ session, wallet }: { session: GameSession; wallet: number }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-center gap-2.5" dir="rtl">
      <div className="flex items-center gap-2 rounded-3xl bg-card px-4 py-2 shadow-[0_4px_0_var(--border)]">
        <Art name="reward_star" fallback="⭐" size={40} />
        <span key={session.score} className="animate-pop font-display text-4xl font-bold tabular-nums text-[var(--plum)]">{session.score}</span>
      </div>
      {session.streak > 1 && (
        <div className="animate-pop flex items-center gap-1.5 rounded-3xl bg-card px-4 py-2 shadow-[0_4px_0_var(--border)]">
          <Art name="reward_flame" fallback="🔥" size={34} />
          <span className="font-display text-2xl font-bold tabular-nums text-[var(--coral)]">{session.streak}</span>
        </div>
      )}
      <div className="flex items-center gap-1.5 rounded-3xl bg-card px-4 py-2 shadow-[0_4px_0_var(--border)]" title="כל הכוכבים שצברת">
        <Art name="reward_chest" fallback="🎁" size={34} />
        <span className="font-display text-xl font-bold tabular-nums">{wallet + session.score}</span>
      </div>
      <VoiceToggle className="!rounded-3xl !p-2.5" />
    </div>
  )
}

/** אבני שביל: מה כבר ענינו ומה נשאר. */
export function ProgressDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-center gap-1.5" dir="rtl">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`rounded-full transition-all duration-300 ${
            i < current ? 'h-3.5 w-3.5 bg-[var(--leaf)] shadow-[0_2px_0_#3E9A4B]' : i === current ? 'h-5 w-5 bg-[var(--sun)] shadow-[0_2px_0_#C99A1B] ring-4 ring-[var(--sun)]/30' : 'h-3.5 w-3.5 bg-[#E8DCC4]'
          }`}
        />
      ))}
      <span className="mr-1.5 text-sm font-semibold text-muted-foreground">נשארו {Math.max(0, total - current)}</span>
    </div>
  )
}

/** מסך סיום חגיגי משותף — מחמאה, כוכבי המשחק, וסך הכוכבים המצטבר. */
export function DoneScreen({ message, score, correct, total, wallet, onRestart }: { message: string; score: number; correct: number; total: number; wallet: number; onRestart: () => void }) {
  const { t } = useLocale()
  return (
    <div className="animate-pop mx-auto max-w-md py-6 text-center">
      <div className="relative mx-auto mb-2 w-44">
        <div className="owl-hop"><Art name="owl_trophy" fallback="🎉" className="h-auto w-full" /></div>
        <Art name="reward_star" fallback="⭐" className="bob absolute -right-6 top-2 h-12 w-12" />
        <Art name="reward_star" fallback="⭐" className="bob absolute -left-4 top-10 h-9 w-9" />
      </div>
      <h3 className="mb-1 font-display text-4xl font-bold text-[var(--plum)]" dir="rtl">{message}</h3>
      <p className="mb-4 font-semibold text-muted-foreground" dir="rtl">{correct}/{total} תשובות נכונות</p>
      <div className="mb-3 flex items-center justify-center gap-3" dir="rtl">
        <div className="shine flex items-center gap-2 rounded-3xl bg-[var(--sun)] px-6 py-3 shadow-[0_5px_0_#C99A1B]">
          <Art name="reward_star" fallback="⭐" size={40} />
          <span className="font-display text-4xl font-bold text-[#4A3000]">+{score}</span>
        </div>
      </div>
      <div className="mb-6 flex items-center justify-center gap-2 text-lg font-bold text-[var(--ink)]" dir="rtl">
        <Art name="reward_chest" fallback="🎁" size={36} />
        <span>עכשיו יש לך {wallet} כוכבים!</span>
      </div>
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <Button onClick={onRestart} size="lg" className="rounded-2xl text-lg"><RotateCcw className="w-5 h-5 ml-2" />{t('game.again')}</Button>
        <Button onClick={() => void shareScore(wallet)} size="lg" className="btn-leaf rounded-2xl text-lg">
          <Share2 className="w-5 h-5 ml-2" />שתפו בוואטסאפ
        </Button>
      </div>
    </div>
  )
}
