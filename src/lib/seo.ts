// נתונים לדפי נחיתה שגוגל יכול לקרוא (מרונדרים בשרת, בלי Firestore).
// הדפים האלה הם "הדלת" מגוגל — הם מתארים מה יש, מציגים דוגמאות אמיתיות,
// ומפנים לאפליקציה עצמה (/learn/...) שבה משחקים.

import { buildSeedDocs } from './seedContent'
import { CONTENT_PACKS, type PackQuestion } from './contentPacks'
import { gradeLabel, APP_NAME } from './constants'

export const SITE_URL = 'https://apexleads.vip'
export { APP_NAME }

export const SEO_SUBJECTS = ['math', 'hebrew', 'english', 'science'] as const
export type SeoSubject = (typeof SEO_SUBJECTS)[number]
export const SEO_GRADES = [1, 2, 3, 4, 5, 6] as const

export const SUBJECT_INFO: Record<SeoSubject, { name: string; emoji: string; color: string; blurb: (g: string) => string }> = {
  math: {
    name: 'חשבון', emoji: '🔢', color: '#7C3AED',
    blurb: (g) => `משחקי חשבון לכיתה ${g} לפי תכנית הלימודים של משרד החינוך: תרגילים, בעיות מילוליות, חידונים, זיכרון וכרטיסיות. שלוש רמות קושי, ניקוד וכוכבים על כל משחק.`,
  },
  hebrew: {
    name: 'עברית וקריאה', emoji: '📖', color: '#EC4899',
    blurb: (g) => `משחקי עברית וקריאה לכיתה ${g}: קריאה עם ניקוד, אוצר מילים, הבנת הנקרא ודקדוק — במשחקים קצרים ומהנים עם הקראה קולית ומחמאות.`,
  },
  english: {
    name: 'אנגלית', emoji: '🔤', color: '#06B6D4',
    blurb: (g) => `משחקי אנגלית לכיתה ${g}: אוצר מילים, דקדוק בסיסי, כרטיסיות ומשחק זיכרון — מותאם לתלמידים דוברי עברית.`,
  },
  science: {
    name: 'מדע וטכנולוגיה', emoji: '🔬', color: '#22C55E',
    blurb: (g) => `משחקי מדע לכיתה ${g}: גוף האדם, בעלי חיים וצמחים, חומרים, אנרגיה, כדור הארץ והחלל — חידונים, כרטיסיות וזיכרון.`,
  },
}

export const GAME_DESC: Record<string, string> = {
  quiz: 'חידון שאלות אמריקאיות עם הסבר לכל תשובה',
  memory: 'משחק זיכרון — מוצאים זוגות תואמים',
  flashcards: 'כרטיסיות לשינון — הופכים ובודקים את עצמכם',
  pic2word: 'רואים תמונה ובוחרים את המילה הנכונה',
  word2pic: 'קוראים מילה ובוחרים את התמונה',
  firstletter: 'מזהים באיזו אות המילה מתחילה',
  lastletter: 'מזהים באיזו אות המילה נגמרת',
  sentence: 'קוראים משפט קצר ובוחרים את התמונה המתאימה',
  cloze: 'משלימים את המילה החסרה במשפט',
  buildword: 'בונים את המילה מאותיות מעורבבות',
  order: 'מסדרים מילים למשפט תקין',
  rhyme: 'מוצאים מילה שמתחרזת',
  syllable: 'סופרים כמה הברות יש במילה',
}

export function gradeName(g: number) {
  return gradeLabel(g)
}

export function isSeoSubject(s: string): s is SeoSubject {
  return (SEO_SUBJECTS as readonly string[]).includes(s)
}

export interface LandingData {
  games: { title: string; desc: string }[]
  questionCount: number
  samples: { prompt: string; options: string[]; answer: string }[]
}

/** משחקים, מספר שאלות ו-4 שאלות לדוגמה לכל מקצוע × כיתה (מאותו מאגר שנזרע לאתר). */
export function landingFor(subject: SeoSubject, grade: number): LandingData {
  const docs = buildSeedDocs().filter((d) => d.data.subjectId === subject && d.data.grade === grade)
  const games = docs
    .filter((d) => d.collection === 'games')
    .map((d) => {
      const mode = (d.data.config as { mode?: string } | undefined)?.mode
      const type = String(d.data.type)
      return { title: String(d.data.titleHe), desc: GAME_DESC[mode ?? type] ?? GAME_DESC[type] ?? '' }
    })
  const qs = docs.filter((d) => d.collection === 'questions').map((d) => d.data as { prompt: string; options: string[]; answer: string; difficulty?: number })
  // דוגמאות מכל רמות הקושי
  const samples = [1, 2, 3]
    .flatMap((lvl) => qs.filter((q) => (q.difficulty ?? 1) === lvl).slice(0, 2))
    .slice(0, 4)
    .map(({ prompt, options, answer }) => ({ prompt, options, answer }))
  return { games, questionCount: qs.length, samples }
}

// ===== קורסים (הנדסאים / מה״ט) =====
// הקישור לאפליקציה הוא ה-slug של הקורס ב-Firestore (נוצר בניהול).
export const SEO_COURSES: Record<string, { slug: string; name: string; short: string; intro: string }> = {
  '6966': {
    slug: 'crs-4o0qj5k21ujrqsljiyet-6966',
    name: 'בטיחות בבנייה',
    short: 'בטיחות',
    intro: 'תרגול למבחן מה״ט בבטיחות בבנייה (קורס 6966) להנדסאי בניין: שאלות ממבחנים אמיתיים של מה״ט, מצב מבחן עם ציון, כרטיסיות לשינון וסיכומים לפי נושא — פיגומים, עבודה בגובה, חפירות, עגורנים, טפסות, חשמל וניהול בטיחות.',
  },
  '6902': {
    slug: 'crs-4o0qj5k21ujrqsljiyet-6902',
    name: 'לימודי מבנים (סטטיקה)',
    short: 'סטטיקה',
    intro: 'תרגול בלימודי מבנים וסטטיקה (קורס 6902) להנדסאי בניין: תרגילי חישוב מהקל לקשה עם פתרון מודרך שלב-אחר-שלב — מרכז כובד, מומנט אינרציה, כפיפה, כוח צירי, קריסה, מסבכים ותכן.',
  },
}

export function courseData(code: string) {
  const meta = SEO_COURSES[code]
  const pack = CONTENT_PACKS[code]
  if (!meta || !pack) return null
  const all: PackQuestion[] = [...pack.questions, ...(pack.examQuestions ?? [])]
  const topicCount = new Map<string, number>()
  for (const q of all) if (q.topic) topicCount.set(q.topic, (topicCount.get(q.topic) ?? 0) + 1)
  const topics = [...topicCount.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ topic: t, count: n }))
  const samples = pack.questions.filter((q) => !q.needsReview).slice(0, 4)
  return {
    meta,
    title: pack.title,
    practiceCount: pack.questions.length,
    examCount: pack.examQuestions?.length ?? 0,
    cardCount: pack.flashcards.length,
    materials: pack.materials.map((m) => m.title),
    topics,
    samples,
  }
}
