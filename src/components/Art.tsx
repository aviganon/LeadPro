'use client'

import { useEffect, useRef, useState } from 'react'

// כל התמונות המצוירות של האתר (public/art/*.webp) — שמות לפי docs/STYLE.md.
export type ArtName =
  | 'hero_land' | 'hero_port' | 'bg_student_land' | 'bg_student_port' | 'bg_paper' | 'bg_blueprint'
  | 'island_math' | 'island_hebrew' | 'island_english' | 'island_science' | 'island_middle'
  | 'owl_wave' | 'owl_cheer' | 'owl_think' | 'owl_point' | 'owl_oops' | 'owl_read' | 'owl_trophy' | 'owl_sleep' | 'owl_grad'
  | 'ico_level_elementary' | 'ico_level_middle' | 'ico_level_student'
  | 'ico_subj_math' | 'ico_subj_hebrew' | 'ico_subj_english' | 'ico_subj_science'
  | 'ico_game_quiz' | 'ico_game_memory' | 'ico_game_flashcards' | 'ico_game_pic2word' | 'ico_game_word2pic'
  | 'ico_game_firstletter' | 'ico_game_lastletter' | 'ico_game_sentence' | 'ico_game_cloze' | 'ico_game_buildword'
  | 'ico_game_order' | 'ico_game_rhyme' | 'ico_game_syllable' | 'ico_game_exam' | 'ico_game_ai'
  | 'reward_star' | 'reward_chest' | 'reward_trophy' | 'reward_flame' | 'reward_medal'
  | 'ico_game_story' | 'ico_game_monster' | 'monster_idle' | 'monster_open' | 'monster_happy' | 'monster_yuck' | 'sprite_owl_fly' | 'sprite_balloon' | 'sprite_kite' | 'sprite_boat' | 'sprite_butterfly' | 'sprite_gull'

export const artSrc = (name: ArtName) => `/art/${name}.webp`

/**
 * תמונה מצוירת עם גיבוי: אם הקובץ חסר או לא נטען — מוצג האמוג׳י, כך שמסך לעולם לא נשבר.
 */
export function Art({
  name, fallback, alt = '', className = '', size, priority = false, drop = true,
}: {
  name: ArtName
  fallback: string
  alt?: string
  className?: string
  size?: number
  priority?: boolean
  drop?: boolean
}) {
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLImageElement>(null)
  // תמונה שנכשלה עוד לפני ההידרציה לא תפעיל onError — בודקים ידנית
  useEffect(() => {
    const img = ref.current
    // eslint-disable-next-line react-hooks/set-state-in-effect -- detect a pre-hydration load failure
    if (img && img.complete && img.naturalWidth === 0) setFailed(true)
  }, [name])
  if (failed) {
    return (
      <span role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}
        className={`inline-flex aspect-square items-center justify-center leading-none [container-type:inline-size] ${className}`}
        style={size ? { width: size, height: size } : undefined}>
        <span style={{ fontSize: size ? size * 0.7 : '62cqw' }}>{fallback}</span>
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static webp art; next/image would add a server round-trip per icon
    <img
      ref={ref}
      src={artSrc(name)}
      alt={alt}
      width={size}
      height={size}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`${drop ? 'art-drop' : ''} select-none ${className}`}
    />
  )
}

/** אייקון לכל סוג משחק (לפי mode של משחקי קריאה, אחרת לפי type). */
export const GAME_ART: Record<string, { art: ArtName; emoji: string }> = {
  quiz: { art: 'ico_game_quiz', emoji: '❓' },
  memory: { art: 'ico_game_memory', emoji: '🧠' },
  flashcards: { art: 'ico_game_flashcards', emoji: '🃏' },
  pic2word: { art: 'ico_game_pic2word', emoji: '🖼️' },
  word2pic: { art: 'ico_game_word2pic', emoji: '🏷️' },
  firstletter: { art: 'ico_game_firstletter', emoji: '🔠' },
  lastletter: { art: 'ico_game_lastletter', emoji: '🔚' },
  sentence: { art: 'ico_game_sentence', emoji: '📖' },
  cloze: { art: 'ico_game_cloze', emoji: '✏️' },
  buildword: { art: 'ico_game_buildword', emoji: '🧩' },
  order: { art: 'ico_game_order', emoji: '🔀' },
  rhyme: { art: 'ico_game_rhyme', emoji: '🎵' },
  syllable: { art: 'ico_game_syllable', emoji: '👏' },
  story: { art: 'ico_game_story', emoji: '📚' },
  picmath: { art: 'ico_subj_math', emoji: '🍎' },
  monster: { art: 'ico_game_monster', emoji: '👾' },
  balloon: { art: 'sprite_balloon', emoji: '🎈' },
  exam: { art: 'ico_game_exam', emoji: '📝' },
  ai: { art: 'ico_game_ai', emoji: '✨' },
}

export const SUBJECT_ART: Record<string, { icon: ArtName; island: ArtName; emoji: string }> = {
  math: { icon: 'ico_subj_math', island: 'island_math', emoji: '🔢' },
  hebrew: { icon: 'ico_subj_hebrew', island: 'island_hebrew', emoji: '📖' },
  english: { icon: 'ico_subj_english', island: 'island_english', emoji: '⛵' },
  science: { icon: 'ico_subj_science', island: 'island_science', emoji: '🔬' },
  'math-middle': { icon: 'ico_subj_math', island: 'island_middle', emoji: '📐' },
}

export const LEVEL_ART: Record<string, { art: ArtName; emoji: string }> = {
  elementary: { art: 'ico_level_elementary', emoji: '🎒' },
  middle_high: { art: 'ico_level_middle', emoji: '📚' },
  student: { art: 'ico_level_student', emoji: '🎓' },
}
