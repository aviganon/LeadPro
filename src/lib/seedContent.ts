// בנק תוכן התחלתי ליסודי (כיתות א'–ו') — מותאם לתכנית הלימודים בישראל.
// מתמטיקה (מחולל לפי כיתה × 3 רמות קושי), אנגלית, עברית, מדע.
// כל פריט מקבל מזהה דטרמיניסטי כדי שזריעה חוזרת לא תיצור כפילויות.

import { READING_CATEGORIES, READING_SENTENCES, RHYME_GROUPS, SYLLABLE_WORDS } from './readingContent'
import { ENGLISH_VOCAB, ENGLISH_GRAMMAR } from './content/englishBank'
import { SCIENCE_BANK, SCIENCE_CARDS } from './content/scienceBank'
import { HEBREW_BANK, HEBREW_CARDS } from './content/hebrewBank'
import { STORIES } from './content/stories'
import { middleMathQuestions, MIDDLE_MATH_CARDS, MIDDLE_MATH_SUMMARY } from './content/middleMath'

export interface SeedDoc {
  collection: 'subjects' | 'topics' | 'questions' | 'games' | 'materials' | 'institutions' | 'departments'
  id: string
  data: Record<string, unknown>
}

type Diff = 1 | 2 | 3
interface Q { prompt: string; options: string[]; answer: string; explanation?: string; difficulty: Diff }

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** 4 אפשרויות מספריות עם 3 מסיחים סבירים */
function numMc(correct: number): { options: string[]; answer: string } {
  const set = new Set<number>([correct])
  let d = 1
  while (set.size < 6) { set.add(correct + d); if (correct - d >= 0) set.add(correct - d); d++ }
  const arr = Array.from(set).filter((n) => n >= 0)
  const distractors = shuffle(arr.filter((n) => n !== correct)).slice(0, 3)
  return { options: shuffle([correct, ...distractors].map(String)), answer: String(correct) }
}
/** 4 אפשרויות טקסט; correct + מסיחים */
function textMc(correct: string, distractors: string[]): { options: string[]; answer: string } {
  const opts = shuffle([correct, ...shuffle(distractors).slice(0, 3)])
  return { options: opts, answer: correct }
}

/** מאחד שאלות קיימות + שאלות מהמאגר, בלי כפילויות לפי נוסח השאלה. */
function mergeQs(base: Q[], extra: Q[]): Q[] {
  const seen = new Set(base.map((q) => q.prompt.trim()))
  return [...base, ...extra.filter((q) => !seen.has(q.prompt.trim()))]
}

/** שאלה ממאגר תוכן מאומת (content/*Bank.ts) → שאלת חידון. */
function fromBank(q: { prompt: string; correct: string; wrong: string[]; explanation?: string; difficulty: Diff }): Q {
  return { prompt: q.prompt, ...textMc(q.correct, q.wrong), explanation: q.explanation, difficulty: q.difficulty }
}

// ============================ מתמטיקה ============================
function mathQuestions(grade: number): Q[] {
  const out: Q[] = []
  const add = (prompt: string, correct: number, difficulty: Diff, explanation?: string) =>
    out.push({ prompt, ...numMc(correct), difficulty, explanation })

  if (grade === 1) {
    for (let i = 0; i < 4; i++) { const a = rnd(1, 9), b = rnd(1, 10 - a); add(`כמה זה ${a} + ${b}?`, a + b, 1) }
    for (let i = 0; i < 3; i++) { const a = rnd(2, 10), b = rnd(1, a); add(`כמה זה ${a} − ${b}?`, a - b, 1) }
    for (let i = 0; i < 4; i++) { const a = rnd(5, 18), b = rnd(1, 20 - a); add(`כמה זה ${a} + ${b}?`, a + b, 2) }
    for (let i = 0; i < 3; i++) { const n = rnd(1, 19); add(`איזה מספר בא אחרי ${n}?`, n + 1, 2) }
    for (let i = 0; i < 4; i++) { const a = rnd(3, 9), b = rnd(2, 9), c = rnd(1, 5); add(`כמה זה ${a} + ${b} + ${c}?`, a + b + c, 3) }
  } else if (grade === 2) {
    for (let i = 0; i < 4; i++) { const a = rnd(5, 18), b = rnd(1, 20 - a); add(`כמה זה ${a} + ${b}?`, a + b, 1) }
    for (let i = 0; i < 4; i++) { const a = rnd(20, 90), b = rnd(5, 99 - a); add(`כמה זה ${a} + ${b}?`, a + b, 2) }
    for (let i = 0; i < 3; i++) { const a = rnd(30, 99), b = rnd(5, a); add(`כמה זה ${a} − ${b}?`, a - b, 2) }
    for (let i = 0; i < 4; i++) { const t = pick([2, 5, 10]), b = rnd(2, 9); add(`כמה זה ${t} × ${b}?`, t * b, 3) }
    for (let i = 0; i < 2; i++) { const a = rnd(3, 9), s = rnd(10, 18); add(`${a} + ⬜ = ${s}. מהו המספר החסר?`, s - a, 3) }
  } else if (grade === 3) {
    for (let i = 0; i < 4; i++) { const a = rnd(2, 5), b = rnd(2, 9); add(`כמה זה ${a} × ${b}?`, a * b, 1) }
    for (let i = 0; i < 4; i++) { const a = rnd(2, 9), b = rnd(2, 9); add(`כמה זה ${a} × ${b}?`, a * b, 2) }
    for (let i = 0; i < 3; i++) { const b = rnd(2, 9), q = rnd(2, 9); add(`כמה זה ${b * q} ÷ ${b}?`, q, 2, `${b} × ${q} = ${b * q}`) }
    for (let i = 0; i < 3; i++) { const a = rnd(100, 800), b = rnd(50, 199); add(`כמה זה ${a} + ${b}?`, a + b, 3) }
    for (let i = 0; i < 2; i++) { const half = pick([2, 4, 10]) * 2; add(`כמה זה חצי מ-${half}?`, half / 2, 3) }
  } else if (grade === 4) {
    for (let i = 0; i < 3; i++) { const a = rnd(3, 9), b = rnd(3, 9); add(`כמה זה ${a} × ${b}?`, a * b, 1) }
    for (let i = 0; i < 4; i++) { const a = rnd(11, 30), b = rnd(3, 9); add(`כמה זה ${a} × ${b}?`, a * b, 2) }
    for (let i = 0; i < 3; i++) { const b = rnd(3, 9), q = rnd(3, 12); add(`כמה זה ${b * q} ÷ ${b}?`, q, 2) }
    for (let i = 0; i < 3; i++) { const w = rnd(3, 12), h = rnd(2, 9); add(`מהו שטח מלבן ברוחב ${w} ובגובה ${h}? (שטח = רוחב × גובה)`, w * h, 3, `${w} × ${h}`) }
    for (let i = 0; i < 2; i++) { const w = rnd(3, 12), h = rnd(2, 9); add(`מהו היקף מלבן ברוחב ${w} ובגובה ${h}? (היקף = 2×(רוחב+גובה))`, 2 * (w + h), 3) }
    // בעיות מילוליות (כיתה ד' — לפי תוכנית משרד החינוך)
    for (let i = 0; i < 2; i++) { const a = rnd(3, 12), b = rnd(4, 25); add(`בכל קופסה ${a} עפרונות. כמה עפרונות יש ב-${b} קופסאות?`, a * b, 2, `${a} × ${b}`) }
    for (let i = 0; i < 2; i++) { const g = rnd(3, 8), n = rnd(3, 9); const tot = g * n; add(`${tot} תלמידים התחלקו שווה בשווה ל-${g} קבוצות. כמה תלמידים בכל קבוצה?`, n, 2, `${tot} ÷ ${g}`) }
    for (let i = 0; i < 1; i++) { const p = pick([3, 4, 5, 6, 8]), n = rnd(3, 9); add(`מחברת עולה ${p} ₪. כמה יעלו ${n} מחברות?`, p * n, 2, `${p} × ${n}`) }
    for (let i = 0; i < 1; i++) { const money = pick([50, 100]), cost = rnd(12, 45); add(`לדנה ${money} ₪ והיא קנתה משחק ב-${cost} ₪. כמה עודף היא קיבלה?`, money - cost, 2, `${money} − ${cost}`) }
    for (let i = 0; i < 2; i++) { const a = rnd(15, 40), b = rnd(10, 30), g = pick([2, 5]); const tot = a + b; if (tot % g === 0) add(`בחנות ${a} תפוחים ו-${b} אגסים. ארזו את כל הפירות שווה ב-${g} ארגזים. כמה פירות בכל ארגז?`, tot / g, 3, `(${a}+${b}) ÷ ${g}`); else i-- }
    for (let i = 0; i < 1; i++) { const d = pick([100, 150, 200, 250]), n = rnd(3, 6); add(`אורך הקפה אחת של המסלול ${d} מטר. כמה מטר רץ דני ב-${n} הקפות?`, d * n, 3, `${d} × ${n}`) }
    // סבב נוסף — חשבון רב-ספרתי, מידות וזמן, ובעיות מילוליות
    for (let i = 0; i < 2; i++) { const a = rnd(200, 900), b = rnd(100, 500); add(`כמה זה ${a} + ${b}?`, a + b, 2) }
    for (let i = 0; i < 2; i++) { const a = rnd(400, 999), b = rnd(100, 399); add(`כמה זה ${a} − ${b}?`, a - b, 2) }
    for (let i = 0; i < 2; i++) { const a = rnd(100, 400), b = rnd(2, 5); add(`כמה זה ${a} × ${b}?`, a * b, 3, `${a} × ${b}`) }
    for (let i = 0; i < 1; i++) { const pages = rnd(8, 15), days = rnd(3, 6); add(`דנה קוראת ${pages} עמודים בכל יום. כמה עמודים תקרא ב-${days} ימים?`, pages * days, 2, `${pages} × ${days}`) }
    for (let i = 0; i < 1; i++) { const each = pick([6, 12]), boxes = rnd(3, 8); const total = each * boxes; add(`${total} עוגיות נארזו ${each} בכל קופסה. כמה קופסאות יצאו?`, boxes, 2, `${total} ÷ ${each}`) }
    for (let i = 0; i < 1; i++) { const h = rnd(2, 5); add(`כמה דקות יש ב-${h} שעות? (שעה = 60 דקות)`, h * 60, 2, `${h} × 60`) }
    for (let i = 0; i < 1; i++) { const m = rnd(2, 8); add(`כמה סנטימטרים יש ב-${m} מטרים? (מטר = 100 ס"מ)`, m * 100, 2, `${m} × 100`) }
    for (let i = 0; i < 1; i++) { const kg = rnd(2, 9); add(`כמה גרם יש ב-${kg} ק"ג? (ק"ג = 1000 גרם)`, kg * 1000, 3, `${kg} × 1000`) }
    for (let i = 0; i < 2; i++) { const start = rnd(20, 50), more = rnd(10, 30), used = rnd(5, 18); add(`לתום ${start} גולות. הוא קיבל עוד ${more} ואיבד ${used}. כמה גולות נשארו לו?`, start + more - used, 3, `${start}+${more}−${used}`) }
    // סבב נוסף — שברים פשוטים, מספר חסר, וכפל דו-ספרתי
    for (let i = 0; i < 1; i++) { const q = pick([4, 8, 12, 20, 40, 100]); add(`כמה זה רבע מ-${q}? (¼)`, q / 4, 2, `${q} ÷ 4`) }
    for (let i = 0; i < 1; i++) { const q = pick([6, 9, 12, 30, 60, 90]); add(`כמה זה שליש מ-${q}? (⅓)`, q / 3, 3, `${q} ÷ 3`) }
    for (let i = 0; i < 1; i++) { const a = rnd(30, 70), s = rnd(90, 160); if (s > a) add(`${a} + ⬜ = ${s}. מהו המספר החסר?`, s - a, 2); else i-- }
    for (let i = 0; i < 1; i++) { const f = rnd(3, 9), p = f * rnd(3, 9); add(`⬜ × ${f} = ${p}. מהו המספר החסר?`, p / f, 3, `${p} ÷ ${f}`) }
    for (let i = 0; i < 2; i++) { const a = rnd(11, 20), b = rnd(11, 20); add(`כמה זה ${a} × ${b}?`, a * b, 3, `${a} × ${b}`) }
    for (let i = 0; i < 1; i++) { const n = rnd(18, 30), m = pick([2, 3, 4]); add(`בכיתה ${n} תלמידים וכל אחד צריך ${m} מחברות. כמה מחברות צריך בסך הכול?`, n * m, 2, `${n} × ${m}`) }
    for (let i = 0; i < 1; i++) { const cap = pick([40, 45, 50]), buses = rnd(3, 6); add(`אוטובוס מסיע ${cap} נוסעים. כמה נוסעים ב-${buses} אוטובוסים מלאים?`, cap * buses, 2, `${cap} × ${buses}`) }
    for (let i = 0; i < 1; i++) { const start = pick([100, 200]), p = pick([15, 20, 25]), k = rnd(2, 4); const cost = p * k; if (cost < start) add(`לרינה ${start} ₪. היא קנתה ${k} ספרים ב-${p} ₪ כל אחד. כמה כסף נשאר לה?`, start - cost, 3, `${start} − ${p}×${k}`); else i-- }
  } else if (grade === 5) {
    for (let i = 0; i < 3; i++) { const a = rnd(6, 12), b = rnd(4, 12); add(`כמה זה ${a} × ${b}?`, a * b, 1) }
    for (let i = 0; i < 3; i++) { const d = pick([2, 4, 5, 10]); const k = rnd(1, d - 1); add(`כמה זה ${k}/${d} + ${k}/${d}? (כתבו את המונה אם המכנה ${d})`, 2 * k, 2, `מחברים מונים: ${k}+${k}`) }
    for (let i = 0; i < 3; i++) { const p = pick([10, 25, 50]); const base = pick([20, 40, 80, 100, 200]); add(`כמה זה ${p}% מתוך ${base}?`, (base * p) / 100, 2) }
    for (let i = 0; i < 3; i++) { const a = rnd(2, 9) / 1, b = rnd(2, 9) / 1; add(`כמה זה ${a}.5 + ${b}.5? (כתבו את התוצאה השלמה)`, a + b + 1, 3, `${a}.5 + ${b}.5 = ${a + b + 1}`) }
    for (let i = 0; i < 3; i++) { const nums = [rnd(2, 10), rnd(2, 10), rnd(2, 10)]; const avg = (nums[0] + nums[1] + nums[2]) / 3; if (Number.isInteger(avg)) add(`מהו הממוצע של ${nums.join(', ')}?`, avg, 3, `סכום ÷ 3`); else i-- }
  } else { // grade 6
    for (let i = 0; i < 3; i++) { const p = pick([10, 20, 25, 50]); const base = pick([40, 60, 80, 120, 200, 300]); add(`כמה זה ${p}% מתוך ${base}?`, (base * p) / 100, 1) }
    for (let i = 0; i < 3; i++) { const p = pick([15, 30, 40, 75]); const base = pick([20, 40, 80, 100, 200]); add(`כמה זה ${p}% מתוך ${base}?`, (base * p) / 100, 2) }
    for (let i = 0; i < 3; i++) { const a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 6); add(`קופסה במידות ${a}×${b}×${c}. מהו הנפח? (נפח = אורך×רוחב×גובה)`, a * b * c, 2) }
    for (let i = 0; i < 3; i++) { const x = rnd(2, 15), b = rnd(1, 9); add(`פתרו: x + ${b} = ${x + b}. כמה x?`, x, 3) }
    for (let i = 0; i < 2; i++) { const x = rnd(2, 9), b = rnd(2, 6); add(`פתרו: ${b} × x = ${b * x}. כמה x?`, x, 3) }
  }

  // ===== הרחבה — בעיות מילוליות ונושאים נוספים, כדי שבכל כיתה יהיו 30+ שאלות =====
  // שאלות עם מספרים עשרוניים/שליליים נבנות כטקסט (numMc מסנן מספרים שליליים ומייצר שגיאות עיגול).
  const addText = (prompt: string, correct: string, wrong: string[], difficulty: Diff, explanation?: string) =>
    out.push({ prompt, ...textMc(correct, wrong), difficulty, explanation })

  if (grade === 1) {
    for (let i = 0; i < 4; i++) { const a = rnd(1, 9), b = rnd(1, 9); add(`לדני היו ${a} כדורים והוא קיבל עוד ${b}. כמה כדורים יש לו עכשיו?`, a + b, 2, `${a} + ${b}`) }
    for (let i = 0; i < 3; i++) { const a = rnd(5, 15), b = rnd(1, a - 1); add(`על העץ ישבו ${a} ציפורים ו-${b} עפו. כמה ציפורים נשארו?`, a - b, 2, `${a} − ${b}`) }
    for (let i = 0; i < 3; i++) { const n = rnd(2, 20); add(`איזה מספר בא לפני ${n}?`, n - 1, 1) }
    for (let i = 0; i < 2; i++) { const s = pick([2, 4, 6, 8, 10]); add(`${s}, ${s + 2}, ${s + 4}, ⬜ — מה המספר הבא?`, s + 6, 3, 'קופצים כל פעם ב-2') }
    for (let i = 0; i < 2; i++) { const a = rnd(1, 9); add(`כמה זה 10 + ${a}?`, 10 + a, 1) }
  } else if (grade === 2) {
    for (let i = 0; i < 3; i++) { const t = pick([2, 5, 10]), b = rnd(2, 9); add(`בכל שקית ${t} סוכריות. כמה סוכריות יש ב-${b} שקיות?`, t * b, 2, `${t} × ${b}`) }
    for (let i = 0; i < 3; i++) { const a = rnd(30, 99), b = rnd(5, a - 5); add(`בספרייה היו ${a} ספרים והשאילו ${b}. כמה ספרים נשארו?`, a - b, 2, `${a} − ${b}`) }
    for (let i = 0; i < 2; i++) { const m = pick([10, 20, 50]), c = rnd(3, m - 1); add(`לרון ${m} ₪. הוא קנה ממתק ב-${c} ₪. כמה כסף נשאר לו?`, m - c, 2, `${m} − ${c}`) }
    for (let i = 0; i < 2; i++) { const k = rnd(2, 10); add(`כמה זה חצי מ-${2 * k}?`, k, 2) }
    for (let i = 0; i < 2; i++) { const n = rnd(10, 99); add(`כמה עשרות שלמות יש במספר ${n}?`, Math.floor(n / 10), 3, `${n} = ${Math.floor(n / 10)} עשרות ו-${n % 10} יחידות`) }
    for (let i = 0; i < 2; i++) { const s = 5 * rnd(1, 10); add(`${s}, ${s + 5}, ${s + 10}, ⬜ — מה המספר הבא?`, s + 15, 3, 'קופצים כל פעם ב-5') }
  } else if (grade === 3) {
    for (let i = 0; i < 3; i++) { const r = rnd(2, 9), c = rnd(2, 9); add(`בכיתה ${r} שורות, ובכל שורה ${c} תלמידים. כמה תלמידים בכיתה?`, r * c, 2, `${r} × ${c}`) }
    for (let i = 0; i < 3; i++) { const b = rnd(2, 9), q = rnd(2, 9); add(`${b * q} עוגיות חולקו שווה בשווה ל-${b} ילדים. כמה עוגיות קיבל כל ילד?`, q, 2, `${b * q} ÷ ${b}`) }
    for (let i = 0; i < 2; i++) { const a = rnd(300, 999), b = rnd(100, a - 1); add(`כמה זה ${a} − ${b}?`, a - b, 2) }
    for (let i = 0; i < 2; i++) { const n = rnd(11, 99); if (n % 10 === 5) { i--; continue } add(`עגלו את ${n} לעשרות הקרובות`, Math.round(n / 10) * 10, 3) }
    for (let i = 0; i < 2; i++) { const h = rnd(1, 3); add(`כמה דקות יש ב-${h} ${h === 1 ? 'שעה' : 'שעות'}?`, h * 60, 2, `${h} × 60`) }
    for (let i = 0; i < 1; i++) { const s = rnd(2, 9); add(`מהו ההיקף של ריבוע שאורך כל צלע בו ${s}?`, 4 * s, 3, `4 × ${s}`) }
    for (let i = 0; i < 2; i++) { const p = rnd(2, 9), q = rnd(2, 9); add(`עט עולה ${p} ₪ ומחברת עולה ${q} ₪. כמה עולים שניהם יחד?`, p + q, 1) }
  } else if (grade === 5) {
    for (let i = 0; i < 3; i++) { const d = pick([2, 3, 4, 5, 10]), k = rnd(1, d - 1), m = rnd(2, 10); add(`כמה זה ${k}/${d} מ-${d * m}?`, k * m, 2, `${d * m} ÷ ${d} × ${k}`) }
    const tenths = (v: number) => (v / 10).toFixed(1)
    for (let i = 0; i < 3; i++) { const x = rnd(11, 59), y = rnd(11, 39), t = x + y; addText(`כמה זה ${tenths(x)} + ${tenths(y)}?`, tenths(t), [tenths(t + 1), tenths(t - 1), tenths(t + 10)], 2) }
    for (let i = 0; i < 2; i++) { const p = pick([50, 80, 100, 200, 300]); add(`במבצע יש 10% הנחה על מוצר שעולה ${p} ₪. כמה שקלים חוסכים?`, p / 10, 2, `10% מ-${p} = ${p / 10}`) }
    for (let i = 0; i < 2; i++) { const b = 2 * rnd(1, 6), h = rnd(2, 10); add(`מהו השטח של משולש שהבסיס שלו ${b} והגובה ${h}?`, (b * h) / 2, 3, `(${b} × ${h}) ÷ 2`) }
    for (let i = 0; i < 2; i++) { const a = rnd(12, 25), b = rnd(11, 19); add(`כמה זה ${a} × ${b}?`, a * b, 3) }
    const lcm = [[2, 3, 6], [3, 4, 12], [4, 6, 12], [2, 5, 10], [3, 5, 15], [6, 8, 24]]
    for (let i = 0; i < 2; i++) { const [a, b, l] = pick(lcm); add(`מהו המספר הקטן ביותר (חוץ מ-0) שמתחלק גם ב-${a} וגם ב-${b}?`, l, 3) }
    for (let i = 0; i < 1; i++) { const a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 9); add(`כמה זה ${a} + ${b} × ${c}? (זכרו: כפל לפני חיבור)`, a + b * c, 3, `${b} × ${c} = ${b * c}, ועוד ${a}`) }
  } else if (grade === 6) {
    for (let i = 0; i < 2; i++) { const k = rnd(2, 9); add(`היחס בין בנים לבנות בכיתה הוא 2:3. אם יש ${2 * k} בנים, כמה בנות יש?`, 3 * k, 2, `${2 * k} ÷ 2 × 3`) }
    for (let i = 0; i < 2; i++) { const a = rnd(1, 9), b = rnd(a + 1, 15), r = a - b; addText(`כמה זה ${a} − ${b}?`, String(r), [String(-r), String(r - 1), String(r + 1)], 2, 'כשמחסרים מספר גדול ממספר קטן — התוצאה שלילית') }
    for (let i = 0; i < 2; i++) { const p = pick([5, 15, 35, 60]), base = pick([20, 40, 60, 80, 100, 200]); if ((base * p) % 100) { i--; continue } add(`כמה זה ${p}% מ-${base}?`, (base * p) / 100, 2) }
    for (let i = 0; i < 2; i++) { const s = rnd(2, 6); add(`מהו הנפח של קובייה שאורך הצלע שלה ${s}?`, s ** 3, 2, `${s} × ${s} × ${s}`) }
    for (let i = 0; i < 3; i++) { const x = rnd(2, 9), a = rnd(2, 5), b = rnd(1, 9); add(`פתרו: ${a}x + ${b} = ${a * x + b}. כמה x?`, x, 3, `מחסרים ${b} ומחלקים ב-${a}`) }
    for (let i = 0; i < 2; i++) { const n = rnd(2, 15); add(`כמה זה ${n}²?`, n * n, 1, `${n} × ${n}`) }
    for (let i = 0; i < 2; i++) { const v = pick([40, 50, 60, 80, 90]), h = rnd(2, 4); add(`מכונית נוסעת במהירות ${v} קמ״ש. כמה ק״מ היא תעבור ב-${h} שעות?`, v * h, 2, `${v} × ${h}`) }
    for (let i = 0; i < 1; i++) { const m = rnd(70, 95); add(`הממוצע של 4 מבחנים הוא ${m}. מהו סכום הציונים?`, 4 * m, 3, `ממוצע × מספר המבחנים = ${m} × 4`) }
  }
  return out
}

/** כרטיסיות חשבון לכיתה — עובדות שכדאי לזכור. כל צד ייחודי (חשוב למשחק הזיכרון). */
function mathCards(grade: number, n = 12): { front: string; back: string }[] {
  const cards: { front: string; back: string }[] = []
  const fronts = new Set<string>(), backs = new Set<string>()
  let guard = 0
  while (cards.length < n && guard++ < 500) {
    let front: string, back: string
    if (grade <= 1) { const a = rnd(1, 9), b = rnd(1, 10 - a); front = `${a}+${b}`; back = String(a + b) }
    else if (grade === 2) { const t = pick([2, 5, 10]), b = rnd(2, 10); front = `${t}×${b}`; back = String(t * b) }
    else if (grade <= 4) { const a = rnd(2, 9), b = rnd(2, 9); front = `${a}×${b}`; back = String(a * b) }
    else if (grade === 5) { const p = pick([10, 20, 25, 50]), base = pick([20, 40, 60, 80, 100, 200]); front = `${p}% מ-${base}`; back = String((base * p) / 100) }
    else { const x = rnd(2, 15); front = `${x}²`; back = String(x * x) }
    if (fronts.has(front) || backs.has(back)) continue
    fronts.add(front); backs.add(back); cards.push({ front, back })
  }
  return cards
}

function mathMemoryPairs(grade: number): { a: string; b: string }[] {
  return mathCards(grade, 6).map((c) => ({ a: c.front, b: c.back }))
}

// ============================ אנגלית ============================
// 30 מילים לכיתה + שאלות דקדוק — מאגר מאומת ב-content/englishBank.ts
const VOCAB: Record<number, { en: string; he: string }[]> = ENGLISH_VOCAB
function englishQuestions(grade: number): Q[] {
  const words = VOCAB[grade] ?? VOCAB[3]
  // מסיחים רק מאותה כיתה — במאגר כל תרגום ייחודי בתוך כיתה, כך שאין "שתי תשובות נכונות"
  const gradeHe = words.map((w) => w.he)
  const third = Math.ceil(words.length / 3)
  const vocabQs: Q[] = words.map((w, i) => ({
    prompt: `What does "${w.en}" mean?`,
    ...textMc(w.he, gradeHe.filter((h) => h !== w.he)),
    explanation: `${w.en} = ${w.he}`,
    difficulty: (i < third ? 1 : i < 2 * third ? 2 : 3) as Diff,
  }))
  const grammarQs: Q[] = (ENGLISH_GRAMMAR[grade as 1] ?? []).map((q) => fromBank(q))
  return [...vocabQs, ...grammarQs]
}

// ============================ עברית ============================
const HEBREW: Record<number, Q[]> = {
  1: [
    { prompt: 'מָה הַהֵפֶךְ מִ"גָּדוֹל"?', ...textMc('קָטָן', ['אָרֹךְ', 'כָּבֵד', 'רָחָב']), difficulty: 1 },
    { prompt: 'מָה הַהֵפֶךְ מִ"יוֹם"?', ...textMc('לַיְלָה', ['בֹּקֶר', 'עֶרֶב', 'שָׁעָה']), difficulty: 1 },
    { prompt: 'מָה הַהֵפֶךְ מִ"חַם"?', ...textMc('קַר', ['רָטֹב', 'יָבֵשׁ', 'חָמִים']), difficulty: 1 },
    { prompt: 'אֵיזוֹ מִילָה הִיא רַבִּים שֶׁל "כֶּלֶב"?', ...textMc('כְּלָבִים', ['כַּלְבָּה', 'כְּלַבְלַב', 'כֶּלֶב']), difficulty: 2 },
    { prompt: 'בְּאֵיזוֹ אוֹת מַתְחִילָה הַמִּילָה "שֶׁמֶשׁ"?', ...textMc('שׁ', ['ס', 'ת', 'מ']), difficulty: 2 },
    { prompt: 'מָה הַהֵפֶךְ מִ"פָּתוּחַ"?', ...textMc('סָגוּר', ['רָחָב', 'רֵיק', 'מָלֵא']), difficulty: 3 },
  ],
  2: [
    { prompt: 'מָה הַהֵפֶךְ מִ"מָהִיר"?', ...textMc('אִטִּי', ['חָזָק', 'גָּבוֹהַּ', 'רָחוֹק']), difficulty: 1 },
    { prompt: 'מָה הַהֵפֶךְ מִ"שָׂמֵחַ"?', ...textMc('עָצוּב', ['כּוֹעֵס', 'עָיֵף', 'רָעֵב']), difficulty: 1 },
    { prompt: 'מָה מִילָה נִרְדֶּפֶת לְ"יָפֶה"?', ...textMc('נֶחְמָד', ['גָּדוֹל', 'מָהִיר', 'קַר']), difficulty: 2 },
    { prompt: 'מָה הָרַבִּים שֶׁל "יֶלֶד"?', ...textMc('יְלָדִים', ['יַלְדָּה', 'יַלְדוֹן', 'יְלָדוֹת']), difficulty: 2 },
    { prompt: 'אֵיזוֹ מִילָה הִיא נְקֵבָה?', ...textMc('מוֹרָה', ['מוֹרֶה', 'תַּלְמִיד', 'יֶלֶד']), difficulty: 3 },
    { prompt: 'מָה הַהֵפֶךְ מִ"עוֹלֶה"?', ...textMc('יוֹרֵד', ['רָץ', 'עוֹמֵד', 'נוֹפֵל']), difficulty: 3 },
  ],
  3: [
    { prompt: 'מהי מילה נרדפת ל"שמח"?', ...textMc('מאושר', ['עצוב', 'כועס', 'עייף']), difficulty: 1 },
    { prompt: 'מה ההפך מ"חכם"?', ...textMc('טיפש', ['חרוץ', 'נחמד', 'גבוה']), difficulty: 1 },
    { prompt: 'מהי מילה נרדפת ל"רץ"?', ...textMc('דוהר', ['הולך', 'יושב', 'עומד']), difficulty: 2 },
    { prompt: 'מהו הרבים של "עיר"?', ...textMc('ערים', ['עירים', 'עיירה', 'עירות']), difficulty: 2 },
    { prompt: 'איזו מילה מתאימה: "הילד ___ אל בית הספר".', ...textMc('הלך', ['הלכה', 'הלכו', 'ילך']), difficulty: 3 },
    { prompt: 'מהו השורש של המילה "מִשְׂחָק"?', ...textMc('ש.ח.ק', ['מ.ש.ח', 'ח.ק.ק', 'ש.ק.ק']), difficulty: 3 },
  ],
  4: [
    { prompt: 'מהי מילה נרדפת ל"גדול"?', ...textMc('ענק', ['קטן', 'קצר', 'דק']), difficulty: 1 },
    { prompt: 'מה ההפך מ"מלא"?', ...textMc('ריק', ['כבד', 'רחב', 'חדש']), difficulty: 1 },
    { prompt: 'מהי מילה נרדפת ל"בית"?', ...textMc('מעון', ['רחוב', 'חדר', 'גן']), difficulty: 2 },
    { prompt: 'איזו מילה היא יחיד של "ספרים"?', ...textMc('ספר', ['ספרייה', 'סופר', 'ספרון']), difficulty: 2 },
    { prompt: 'מהו השורש של "כְּתִיבָה"?', ...textMc('כ.ת.ב', ['כ.ב.ת', 'ת.כ.ב', 'כ.ת.ת']), difficulty: 3 },
    { prompt: 'איזה משפט כתוב נכון?', ...textMc('אני אוהב לקרוא ספרים', ['אני אוהב לקרוא ספר ים', 'אני אהוב לקרוא ספרים', 'אני אוהב לכתוב ספרים אוכל']), difficulty: 3 },
  ],
  5: [
    { prompt: 'מהי מילה נרדפת ל"חשוב"?', ...textMc('משמעותי', ['קטן', 'מהיר', 'רחוק']), difficulty: 1 },
    { prompt: 'מה ההפך מ"אמיתי"?', ...textMc('מזויף', ['חדש', 'יקר', 'גדול']), difficulty: 1 },
    { prompt: 'מהי משמעות הביטוי "טמן ראשו בחול"?', ...textMc('התעלם מבעיה', ['עבד קשה', 'נח בחוף', 'בנה ארמון']), difficulty: 2 },
    { prompt: 'מהו השורש של "הִתְלַבְּשׁוּת"?', ...textMc('ל.ב.ש', ['ה.ל.ב', 'ת.ל.ב', 'ל.ש.ב']), difficulty: 2 },
    { prompt: 'איזו מילה היא שם תואר?', ...textMc('יפֶה', ['רץ', 'שולחן', 'כתב']), difficulty: 3 },
    { prompt: 'מהי מילה נרדפת ל"התחיל"?', ...textMc('פתח', ['סיים', 'עצר', 'חזר']), difficulty: 3 },
  ],
  6: [
    { prompt: 'מהי מילה נרדפת ל"מהיר"?', ...textMc('זריז', ['איטי', 'כבד', 'רחב']), difficulty: 1 },
    { prompt: 'מה ההפך מ"רחב"?', ...textMc('צר', ['ארוך', 'גבוה', 'כבד']), difficulty: 1 },
    { prompt: 'מהי משמעות הביטוי "יצא מגדרו"?', ...textMc('התרגש מאוד', ['יצא מהבית', 'בנה גדר', 'הסתגר']), difficulty: 2 },
    { prompt: 'איזו מילה היא פועל?', ...textMc('הלך', ['שולחן', 'יפה', 'מהר']), difficulty: 2 },
    { prompt: 'מהו השורש של "מַחְשֵׁב"?', ...textMc('ח.ש.ב', ['מ.ח.ש', 'ש.ב.ב', 'ח.ב.ש']), difficulty: 3 },
    { prompt: 'מהי מילה נרדפת ל"לפתע"?', ...textMc('פתאום', ['לאט', 'תמיד', 'אולי']), difficulty: 3 },
  ],
}

// ============================ מדע ============================
const SCIENCE: Record<number, Q[]> = {
  1: [
    { prompt: 'כמה חושים יש לאדם?', ...textMc('חמישה', ['שלושה', 'שבעה', 'עשרה']), difficulty: 1 },
    { prompt: 'מה צריך צמח כדי לגדול?', ...textMc('מים ושמש', ['שוקולד', 'חושך', 'קרח']), difficulty: 1 },
    { prompt: 'איזה מהבאים הוא חיה?', ...textMc('פרה', ['שולחן', 'אבן', 'כיסא']), difficulty: 1 },
    { prompt: 'באיזה איבר אנחנו מריחים?', ...textMc('האף', ['האוזן', 'היד', 'הברך']), difficulty: 2 },
    { prompt: 'מה קורה למים כשמקררים אותם מאוד?', ...textMc('הופכים לקרח', ['נעלמים', 'הופכים לאש', 'מתחממים']), difficulty: 2 },
    { prompt: 'מתי רואים את הכוכבים?', ...textMc('בלילה', ['בצהריים', 'בבוקר', 'אף פעם']), difficulty: 3 },
  ],
  2: [
    { prompt: 'איזה איבר שואב את הדם בגוף?', ...textMc('הלב', ['הקיבה', 'הריאות', 'הכבד']), difficulty: 1 },
    { prompt: 'מה נושמים בני אדם?', ...textMc('חמצן', ['פחמן דו-חמצני', 'מים', 'אבק']), difficulty: 1 },
    { prompt: 'איזו עונה היא הקרה ביותר?', ...textMc('חורף', ['קיץ', 'אביב', 'סתיו']), difficulty: 2 },
    { prompt: 'מאיפה מקבל הצמח אנרגיה?', ...textMc('מהשמש', ['מהירח', 'מהאדמה בלבד', 'מהרוח']), difficulty: 2 },
    { prompt: 'איזה מהבאים הוא יונק?', ...textMc('כלב', ['נחש', 'דג', 'צפרדע']), difficulty: 3 },
    { prompt: 'כמה רגליים יש לחרק?', ...textMc('שש', ['ארבע', 'שמונה', 'עשר']), difficulty: 3 },
  ],
  3: [
    { prompt: 'באילו שלושה מצבי צבירה נמצאים החומרים?', ...textMc('מוצק, נוזל, גז', ['קר, חם, פושר', 'קשה, רך, נוזל', 'מים, אש, אוויר']), difficulty: 1 },
    { prompt: 'איזה כוכב לכת אנחנו חיים עליו?', ...textMc('כדור הארץ', ['מאדים', 'נוגה', 'צדק']), difficulty: 1 },
    { prompt: 'איזה איבר מעכל את האוכל?', ...textMc('הקיבה', ['הלב', 'המוח', 'הריאות']), difficulty: 2 },
    { prompt: 'מה גורם ליום וללילה?', ...textMc('סיבוב כדור הארץ', ['הירח מסתתר', 'השמש כבה', 'העננים']), difficulty: 2 },
    { prompt: 'איזה מצב צבירה הוא של קיטור?', ...textMc('גז', ['מוצק', 'נוזל', 'אף אחד']), difficulty: 3 },
    { prompt: 'מה הופך קרח למים?', ...textMc('חימום', ['קירור', 'חושך', 'מלח']), difficulty: 3 },
  ],
  4: [
    { prompt: 'כמה כוכבי לכת יש במערכת השמש?', ...textMc('שמונה', ['שבעה', 'תשעה', 'עשרה']), difficulty: 1 },
    { prompt: 'איזה איבר שולט בגוף ומעבד מחשבות?', ...textMc('המוח', ['הלב', 'הקיבה', 'הכליה']), difficulty: 1 },
    { prompt: 'מהו הכוח שמושך אותנו אל הקרקע?', ...textMc('כוח הכבידה', ['כוח חשמלי', 'כוח שריר', 'לחץ אוויר']), difficulty: 2 },
    { prompt: 'איזה גז הצמחים פולטים ואנחנו נושמים?', ...textMc('חמצן', ['פחמן דו-חמצני', 'הליום', 'מימן']), difficulty: 2 },
    { prompt: 'מהו מסלע הקשיח שעוטף את כדור הארץ?', ...textMc('הקרום', ['הגלעין', 'המעטפת', 'האטמוספרה']), difficulty: 3 },
    { prompt: 'איזה איבר מסנן את הדם בגוף?', ...textMc('הכליה', ['הלב', 'הריאה', 'הקיבה']), difficulty: 3 },
  ],
  5: [
    { prompt: 'איזה איבר אחראי על הנשימה?', ...textMc('הריאות', ['הלב', 'הקיבה', 'הכבד']), difficulty: 1 },
    { prompt: 'מהו מקור האנרגיה העיקרי של כדור הארץ?', ...textMc('השמש', ['הירח', 'הרוח', 'הים']), difficulty: 1 },
    { prompt: 'מה זורם במעגל חשמלי סגור?', ...textMc('זרם חשמלי', ['מים', 'אוויר', 'אור בלבד']), difficulty: 2 },
    { prompt: 'איזו מערכת בגוף מובילה חמצן לתאים?', ...textMc('מערכת הדם', ['מערכת העיכול', 'מערכת השלד', 'מערכת העצבים']), difficulty: 2 },
    { prompt: 'מהו תהליך ייצור המזון בצמח באמצעות אור?', ...textMc('פוטוסינתזה', ['נשימה', 'אידוי', 'התעבות']), difficulty: 3 },
    { prompt: 'איזה חומר מוליך חשמל היטב?', ...textMc('מתכת', ['פלסטיק', 'עץ', 'גומי']), difficulty: 3 },
  ],
  6: [
    { prompt: 'מהי היחידה הבסיסית של כל היצורים החיים?', ...textMc('התא', ['האטום', 'האיבר', 'הרקמה']), difficulty: 1 },
    { prompt: 'איזו מערכת תומכת בגוף ומגינה על האיברים?', ...textMc('מערכת השלד', ['מערכת הדם', 'מערכת העיכול', 'מערכת הנשימה']), difficulty: 1 },
    { prompt: 'מהו שם הכוכב שבמרכז מערכת השמש?', ...textMc('השמש', ['הירח', 'כדור הארץ', 'מאדים']), difficulty: 2 },
    { prompt: 'מה קורה לחומר במעבר ממוצק לנוזל?', ...textMc('המסה', ['רתיחה', 'התעבות', 'קיפאון']), difficulty: 2 },
    { prompt: 'איזה כוח גורם למגנט למשוך ברזל?', ...textMc('כוח מגנטי', ['כוח הכבידה', 'כוח השריר', 'לחץ']), difficulty: 3 },
    { prompt: 'מהו תפקיד שרשרת המזון באקולוגיה?', ...textMc('מעבר אנרגיה בין יצורים', ['חימום כדור הארץ', 'ייצור גשם', 'סיבוב כדור הארץ']), difficulty: 3 },
  ],
}

// ============================ בנייה ============================
interface SubjectSeed {
  id: string; slug: string; nameHe: string; nameEn: string; icon: string; color: string; order: number
  qgen: (grade: number) => Q[]
}
const SUBJECTS: SubjectSeed[] = [
  { id: 'math', slug: 'math', nameHe: 'חשבון', nameEn: 'Math', icon: 'Calculator', color: '#7C3AED', order: 1, qgen: mathQuestions },
  { id: 'english', slug: 'english', nameHe: 'אנגלית', nameEn: 'English', icon: 'Languages', color: '#06B6D4', order: 2, qgen: englishQuestions },
  { id: 'hebrew', slug: 'hebrew', nameHe: 'עברית', nameEn: 'Hebrew', icon: 'BookA', color: '#EC4899', order: 3, qgen: (g) => mergeQs(HEBREW[g] ?? [], (HEBREW_BANK[g as 1] ?? []).map(fromBank)) },
  { id: 'science', slug: 'science', nameHe: 'מדע', nameEn: 'Science', icon: 'FlaskConical', color: '#22C55E', order: 4, qgen: (g) => mergeQs(SCIENCE[g] ?? [], (SCIENCE_BANK[g as 1] ?? []).map(fromBank)) },
]

export function buildSeedDocs(): SeedDoc[] {
  const docs: SeedDoc[] = []

  for (const s of SUBJECTS) {
    docs.push({
      collection: 'subjects', id: s.id,
      data: { slug: s.slug, level: 'elementary', nameHe: s.nameHe, nameEn: s.nameEn, icon: s.icon, color: s.color, gradeFrom: 1, gradeTo: 6, order: s.order },
    })

    for (let grade = 1; grade <= 6; grade++) {
      const qs = s.qgen(grade)
      qs.forEach((q, i) => {
        docs.push({
          collection: 'questions', id: `${s.id}-g${grade}-q${i}`,
          data: {
            subjectId: s.id, level: 'elementary', grade, lang: s.id === 'english' ? 'en' : 'he', type: 'mc',
            prompt: q.prompt, options: q.options, answer: q.answer, explanation: q.explanation ?? '', difficulty: q.difficulty,
          },
        })
      })

      // חידון (משתמש במאגר השאלות אוטומטית)
      if (qs.length > 0) {
        docs.push({ collection: 'games', id: `${s.id}-g${grade}-quiz`, data: { subjectId: s.id, type: 'quiz', level: 'elementary', grade, titleHe: 'חידון', titleEn: 'Quiz', config: {} } })
      }

      // משחקים ייעודיים לפי מקצוע
      if (s.id === 'math') {
        docs.push({ collection: 'games', id: `math-g${grade}-memory`, data: { subjectId: 'math', type: 'memory', level: 'elementary', grade, titleHe: 'זיכרון תרגילים', titleEn: 'Math Memory', config: { pairs: mathMemoryPairs(grade) } } })
        if (grade === 2 || grade === 3) {
          docs.push({ collection: 'games', id: `math-g${grade}-monster-mult`, data: { subjectId: 'math', type: 'reading', level: 'elementary', grade, titleHe: grade === 2 ? 'האכילו את המפלצת — כפל עד 5' : 'האכילו את המפלצת — לוח הכפל', titleEn: 'Feed the Monster — Times Tables', config: { mode: 'monster', kind: 'mult', max: grade === 2 ? 5 : 10 } } })
        }
        if (grade === 3) docs.push({ collection: 'games', id: 'math-g3-monster-sum', data: { subjectId: 'math', type: 'reading', level: 'elementary', grade, titleHe: 'האכילו את המפלצת — חיבור וחיסור עד 100', titleEn: 'Feed the Monster — Sums to 100', config: { mode: 'monster', kind: 'sum', max: 100 } } })
        if (grade <= 2) {
          // חשבון בתמונות — סופרים, מחברים, מחסירים ומשווים ציורים (נוצר אקראית בכל משחק)
          const max = grade === 1 ? 10 : 20
          // האכילו את המפלצת — מספרים (כיתה א') ותרגילים
          if (grade === 1) docs.push({ collection: 'games', id: 'math-g1-balloon-number', data: { subjectId: 'math', type: 'reading', level: 'elementary', grade, titleHe: 'פוצצו את הבלון — מספרים', titleEn: 'Balloon Pop — Numbers', config: { mode: 'balloon', kind: 'number', max: 10 } } })
          if (grade === 1) docs.push({ collection: 'games', id: 'math-g1-monster-number', data: { subjectId: 'math', type: 'reading', level: 'elementary', grade, titleHe: 'האכילו את המפלצת — מספרים', titleEn: 'Feed the Monster — Numbers', config: { mode: 'monster', kind: 'number', max: 10 } } })
          docs.push({ collection: 'games', id: `math-g${grade}-monster-sum`, data: { subjectId: 'math', type: 'reading', level: 'elementary', grade, titleHe: 'האכילו את המפלצת — תרגילים', titleEn: 'Feed the Monster — Sums', config: { mode: 'monster', kind: 'sum', max } } })
          const pm: [string, string, string][] = [['count', 'כמה יש? סופרים ציורים', 'Count the Pictures'], ['add', 'חיבור בתמונות', 'Picture Addition'], ['sub', 'חיסור בתמונות', 'Picture Subtraction'], ['compare', 'איפה יש יותר?', 'Which Has More?']]
          for (const [op, he, en] of pm) {
            if (grade === 2 && (op === 'count' || op === 'compare')) continue
            docs.push({ collection: 'games', id: `math-g${grade}-pic-${op}`, data: { subjectId: 'math', type: 'reading', level: 'elementary', grade, titleHe: he, titleEn: en, config: { mode: 'picmath', op, max } } })
          }
        }
        docs.push({ collection: 'games', id: `math-g${grade}-flashcards`, data: { subjectId: 'math', type: 'flashcards', level: 'elementary', grade, titleHe: 'כרטיסיות חשבון', titleEn: 'Math Flashcards', config: { cards: mathCards(grade) } } })
      }
      if (s.id === 'english') {
        const vocab = VOCAB[grade] ?? VOCAB[3]
        docs.push({ collection: 'games', id: `english-g${grade}-flashcards`, data: { subjectId: 'english', type: 'flashcards', level: 'elementary', grade, titleHe: 'כרטיסיות מילים', titleEn: 'Word Flashcards', config: { cards: vocab.map((w) => ({ front: w.en, back: w.he })) } } })
        // זיכרון — 8 זוגות (30 זוגות = 60 קלפים, יותר מדי למסך אחד)
        docs.push({ collection: 'games', id: `english-g${grade}-memory`, data: { subjectId: 'english', type: 'memory', level: 'elementary', grade, titleHe: 'זיכרון מילים', titleEn: 'Word Memory', config: { pairs: shuffle(vocab).slice(0, 8).map((w) => ({ a: w.en, b: w.he })) } } })
      }
      if (s.id === 'science') {
        const cards = SCIENCE_CARDS[grade as 1] ?? []
        docs.push({ collection: 'games', id: `science-g${grade}-flashcards`, data: { subjectId: 'science', type: 'flashcards', level: 'elementary', grade, titleHe: 'כרטיסיות מדע', titleEn: 'Science Flashcards', config: { cards } } })
        docs.push({ collection: 'games', id: `science-g${grade}-memory`, data: { subjectId: 'science', type: 'memory', level: 'elementary', grade, titleHe: 'זיכרון מושגים', titleEn: 'Concept Memory', config: { pairs: shuffle(cards).slice(0, 8).map((c) => ({ a: c.front, b: c.back })) } } })
      }
      if (s.id === 'hebrew') {
        const cards = HEBREW_CARDS[grade as 1] ?? []
        const memTitle = grade <= 3 ? 'זיכרון הפכים' : grade === 4 ? 'זיכרון מילים נרדפות' : 'זיכרון מילים ופירושים'
        docs.push({ collection: 'games', id: `hebrew-g${grade}-flashcards`, data: { subjectId: 'hebrew', type: 'flashcards', level: 'elementary', grade, titleHe: 'כרטיסיות מילים', titleEn: 'Word Flashcards', config: { cards } } })
        docs.push({ collection: 'games', id: `hebrew-g${grade}-memory`, data: { subjectId: 'hebrew', type: 'memory', level: 'elementary', grade, titleHe: memTitle, titleEn: 'Word Memory', config: { pairs: shuffle(cards).slice(0, 8).map((c) => ({ a: c.front, b: c.back })) } } })
      }
      // סיפור עם תמונות — כיתה א' (סיפורים קלים) וכיתה ב' (כולם)
      if (s.id === 'hebrew' && grade <= 3) {
        // כיתה א' — סיפורים קלים; כיתה ב' — כולם; כיתה ג' — הסיפורים הארוכים (קריאה עצמאית + הבנה)
        const stories = grade === 1 ? STORIES.filter((x) => x.level === 1) : grade === 3 ? STORIES.filter((x) => x.level === 2) : STORIES
        if (grade === 2) docs.push({ collection: 'games', id: 'hebrew-g2-balloon-words', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'פוצצו את הבלון — מילים', titleEn: 'Balloon Pop — Words', config: { mode: 'balloon', kind: 'word', maxLen: 7 } } })
        if (grade === 1) docs.push({ collection: 'games', id: 'hebrew-g1-balloon-words', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'פוצצו את הבלון — מילים', titleEn: 'Balloon Pop — Words', config: { mode: 'balloon', kind: 'word' } } })
        if (grade === 1) docs.push({ collection: 'games', id: 'hebrew-g1-balloon-letters', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'פוצצו את הבלון — אותיות', titleEn: 'Balloon Pop — Letters', config: { mode: 'balloon', kind: 'letter' } } })
        if (grade === 1) docs.push({ collection: 'games', id: 'hebrew-g1-monster-letters', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'האכילו את המפלצת — אותיות', titleEn: 'Feed the Monster — Letters', config: { mode: 'monster', kind: 'letter' } } })
        docs.push({ collection: 'games', id: `hebrew-g${grade}-read-story`, data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'סיפור עם תמונות', titleEn: 'Picture Stories', config: { mode: 'story', stories } } })
      }
      // עברית כיתה ב' — גם הם קוראים מתחילים: משחקי המשפטים המנוקדים
      if (s.id === 'hebrew' && grade === 2) {
        docs.push({ collection: 'games', id: 'hebrew-g2-read-sentence', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'משפט ← תמונה', titleEn: 'Sentence to Picture', config: { mode: 'sentence', sentences: READING_SENTENCES } } })
        docs.push({ collection: 'games', id: 'hebrew-g2-read-cloze', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'השלמת משפט', titleEn: 'Complete the Sentence', config: { mode: 'cloze', sentences: READING_SENTENCES } } })
        docs.push({ collection: 'games', id: 'hebrew-g2-read-order', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'סדר את המשפט', titleEn: 'Order the Sentence', config: { mode: 'order', sentences: READING_SENTENCES } } })
        docs.push({ collection: 'games', id: 'hebrew-g2-read-rhyme', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'חרוזים', titleEn: 'Rhymes', config: { mode: 'rhyme', groups: RHYME_GROUPS.map((words) => ({ words })) } } })
      }
      // עברית כיתה א' — משחקי לימוד קריאה עם ניקוד (מילים + תמונות)
      if (s.id === 'hebrew' && grade === 1) {
        docs.push({ collection: 'games', id: 'hebrew-g1-read-pic2word', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'תמונה ← מילה', titleEn: 'Picture to Word', config: { mode: 'pic2word', categories: READING_CATEGORIES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-word2pic', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'מילה ← תמונה', titleEn: 'Word to Picture', config: { mode: 'word2pic', categories: READING_CATEGORIES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-memory', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'זיכרון מילים ותמונות', titleEn: 'Word-Picture Memory', config: { mode: 'memory', categories: READING_CATEGORIES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-firstletter', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'מאיזו אות מתחילה?', titleEn: 'First Letter', config: { mode: 'firstletter', categories: READING_CATEGORIES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-sentence', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'משפט ← תמונה', titleEn: 'Sentence to Picture', config: { mode: 'sentence', sentences: READING_SENTENCES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-cloze', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'השלמת משפט', titleEn: 'Complete the Sentence', config: { mode: 'cloze', sentences: READING_SENTENCES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-lastletter', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'באיזו אות נגמרת?', titleEn: 'Last Letter', config: { mode: 'lastletter', categories: READING_CATEGORIES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-buildword', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'בניית מילה', titleEn: 'Build a Word', config: { mode: 'buildword', categories: READING_CATEGORIES } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-order', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'סדר את המשפט', titleEn: 'Order the Sentence', config: { mode: 'order', sentences: READING_SENTENCES } } })
        // Firestore אינו תומך במערך-בתוך-מערך — עוטפים כל קבוצה באובייקט { words }.
        docs.push({ collection: 'games', id: 'hebrew-g1-read-rhyme', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'חרוזים', titleEn: 'Rhymes', config: { mode: 'rhyme', groups: RHYME_GROUPS.map((words) => ({ words })) } } })
        docs.push({ collection: 'games', id: 'hebrew-g1-read-syllable', data: { subjectId: 'hebrew', type: 'reading', level: 'elementary', grade, titleHe: 'כמה הברות?', titleEn: 'How Many Syllables', config: { mode: 'syllable', words: SYLLABLE_WORDS } } })
      }

      // דף עזר קצר
      const tips: Record<string, string> = {
        math: 'טיפים: קראו את התרגיל לאט, פרקו מספרים גדולים לקטנים, ובדקו את התשובה בסוף. תרגול קצר כל יום עוזר הכי הרבה! 💪',
        english: 'דרכים לזכור מילים: שחקו בכרטיסיות ובזיכרון, אמרו את המילה בקול, וחפשו אותה בשיר או סרטון. ✨',
        hebrew: 'בעברית כדאי לשים לב לשורש המילה, להפכים ולמילים נרדפות. קריאת ספרים מרחיבה את אוצר המילים! 📚',
        science: 'במדע שואלים שאלות על העולם: למה, איך, ומה קורה אם? נסו לצפות, לשער ולבדוק. 🔬',
      }
      docs.push({
        collection: 'materials', id: `${s.id}-g${grade}-help`,
        data: { subjectId: s.id, level: 'elementary', grade, lang: 'he', order: 1, title: `${s.nameHe} — כיתה ${['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו'][grade]}`, bodyMarkdown: tips[s.id] ?? '' },
      })
    }
  }

  // ============ חטיבת ביניים — מתמטיקה ז'–ט' ============
  docs.push({
    collection: 'subjects', id: 'math-middle',
    data: { slug: 'math-middle', level: 'middle_high', nameHe: 'מתמטיקה', nameEn: 'Math', icon: 'Calculator', color: '#7C3AED', gradeFrom: 7, gradeTo: 9, order: 1 },
  })
  for (const grade of [7, 8, 9]) {
    const L = 'middle_high'
    middleMathQuestions(grade).forEach((q, i) => {
      docs.push({
        collection: 'questions', id: `math-middle-g${grade}-q${i}`,
        data: { subjectId: 'math-middle', level: L, grade, lang: 'he', type: 'mc', topic: q.topic,
          prompt: q.prompt, options: q.options, answer: q.answer, explanation: q.explanation, difficulty: q.difficulty },
      })
    })
    const cards = MIDDLE_MATH_CARDS[grade]
    docs.push({ collection: 'games', id: `math-middle-g${grade}-quiz`, data: { subjectId: 'math-middle', type: 'quiz', level: L, grade, titleHe: 'חידון', titleEn: 'Quiz', config: {} } })
    docs.push({ collection: 'games', id: `math-middle-g${grade}-flashcards`, data: { subjectId: 'math-middle', type: 'flashcards', level: L, grade, titleHe: 'כרטיסיות נוסחאות', titleEn: 'Formula Cards', config: { cards } } })
    docs.push({ collection: 'games', id: `math-middle-g${grade}-memory`, data: { subjectId: 'math-middle', type: 'memory', level: L, grade, titleHe: 'זיכרון נוסחאות', titleEn: 'Formula Memory', config: { pairs: shuffle(cards).slice(0, 8).map((c) => ({ a: c.front, b: c.back })) } } })
    docs.push({
      collection: 'materials', id: `math-middle-g${grade}-summary`,
      data: { subjectId: 'math-middle', level: L, grade, lang: 'he', order: 1, title: `סיכום נושאים — כיתה ${['', '', '', '', '', '', '', 'ז׳', 'ח׳', 'ט׳'][grade]}`, bodyMarkdown: MIDDLE_MATH_SUMMARY[grade] },
    })
  }

  return docs
}
