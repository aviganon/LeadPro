'use client'

import { Quiz } from './Quiz'
import { Flashcards, type FlashCard } from './Flashcards'
import { Memory, type MemoryPair } from './Memory'
import { ReadingGame, type ReadingMode } from './ReadingGame'
import { SentenceGame, OrderSentence, type SentenceMode } from './SentenceGame'
import { RhymeGame, SyllableGame } from './RhymeSyllableGame'
import { BalloonPopGame, type BalloonKind } from './BalloonPopGame'
import { FeedMonsterGame, type MonsterKind } from './FeedMonsterGame'
import { PicMathGame, type PicMathMode } from './PicMathGame'
import { StoryGame } from './StoryGame'
import type { Story } from '@/lib/content/stories'
import type { ReadCategory, ReadSentence, RhymeWord, SyllableWord } from '@/lib/readingContent'
import type { Game, Question } from '@/types'
import { addStars, addQuizResult, recordPlayDay } from '@/lib/localProgress'
import { incrementUserStars } from '@/lib/db'
import { useAuth } from '@/context/AuthContext'
import { toast } from 'sonner'
import { useState } from 'react'
import { CertificateDialog, crossedMilestone } from '@/components/Certificate'
import { getStars } from '@/lib/localProgress'

/**
 * מציג משחק לפי הסוג שלו. תצורת המשחק נשמרת ב-game.config:
 * - quiz: { questions?: Question[] } (אם ריק — משתמש במאגר השאלות של המקצוע)
 * - flashcards: { cards: { front, back }[] }
 * - memory: { pairs: { a, b }[] }
 */
export function GamePlayer(props: { game: Game; questionBank: Question[] }) {
  const { user } = useAuth()
  const [cert, setCert] = useState<number | null>(null)
  return (
    <>
      <GamePlayerInner {...props} onMilestone={setCert} />
      {cert !== null && (
        <CertificateDialog open onOpenChange={(v) => { if (!v) setCert(null) }} milestone={cert} defaultName={user?.name?.split(' ')[0]} />
      )}
    </>
  )
}

function GamePlayerInner({ game, questionBank, onMilestone }: { game: Game; questionBank: Question[]; onMilestone: (m: number) => void }) {
  const config = game.config ?? {}
  const { user } = useAuth()

  // סיום משחק → צובר נקודות לארנק הכוכבים המתמשך + מעדכן התקדמות במקצוע.
  // אם המשתמש מחובר — מסנכרן את הכוכבים גם לחשבון ב-Firestore (נשמר בין מכשירים).
  const finish = (correct: number, total: number, score: number) => {
    const before = getStars()
    const after = addStars(score)
    const m = crossedMilestone(before, after)
    if (m) window.setTimeout(() => onMilestone(m), 1600) // אחרי מסך הסיום — תעודה!
    if (game.subjectId) addQuizResult(game.subjectId, correct, total, score)
    if (user && score > 0) void incrementUserStars(user.id, score, 1).catch(() => { /* offline — נשמר מקומית */ })
    // רצף ימים — חוגגים בפעם הראשונה בכל יום
    const play = recordPlayDay()
    if (play.isNewDay) {
      if (play.streak >= 2) toast(`🔥 ${play.streak} ימים ברצף!`, { description: play.streak >= play.best ? 'שיא חדש! כל הכבוד!' : 'תחזרו גם מחר כדי להמשיך את הרצף' })
      else toast('🌱 התחלתם רצף חדש!', { description: 'שחקו גם מחר — והרצף יגדל' })
    }
  }

  if (game.type === 'flashcards') {
    const cards = (config.cards as FlashCard[] | undefined) ?? []
    return <Flashcards cards={cards} />
  }

  if (game.type === 'memory') {
    const pairs = (config.pairs as MemoryPair[] | undefined) ?? []
    return <Memory pairs={pairs} onComplete={finish} />
  }

  if (game.type === 'reading') {
    const mode = (config.mode as string | undefined) ?? 'pic2word'
    if (mode === 'sentence' || mode === 'cloze') {
      const sentences = (config.sentences as ReadSentence[] | undefined) ?? []
      return <SentenceGame mode={mode as SentenceMode} sentences={sentences} onComplete={finish} />
    }
    if (mode === 'order') {
      const sentences = (config.sentences as ReadSentence[] | undefined) ?? []
      return <OrderSentence sentences={sentences} onComplete={finish} />
    }
    if (mode === 'rhyme') {
      // נשמר כ-[{ words: [...] }] (Firestore לא תומך במערך-בתוך-מערך); תאימות גם לפורמט הישן.
      const raw = (config.groups as (RhymeWord[] | { words: RhymeWord[] })[] | undefined) ?? []
      const groups = raw.map((g) => (Array.isArray(g) ? g : g.words))
      return <RhymeGame groups={groups} onComplete={finish} />
    }
    if (mode === 'story') {
      const stories = (config.stories as Story[] | undefined) ?? []
      return <StoryGame stories={stories} onComplete={finish} />
    }
    if (mode === 'balloon') {
      return <BalloonPopGame kind={(config.kind as BalloonKind | undefined) ?? 'word'} max={(config.max as number | undefined) ?? 10} maxLen={(config.maxLen as number | undefined) ?? 4} onComplete={finish} />
    }
    if (mode === 'monster') {
      return <FeedMonsterGame kind={(config.kind as MonsterKind | undefined) ?? 'letter'} max={(config.max as number | undefined) ?? 10} onComplete={finish} />
    }
    if (mode === 'picmath') {
      return <PicMathGame mode={(config.op as PicMathMode | undefined) ?? 'count'} max={(config.max as number | undefined) ?? 10} onComplete={finish} />
    }
    if (mode === 'syllable') {
      const sylWords = (config.words as SyllableWord[] | undefined) ?? []
      return <SyllableGame words={sylWords} onComplete={finish} />
    }
    const categories = (config.categories as ReadCategory[] | undefined) ?? []
    return <ReadingGame mode={mode as ReadingMode} categories={categories} onComplete={finish} />
  }

  // quiz (default)
  const questions = (config.questions as Question[] | undefined)?.length
    ? (config.questions as Question[])
    : questionBank
  return <Quiz questions={questions} onComplete={finish} />
}
