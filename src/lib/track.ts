/**
 * רישום פעולות באתר (לא רק "איזה דף"): מעבר דפים לפי הסדר, התחלה/סיום/נטישה של משחק,
 * ושגיאות. האירועים נאספים בתור קטן ונשלחים יחד עם פעימת הלב הבאה (/api/presence),
 * ונשמרים על מסמך הביקור — כך רואים בניהול את המסלול המלא של כל ביקור.
 * בלי מידע אישי: רק נתיב, מזהה משחק, ניקוד ושגיאה מקוצרת.
 */

export type TrackEvent =
  | { t: 'page'; p: string }
  | { t: 'game_start'; g: string; n: string; s: string; gr?: number }
  | { t: 'game_end'; g: string; c: number; of: number; sc: number; sec: number }
  | { t: 'game_quit'; g: string; sec: number }
  | { t: 'error'; m: string; p: string }

type Queued = TrackEvent & { at: number }

const MAX_QUEUE = 40
let queue: Queued[] = []
let flushTimer: number | null = null
let flusher: (() => void) | null = null

/** PresenceTracker רושם כאן פונקציה ששולחת פעימת לב (שלוקחת איתה את התור). */
export function setFlusher(fn: () => void) { flusher = fn }

/** מוציא את האירועים שממתינים (נקרא ע"י sendHeartbeat). */
export function drainEvents(): Queued[] {
  const out = queue
  queue = []
  return out
}

export function track(ev: TrackEvent, opts?: { now?: boolean }) {
  if (typeof window === 'undefined') return
  queue.push({ ...ev, at: Date.now() })
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE)
  if (flushTimer) window.clearTimeout(flushTimer)
  // שולחים מהר (ולא מחכים 30 שניות) — כדי לא לאבד אירועים אם סוגרים את הטאב
  flushTimer = window.setTimeout(() => { flushTimer = null; flusher?.() }, opts?.now ? 0 : 2500)
}

/** שגיאות שלא כדאי לרשום (רעש של דפדפן/תוספים). */
const NOISE = /ResizeObserver loop|Script error\.?$|extension:\/\/|chrome-extension|moz-extension|Non-Error promise rejection/i

export function trackError(message: string, page: string) {
  const m = (message || '').toString().slice(0, 160)
  if (!m || NOISE.test(m)) return
  track({ t: 'error', m, p: page.slice(0, 80) })
}
