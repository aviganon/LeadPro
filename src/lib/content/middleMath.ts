/**
 * מתמטיקה לחטיבת ביניים (ז'–ט') — לפי תוכנית הלימודים של משרד החינוך.
 * כל שאלה נוצרת ע"י מחולל שמחשב את התשובה בעצמו (אין תשובות "ידניות"),
 * והמסיחים הם טעויות נפוצות אמיתיות (סימן הפוך, סדר פעולות, שכחת מקדם…).
 * ביטויים מתמטיים עטופים ב-LTR isolate כדי שמינוסים וסוגריים לא יתהפכו בעמוד בעברית.
 */

type Diff = 1 | 2 | 3
export interface MathQ { prompt: string; options: string[]; answer: string; explanation: string; difficulty: Diff; topic: string }

const L = (s: string | number) => `\u2066${s}\u2069` // LTR isolate
const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a
const nz = (a: number, b: number) => { let x = 0; while (x === 0) x = rnd(a, b); return x }
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** מספר בסוגריים אם שלילי: (-3) */
const p = (n: number) => (n < 0 ? `(${n})` : `${n}`)
/** מקדם לפני x: 1→x, -1→-x */
const cx = (a: number, v = 'x') => (a === 1 ? v : a === -1 ? `-${v}` : `${a}${v}`)
/** איבר חופשי עם סימן: +3 / - 3 */
const sg = (n: number) => (n === 0 ? '' : n < 0 ? ` - ${-n}` : ` + ${n}`)
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
const sup = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('')

/** 4 אפשרויות מספריות: התשובה + טעויות נפוצות + שכנים, כולן שונות. */
function numOpts(correct: number, mistakes: number[]): { options: string[]; answer: string } {
  const set: number[] = [correct]
  for (const m of mistakes) if (Number.isInteger(m) && !set.includes(m) && set.length < 4) set.push(m)
  let d = 1
  while (set.length < 4) {
    for (const c of [correct + d, correct - d]) if (!set.includes(c) && set.length < 4) set.push(c)
    d++
  }
  return { options: shuffle(set).map((n) => L(n)), answer: L(correct) }
}
/** 4 אפשרויות טקסט (ביטויים), כולן שונות. */
function textOpts(correct: string, wrong: string[]): { options: string[]; answer: string } {
  const uniq = Array.from(new Set(wrong.filter((w) => w !== correct))).slice(0, 3)
  if (uniq.length < 3) throw new Error(`not enough distractors for ${correct}`)
  return { options: shuffle([correct, ...uniq]).map(L), answer: L(correct) }
}

type Gen = () => MathQ

// ============================ כיתה ז' ============================
const G7: Gen[] = [
  // מספרים מכוונים — חיבור וחיסור
  () => {
    const a = nz(-15, 15), b = nz(-15, 15), r = a - b
    return { topic: 'מספרים מכוונים', difficulty: 1, prompt: `כמה זה ${L(`${a} - ${p(b)}`)}?`, ...numOpts(r, [a + b, -r, b - a]),
      explanation: `חיסור מספר זה חיבור הנגדי שלו: ${L(`${a} - ${p(b)} = ${a} + ${p(-b)} = ${r}`)}` }
  },
  () => {
    const a = nz(-20, 20), b = nz(-20, 20), r = a + b
    return { topic: 'מספרים מכוונים', difficulty: 1, prompt: `כמה זה ${L(`${a} + ${p(b)}`)}?`, ...numOpts(r, [a - b, -r, Math.abs(a) + Math.abs(b)]),
      explanation: `${L(`${a} + ${p(b)} = ${r}`)}` }
  },
  // כפל וחילוק מספרים מכוונים
  () => {
    const a = nz(-12, 12), b = nz(-9, 9), r = a * b
    return { topic: 'מספרים מכוונים', difficulty: 1, prompt: `כמה זה ${L(`${p(a)} · ${p(b)}`)}?`, ...numOpts(r, [-r, a + b, r + (r > 0 ? 1 : -1)]),
      explanation: `סימנים שווים ← חיובי, סימנים שונים ← שלילי. ${L(`${p(a)} · ${p(b)} = ${r}`)}` }
  },
  () => {
    const b = nz(-9, 9), q = nz(-12, 12), a = b * q
    return { topic: 'מספרים מכוונים', difficulty: 2, prompt: `כמה זה ${L(`${p(a)} : ${p(b)}`)}?`, ...numOpts(q, [-q, a - b, b]),
      explanation: `${L(`${p(a)} : ${p(b)} = ${q}`)} — כמו בכפל: סימנים שווים ← חיובי, שונים ← שלילי.` }
  },
  // סדר פעולות
  () => {
    const a = rnd(-10, 10), b = nz(2, 9), c = nz(-6, 6), r = a - b * c
    return { topic: 'סדר פעולות', difficulty: 2, prompt: `כמה זה ${L(`${a} - ${b} · ${p(c)}`)}?`, ...numOpts(r, [(a - b) * c, a + b * c, -r]),
      explanation: `קודם כפל: ${L(`${b} · ${p(c)} = ${b * c}`)}, ואז ${L(`${a} - ${p(b * c)} = ${r}`)}` }
  },
  () => {
    const a = nz(-6, 6), b = nz(-6, 6), c = nz(2, 5), r = (a + b) * c
    return { topic: 'סדר פעולות', difficulty: 2, prompt: `כמה זה ${L(`(${a} + ${p(b)}) · ${c}`)}?`, ...numOpts(r, [a + b * c, -r, a * c + b]),
      explanation: `קודם הסוגריים: ${L(`${a} + ${p(b)} = ${a + b}`)}, ואז ${L(`${p(a + b)} · ${c} = ${r}`)}` }
  },
  // הצבה בביטוי
  () => {
    const a = nz(-5, 5), b = rnd(-9, 9), x = nz(-5, 5), r = a * x + b
    return { topic: 'ביטויים אלגבריים', difficulty: 2, prompt: `מה ערך הביטוי ${L(`${cx(a)}${sg(b)}`)} כאשר ${L(`x = ${x}`)}?`, ...numOpts(r, [a * -x + b, a + x + b, a * x - b]),
      explanation: `מציבים: ${L(`${a} · ${p(x)}${sg(b)} = ${a * x}${sg(b)} = ${r}`)}` }
  },
  // כינוס איברים דומים
  () => {
    const a = nz(-9, 9), b = nz(-9, 9), c = nz(-9, 9), s = a + b + c
    if (s === 0) return G7[7]()
    const e = `${cx(a)}${b < 0 ? ` - ${cx(-b)}` : ` + ${cx(b)}`}${c < 0 ? ` - ${cx(-c)}` : ` + ${cx(c)}`}`
    return { topic: 'ביטויים אלגבריים', difficulty: 1, prompt: `כנסו איברים דומים: ${L(e)}`, ...textOpts(cx(s), [cx(-s), cx(a - b + c) , cx(Math.abs(a) + Math.abs(b) + Math.abs(c)), `${s}`]),
      explanation: `מחברים את המקדמים: ${L(`${a} + ${p(b)} + ${p(c)} = ${s}`)}, לכן ${L(cx(s))}` }
  },
  // משוואה ax + b = c
  () => {
    const a = nz(-9, 9), x = rnd(-10, 10), b = nz(-15, 15), c = a * x + b
    return { topic: 'משוואות', difficulty: 2, prompt: `פתרו: ${L(`${cx(a)}${sg(b)} = ${c}`)}`, ...numOpts(x, [-x, (c + b) / a, c - b]),
      explanation: `מעבירים: ${L(`${cx(a)} = ${c} - ${p(b)} = ${c - b}`)}, מחלקים ב-${L(a)}: ${L(`x = ${x}`)}` }
  },
  // משוואה עם x בשני האגפים
  () => {
    const a = nz(-8, 8); let c = nz(-8, 8); while (a === c) c = nz(-8, 8)
    const x = rnd(-9, 9), b = nz(-12, 12), d = (a - c) * x + b
    return { topic: 'משוואות', difficulty: 3, prompt: `פתרו: ${L(`${cx(a)}${sg(b)} = ${cx(c)}${sg(d)}`)}`, ...numOpts(x, [-x, (d - b) / (a + c), d - b]),
      explanation: `מעבירים את ה-x לאגף אחד: ${L(`${cx(a - c)} = ${d} - ${p(b)} = ${d - b}`)} ← ${L(`x = ${x}`)}` }
  },
  // אחוזים
  () => {
    const pc = pick([10, 20, 25, 30, 40, 50, 60, 75, 15, 5]), base = pick([20, 40, 60, 80, 120, 200, 240, 400, 360, 160]), r = (pc * base) / 100
    if (!Number.isInteger(r)) return G7[10]()
    return { topic: 'אחוזים', difficulty: 1, prompt: `כמה הם ${pc}% מ-${base}?`, ...numOpts(r, [base - r, pc, base / pc]),
      explanation: `${L(`${base} · ${pc}/100 = ${r}`)}` }
  },
  () => {
    const price = pick([80, 120, 200, 240, 300, 400, 500, 160]), pc = pick([10, 20, 25, 50]), up = Math.random() < 0.5
    const r = up ? price * (100 + pc) / 100 : price * (100 - pc) / 100
    return { topic: 'אחוזים', difficulty: 3, prompt: `מחיר של ${price} ₪ ${up ? 'עלה' : 'ירד'} ב-${pc}%. מה המחיר החדש?`, ...numOpts(r, [up ? price - price * pc / 100 : price + price * pc / 100, price * pc / 100, price + (up ? pc : -pc)]),
      explanation: `${pc}% מ-${price} הם ${price * pc / 100}. ${up ? 'מוסיפים' : 'מחסירים'}: ${r} ₪` }
  },
  // יחס
  () => {
    const a = rnd(1, 5), b = rnd(1, 5), k = rnd(2, 12); if (a === b) return G7[12]()
    const total = (a + b) * k, big = Math.max(a, b) * k
    return { topic: 'יחס', difficulty: 2, prompt: `מחלקים ${total} ביחס ${a}:${b}. כמה מקבל החלק הגדול?`, ...numOpts(big, [Math.min(a, b) * k, total / 2, Math.max(a, b) * (k + 1)]),
      explanation: `סך החלקים ${a + b}, כל חלק שווה ${L(`${total} : ${a + b} = ${k}`)}, החלק הגדול: ${L(`${Math.max(a, b)} · ${k} = ${big}`)}` }
  },
  // זוויות
  () => {
    const a = rnd(25, 85), b = rnd(25, 85), r = 180 - a - b
    return { topic: 'זוויות ומשולשים', difficulty: 1, prompt: `במשולש שתי זוויות הן ${a}° ו-${b}°. מה הזווית השלישית?`, ...numOpts(r, [360 - a - b, a + b, 90 - Math.min(a, b)]),
      explanation: `סכום הזוויות במשולש 180°: ${L(`180 - ${a} - ${b} = ${r}`)}°` }
  },
  () => {
    const a = rnd(20, 160); const kind = pick(['צמודה', 'קודקודית'])
    const r = kind === 'צמודה' ? 180 - a : a
    return { topic: 'זוויות ומשולשים', difficulty: 1, prompt: `זווית בת ${a}°. מה גודל הזווית ה${kind} לה?`, ...numOpts(r, [kind === 'צמודה' ? a : 180 - a, 90 - a > 0 ? 90 - a : 360 - a, 360 - a]),
      explanation: kind === 'צמודה' ? `זוויות צמודות משלימות ל-180°: ${L(`180 - ${a} = ${r}`)}°` : `זוויות קודקודיות שוות זו לזו: ${a}°` }
  },
  () => {
    const base = rnd(30, 80) * 2, top = 180 - base
    const r = base / 2
    return { topic: 'זוויות ומשולשים', difficulty: 2, prompt: `במשולש שווה-שוקיים זווית הראש היא ${top}°. מה גודל כל זווית בסיס?`, ...numOpts(r, [top, 180 - top, top / 2]),
      explanation: `זוויות הבסיס שוות: ${L(`(180 - ${top}) : 2 = ${r}`)}°` }
  },
]

// ============================ כיתה ח' ============================
const G8: Gen[] = [
  // פונקציה קווית — הצבה
  () => {
    const m = nz(-5, 5), b = rnd(-9, 9), x = nz(-6, 6), y = m * x + b
    return { topic: 'פונקציה קווית', difficulty: 1, prompt: `נתונה הפונקציה ${L(`y = ${cx(m)}${sg(b)}`)}. מה ערך y כאשר ${L(`x = ${x}`)}?`, ...numOpts(y, [m * -x + b, m + x + b, m * x - b]),
      explanation: `${L(`y = ${m} · ${p(x)}${sg(b)} = ${y}`)}` }
  },
  // שיפוע משתי נקודות
  () => {
    const m = nz(-6, 6), x1 = rnd(-5, 4), dx = nz(1, 5), y1 = rnd(-8, 8), x2 = x1 + dx, y2 = y1 + m * dx
    return { topic: 'פונקציה קווית', difficulty: 2, prompt: `מה שיפוע הישר העובר בנקודות ${L(`(${x1}, ${y1})`)} ו-${L(`(${x2}, ${y2})`)}?`, ...numOpts(m, [-m, dx === 0 ? 0 : (y2 + y1) / dx, y2 - y1]),
      explanation: `${L(`m = (${y2} - ${p(y1)}) / (${x2} - ${p(x1)}) = ${y2 - y1} / ${dx} = ${m}`)}` }
  },
  // נקודת חיתוך עם ציר x
  () => {
    const m = nz(-6, 6), x0 = rnd(-8, 8), b = -m * x0
    if (b === 0) return G8[2]()
    return { topic: 'פונקציה קווית', difficulty: 2, prompt: `באיזה ערך x חותך הישר ${L(`y = ${cx(m)}${sg(b)}`)} את ציר x?`, ...numOpts(x0, [-x0, b, m]),
      explanation: `בציר x מתקיים ${L('y = 0')}: ${L(`${cx(m)}${sg(b)} = 0`)} ← ${L(`x = ${x0}`)}` }
  },
  () => {
    const m = nz(-6, 6), b = nz(-12, 12)
    return { topic: 'פונקציה קווית', difficulty: 1, prompt: `באיזו נקודה חותך הישר ${L(`y = ${cx(m)}${sg(b)}`)} את ציר y?`, ...textOpts(`(0, ${b})`, [`(${b}, 0)`, `(0, ${m})`, `(0, ${-b})`, `(${-b}, 0)`, `(0, ${b + m})`]),
      explanation: `בציר y מתקיים ${L('x = 0')}, לכן ${L(`y = ${b}`)}` }
  },
  // מערכת משוואות
  () => {
    const x = rnd(-9, 9), y = rnd(-9, 9)
    return { topic: 'מערכת משוואות', difficulty: 2, prompt: `פתרו את המערכת: ${L(`x + y = ${x + y}`)} , ${L(`x - y = ${x - y}`)}. מה ערכו של x?`, ...numOpts(x, [y, -x, x + y]),
      explanation: `מחברים את המשוואות: ${L(`2x = ${2 * x}`)} ← ${L(`x = ${x}`)} (ואז ${L(`y = ${y}`)})` }
  },
  () => {
    const x = rnd(-6, 6), y = rnd(-6, 6), a = nz(2, 4), b = nz(1, 3)
    return { topic: 'מערכת משוואות', difficulty: 3, prompt: `פתרו: ${L(`${a}x + y = ${a * x + y}`)} , ${L(`x - ${b === 1 ? '' : b}y = ${x - b * y}`)}. מה ערכו של y?`, ...numOpts(y, [x, -y, a * x + y]),
      explanation: `מבודדים ${L(`y = ${a * x + y} - ${a}x`)} ומציבים במשוואה השנייה, ומקבלים ${L(`x = ${x}`)}, ${L(`y = ${y}`)}` }
  },
  // חזקות
  () => {
    const base = pick([2, 3, -2, -3, 5, 10, -1]), e = base === 10 || base === 5 ? rnd(2, 3) : base === -1 ? rnd(3, 8) : rnd(2, 5), r = base ** e
    return { topic: 'חזקות', difficulty: 1, prompt: `כמה זה ${L(`${p(base)}${sup(e)}`)}?`, ...numOpts(r, [base * e, -r, base ** (e - 1)]),
      explanation: `${L(`${p(base)}${sup(e)}`)} = ${L(p(base))} כפול עצמו ${e} פעמים = ${L(r)}` }
  },
  () => {
    const m = rnd(2, 9), n = rnd(2, 9), op = pick(['·', ':'])
    if (op === ':' && m <= n) return G8[7]()
    const r = op === '·' ? m + n : m - n
    return { topic: 'חזקות', difficulty: 2, prompt: `${L(`a${sup(m)} ${op} a${sup(n)} = aⁿ`)} — מה n?`, ...numOpts(r, [op === '·' ? m * n : m + n, op === '·' ? m - n : Math.round(m / n), r + 1]),
      explanation: op === '·' ? `בכפל חזקות עם בסיס זהה מחברים מעריכים: ${L(`${m} + ${n} = ${r}`)}` : `בחילוק מחסירים מעריכים: ${L(`${m} - ${n} = ${r}`)}` }
  },
  // פיתגורס
  () => {
    const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [15, 20, 25]])
    return { topic: 'משפט פיתגורס', difficulty: 2, prompt: `במשולש ישר-זווית הניצבים הם ${a} ו-${b}. מה אורך היתר?`, ...numOpts(c, [a + b, c + 1, Math.abs(b - a)]),
      explanation: `${L(`c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`)} ← ${L(`c = ${c}`)}` }
  },
  () => {
    const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [20, 21, 29], [7, 24, 25]])
    return { topic: 'משפט פיתגורס', difficulty: 3, prompt: `במשולש ישר-זווית היתר ${c} וניצב אחד ${a}. מה אורך הניצב השני?`, ...numOpts(b, [c - a, c + a, a]),
      explanation: `${L(`b² = ${c}² - ${a}² = ${c * c} - ${a * a} = ${b * b}`)} ← ${L(`b = ${b}`)}` }
  },
  // שטחים
  () => {
    const a = rnd(3, 14), b = rnd(3, 14), h = rnd(2, 12)
    const s = ((a + b) * h) / 2; if (!Number.isInteger(s)) return G8[10]()
    return { topic: 'שטחים ונפחים', difficulty: 2, prompt: `מה שטח טרפז שבסיסיו ${a} ו-${b} וגובהו ${h}?`, ...numOpts(s, [(a + b) * h, a * b * h / 2, a * h]),
      explanation: `${L(`S = (${a} + ${b}) · ${h} / 2 = ${s}`)}` }
  },
  () => {
    const r = rnd(3, 10)
    return { topic: 'שטחים ונפחים', difficulty: 2, prompt: `מה שטח עיגול שרדיוסו ${r}?`, ...textOpts(`${r * r}π`, [`${2 * r}π`, `${r}π`, `${4 * r * r}π`]),
      explanation: `${L(`S = πr² = π · ${r}² = ${r * r}π`)}` }
  },
  () => {
    const a = rnd(2, 10), b = rnd(2, 10), c = rnd(2, 10)
    return { topic: 'שטחים ונפחים', difficulty: 1, prompt: `מה נפח תיבה שמידותיה ${a}, ${b}, ${c}?`, ...numOpts(a * b * c, [a + b + c, 2 * (a * b + b * c + a * c), a * b]),
      explanation: `${L(`V = ${a} · ${b} · ${c} = ${a * b * c}`)}` }
  },
  () => {
    const r = rnd(2, 6), h = rnd(2, 10)
    return { topic: 'שטחים ונפחים', difficulty: 3, prompt: `מה נפח גליל שרדיוס בסיסו ${r} וגובהו ${h}?`, ...textOpts(`${r * r * h}π`, [`${2 * r * h}π`, `${r * h}π`, `${2 * r * r * h}π`, `${r * r + h}π`]),
      explanation: `${L(`V = πr²h = π · ${r * r} · ${h} = ${r * r * h}π`)}` }
  },
  // הסתברות
  () => {
    const q = pick<[string, string, string[]]>([
      ['זורקים קובייה. מה ההסתברות לקבל מספר זוגי?', '1/2', ['1/3', '1/6', '2/3']],
      ['זורקים קובייה. מה ההסתברות לקבל 6?', '1/6', ['1/2', '1/3', '6/6']],
      ['זורקים קובייה. מה ההסתברות לקבל מספר גדול מ-4?', '1/3', ['1/2', '1/6', '2/3']],
      ['זורקים מטבע. מה ההסתברות לקבל "עץ"?', '1/2', ['1/4', '1', '2/3']],
      ['בשקית 3 כדורים אדומים ו-5 כחולים. מה ההסתברות להוציא אדום?', '3/8', ['3/5', '5/8', '1/3']],
      ['בשקית 4 כדורים לבנים ו-6 שחורים. מה ההסתברות להוציא שחור?', '3/5', ['2/5', '6/4', '1/6']],
      ['זורקים קובייה. מה ההסתברות לקבל מספר ראשוני?', '1/2', ['1/3', '2/3', '1/6']],
    ])
    return { topic: 'הסתברות', difficulty: 2, prompt: q[0], ...textOpts(q[1], q[2]),
      explanation: 'הסתברות = מספר התוצאות הרצויות חלקי מספר כל התוצאות האפשריות.' }
  },
  // משוואה עם שבר
  () => {
    const a = pick([2, 3, 4, 5]), x = a * rnd(-6, 8), b = rnd(-9, 9), c = x / a + b
    return { topic: 'משוואות', difficulty: 2, prompt: `פתרו: ${L(`x/${a}${sg(b)} = ${c}`)}`, ...numOpts(x, [(c - b) / 1, (c + b) * a, c * a]),
      explanation: `${L(`x/${a} = ${c} - ${p(b)} = ${c - b}`)} ← כופלים ב-${a}: ${L(`x = ${x}`)}` }
  },
]

// ============================ כיתה ט' ============================
const G9: Gen[] = [
  // פתיחת סוגריים (x+a)(x+b)
  () => {
    const a = nz(-7, 7), b = nz(-7, 7), s = a + b, m = a * b
    const tri = (S: number, M: number) => `x²${S === 0 ? '' : S === 1 ? ' + x' : S === -1 ? ' - x' : sg(S) + 'x'}${M === 0 ? '' : sg(M)}`
    return { topic: 'כפל מקוצר ופתיחת סוגריים', difficulty: 2, prompt: `פתחו סוגריים: ${L(`(x${sg(a)})(x${sg(b)})`)}`, ...textOpts(tri(s, m), [tri(m, s), tri(s, -m), tri(-s, m), tri(s + 1, m)]),
      explanation: `${L(`x² + ${p(a)}x + ${p(b)}x + ${p(a)}·${p(b)} = ${tri(s, m)}`)}` }
  },
  () => {
    const a = nz(1, 9), sign = pick([1, -1])
    const sq = (s2: number, k: number) => `x²${sg(s2)}x${sg(k)}`
    return { topic: 'כפל מקוצר ופתיחת סוגריים', difficulty: 2, prompt: `פתחו לפי נוסחת הכפל המקוצר: ${L(`(x${sg(sign * a)})²`)}`, ...textOpts(sq(2 * sign * a, a * a), [`x²${sg(a * a)}`, sq(sign * a, a * a), sq(2 * sign * a, -a * a)]),
      explanation: `${L(`(a ± b)² = a² ± 2ab + b²`)} ← ${L(sq(2 * sign * a, a * a))}` }
  },
  () => {
    const n = pick([20, 30, 40, 50, 60, 70, 80, 90, 100]), d = rnd(1, 4), r = n * n - d * d
    return { topic: 'כפל מקוצר ופתיחת סוגריים', difficulty: 3, prompt: `חשבו בעזרת הפרש ריבועים: ${L(`${n + d} · ${n - d}`)}`, ...numOpts(r, [n * n, n * n + d * d, r - 2 * d]),
      explanation: `${L(`(${n} + ${d})(${n} - ${d}) = ${n}² - ${d}² = ${n * n} - ${d * d} = ${r}`)}` }
  },
  // פירוק לגורמים
  () => {
    const a = nz(-8, 8); let b = nz(-8, 8); while (a === -b || a === b) b = nz(-8, 8)
    const s = a + b, m = a * b
    const f = (u: number, v: number) => `(x${sg(u)})(x${sg(v)})`
    return { topic: 'פירוק לגורמים', difficulty: 3, prompt: `פרקו לגורמים: ${L(`x²${s === 1 ? ' + x' : s === -1 ? ' - x' : sg(s) + 'x'}${sg(m)}`)}`, ...textOpts(f(a, b), [f(-a, -b), f(a, -b), f(s, 1), f(-a, b)]),
      explanation: `מחפשים שני מספרים שמכפלתם ${L(m)} וסכומם ${L(s)}: ${L(a)} וגם ${L(b)}` }
  },
  // משוואה ריבועית
  () => {
    const a = rnd(-8, 8); let b = rnd(-8, 8); if (a === b) b = a + 2
    const s = -(a + b), m = a * b
    const eq = `x²${s === 0 ? '' : s === 1 ? ' + x' : s === -1 ? ' - x' : sg(s) + 'x'}${m === 0 ? '' : sg(m)} = 0`
    const sol = (u: number, v: number) => `x = ${Math.min(u, v)}, x = ${Math.max(u, v)}`
    return { topic: 'משוואה ריבועית', difficulty: 3, prompt: `פתרו: ${L(eq)}`, ...textOpts(sol(a, b), [sol(-a, -b), sol(a, -b), sol(-a, b), sol(a + 1, b)]),
      explanation: `מפרקים: ${L(`(x${sg(-a)})(x${sg(-b)}) = 0`)} ← ${L(sol(a, b))}` }
  },
  // קודקוד פרבולה
  () => {
    const h = rnd(-6, 6), k = rnd(-9, 9)
    const f = `y = (x${h === 0 ? '' : sg(-h)})²${k === 0 ? '' : sg(k)}`
    return { topic: 'פונקציה ריבועית', difficulty: 2, prompt: `מהו קודקוד הפרבולה ${L(f)}?`, ...textOpts(`(${h}, ${k})`, [`(${-h}, ${k})`, `(${k}, ${h})`, `(${h}, ${-k})`, `(${-h}, ${-k})`]),
      explanation: `בצורה ${L('y = (x - h)² + k')} הקודקוד הוא ${L('(h, k)')}, כאן ${L(`(${h}, ${k})`)}` }
  },
  () => {
    const h = nz(-6, 6), b = -2 * h, c = rnd(-9, 9)
    return { topic: 'פונקציה ריבועית', difficulty: 3, prompt: `מהו שיעור ה-x של קודקוד הפרבולה ${L(`y = x²${sg(b)}x${c === 0 ? '' : sg(c)}`)}?`, ...numOpts(h, [-h, b, c]),
      explanation: `${L(`x = -b / 2a = ${-b} / 2 = ${h}`)}` }
  },
  () => {
    const a = pick([1, 2, -1, 3]), b = rnd(-6, 6), c = rnd(-9, 9), x = rnd(-4, 4), y = a * x * x + b * x + c
    return { topic: 'פונקציה ריבועית', difficulty: 2, prompt: `מה ערך הפונקציה ${L(`y = ${cx(a, 'x²')}${b === 0 ? '' : sg(b) + 'x'}${c === 0 ? '' : sg(c)}`)} כאשר ${L(`x = ${x}`)}?`, ...numOpts(y, [a * -x * x + b * x + c, a * 2 * x + b * x + c, y + 2 * b * x || y + 3]),
      explanation: `${L(`y = ${a}·${p(x)}² + ${p(b)}·${p(x)} + ${p(c)} = ${y}`)} (שימו לב: ${L(`${p(x)}² = ${x * x}`)})` }
  },
  // שורשים
  () => {
    const n = rnd(2, 20)
    return { topic: 'שורשים', difficulty: 1, prompt: `כמה זה ${L(`√${n * n}`)}?`, ...numOpts(n, [n * n / 2, -n, n + 1]),
      explanation: `${L(`${n}² = ${n * n}`)} ולכן ${L(`√${n * n} = ${n}`)}` }
  },
  () => {
    const a = rnd(2, 7), b = pick([2, 3, 5, 6, 7])
    return { topic: 'שורשים', difficulty: 3, prompt: `פשטו: ${L(`√${a * a * b}`)}`, ...textOpts(`${a}√${b}`, [`${b}√${a}`, `${a * a}√${b}`, `${a}√${b * a}`, `${a + b}`]),
      explanation: `${L(`√${a * a * b} = √(${a * a} · ${b}) = ${a}√${b}`)}` }
  },
  // דמיון
  () => {
    const k = rnd(2, 4), s = rnd(3, 9)
    return { topic: 'דמיון משולשים', difficulty: 2, prompt: `שני משולשים דומים ביחס ${L(`1:${k}`)}. צלע במשולש הקטן ${s}. מה אורך הצלע המתאימה בגדול?`, ...numOpts(s * k, [s + k, s * k * k, s]),
      explanation: `כופלים ביחס הדמיון: ${L(`${s} · ${k} = ${s * k}`)}` }
  },
  () => {
    const k = rnd(2, 4), A = rnd(3, 12)
    return { topic: 'דמיון משולשים', difficulty: 3, prompt: `שני משולשים דומים ביחס ${L(`1:${k}`)}. שטח הקטן ${A}. מה שטח הגדול?`, ...numOpts(A * k * k, [A * k, A + k * k, A * k * k * k]),
      explanation: `יחס השטחים הוא ריבוע יחס הדמיון: ${L(`${A} · ${k}² = ${A * k * k}`)}` }
  },
  // אי-שוויון
  () => {
    const a = nz(-6, 6), x = nz(-8, 8), b = rnd(-10, 10), c = a * x + b, gt = Math.random() < 0.5
    const op = gt ? '>' : '<'
    const flip = a < 0 ? (gt ? '<' : '>') : op
    return { topic: 'אי-שוויונים', difficulty: 3, prompt: `פתרו: ${L(`${cx(a)}${sg(b)} ${op} ${c}`)}`, ...textOpts(`x ${flip} ${x}`, [`x ${flip === '>' ? '<' : '>'} ${x}`, `x ${flip} ${-x}`, `x ${flip === '>' ? '<' : '>'} ${-x}`]),
      explanation: a < 0 ? `מחלקים במספר שלילי (${L(a)}) — כיוון האי-שוויון מתהפך: ${L(`x ${flip} ${x}`)}` : `${L(`${cx(a)} ${op} ${c - b}`)} ← ${L(`x ${flip} ${x}`)}` }
  },
  // מערכת בהצבה
  () => {
    const m = nz(-4, 4), b = rnd(-6, 6), x = rnd(-5, 5), y = m * x + b, a = nz(1, 4), c = a * x + y
    return { topic: 'מערכת משוואות', difficulty: 3, prompt: `פתרו: ${L(`y = ${cx(m)}${sg(b)}`)} , ${L(`${cx(a)} + y = ${c}`)}. מה ערכו של x?`, ...numOpts(x, [-x, y, c - b]),
      explanation: `מציבים את y: ${L(`${cx(a)} + ${cx(m)}${sg(b)} = ${c}`)} ← ${L(`${cx(a + m)} = ${c - b}`)} ← ${L(`x = ${x}`)}` }
  },
]

const BANKS: Record<number, Gen[]> = { 7: G7, 8: G8, 9: G9 }

/** כ-70 שאלות לכיתה, בלי כפילויות בנוסח, מאוזנות בין הנושאים. */
export function middleMathQuestions(grade: number, count = 72): MathQ[] {
  const gens = BANKS[grade]; if (!gens) return []
  const out: MathQ[] = []; const seen = new Set<string>()
  let guard = 0
  while (out.length < count && guard++ < count * 40) {
    let q: MathQ
    try { q = gens[(out.length + guard) % gens.length]() } catch { continue } // מקרה נדיר בלי מספיק מסיחים — מגרילים שוב
    if (seen.has(q.prompt)) continue
    seen.add(q.prompt); out.push(q)
  }
  return out
}

/** כרטיסיות נוסחאות ומושגים לכל כיתה. */
export const MIDDLE_MATH_CARDS: Record<number, { front: string; back: string }[]> = {
  7: [
    { front: 'מינוס כפול מינוס', back: 'פלוס' },
    { front: 'מינוס כפול פלוס', back: 'מינוס' },
    { front: 'חיסור מספר שלילי', back: 'כמו חיבור: a − (−b) = a + b' },
    { front: 'סדר פעולות', back: 'סוגריים ← חזקות ← כפל/חילוק ← חיבור/חיסור' },
    { front: 'איברים דומים', back: 'איברים עם אותה אות באותה חזקה — מחברים את המקדמים' },
    { front: 'פתרון משוואה', back: 'מה שעושים לאגף אחד — עושים גם לשני' },
    { front: 'p% מ-N', back: 'N · p / 100' },
    { front: 'סכום זוויות במשולש', back: '180°' },
    { front: 'זוויות צמודות', back: 'משלימות ל-180°' },
    { front: 'זוויות קודקודיות', back: 'שוות זו לזו' },
    { front: 'משולש שווה-שוקיים', back: 'זוויות הבסיס שוות' },
    { front: 'חלוקה ביחס a:b', back: 'מחלקים את הכמות ב-(a+b) וכופלים בכל חלק' },
  ],
  8: [
    { front: 'פונקציה קווית', back: 'y = mx + b' },
    { front: 'שיפוע משתי נקודות', back: 'm = (y₂ − y₁) / (x₂ − x₁)' },
    { front: 'חיתוך עם ציר y', back: 'מציבים x = 0 ← הנקודה (0, b)' },
    { front: 'חיתוך עם ציר x', back: 'מציבים y = 0 ופותרים' },
    { front: 'aᵐ · aⁿ', back: 'aᵐ⁺ⁿ' },
    { front: 'aᵐ : aⁿ', back: 'aᵐ⁻ⁿ' },
    { front: 'a⁰', back: '1 (כאשר a ≠ 0)' },
    { front: 'משפט פיתגורס', back: 'a² + b² = c² (c — היתר)' },
    { front: 'שטח טרפז', back: '(a + b) · h / 2' },
    { front: 'שטח עיגול', back: 'πr²' },
    { front: 'היקף מעגל', back: '2πr' },
    { front: 'נפח גליל', back: 'πr²h' },
    { front: 'הסתברות', back: 'תוצאות רצויות / כל התוצאות' },
  ],
  9: [
    { front: '(a + b)²', back: 'a² + 2ab + b²' },
    { front: '(a − b)²', back: 'a² − 2ab + b²' },
    { front: '(a + b)(a − b)', back: 'a² − b²' },
    { front: 'נוסחת השורשים', back: 'x = (−b ± √(b² − 4ac)) / 2a' },
    { front: 'קודקוד פרבולה (x)', back: 'x = −b / 2a' },
    { front: 'y = (x − h)² + k', back: 'הקודקוד הוא (h, k)' },
    { front: 'a > 0 בפרבולה', back: 'פרבולה "מחייכת" — יש לה מינימום' },
    { front: 'דמיון — צלעות', back: 'מתאימות ביחס k' },
    { front: 'דמיון — שטחים', back: 'ביחס k²' },
    { front: 'חילוק אי-שוויון במספר שלילי', back: 'כיוון האי-שוויון מתהפך' },
    { front: '√(a² · b)', back: 'a√b (כאשר a ≥ 0)' },
  ],
}

/** דף סיכום לכל כיתה (Markdown). */
export const MIDDLE_MATH_SUMMARY: Record<number, string> = {
  7: `## מספרים מכוונים
- **חיבור**: סימנים שווים — מחברים ושומרים על הסימן; שונים — מחסירים ולוקחים את סימן הגדול בערכו המוחלט.
- **חיסור**: \`a − (−b) = a + b\`
- **כפל וחילוק**: סימנים שווים ← חיובי, שונים ← שלילי.

## סדר פעולות
סוגריים ← חזקות ← כפל וחילוק (משמאל לימין) ← חיבור וחיסור.

## ביטויים ומשוואות
- כינוס איברים דומים: \`3x + 5x − 2x = 6x\`
- פתרון משוואה: מעבירים איברים עם x לאגף אחד ומספרים לשני, ומחלקים במקדם.

## אחוזים ויחס
- \`p%\` מ-N = \`N · p / 100\`
- עלייה ב-p%: כופלים ב-\`(100 + p) / 100\`; ירידה: ב-\`(100 − p) / 100\`
- חלוקה ביחס a:b — כל חלק שווה \`כמות / (a + b)\`

## זוויות
סכום זוויות במשולש 180° · צמודות 180° · קודקודיות שוות · במשולש שווה-שוקיים זוויות הבסיס שוות.`,
  8: `## פונקציה קווית \`y = mx + b\`
- \`m\` — השיפוע: \`(y₂ − y₁) / (x₂ − x₁)\`. חיובי ← עולה, שלילי ← יורד.
- \`b\` — החיתוך עם ציר y: הנקודה \`(0, b)\`.
- חיתוך עם ציר x: מציבים \`y = 0\`.

## מערכת משוואות
שיטת השוואת מקדמים (מחברים/מחסירים משוואות) או שיטת ההצבה.

## חזקות
\`aᵐ · aⁿ = aᵐ⁺ⁿ\` · \`aᵐ : aⁿ = aᵐ⁻ⁿ\` · \`(aᵐ)ⁿ = aᵐⁿ\` · \`a⁰ = 1\`

## משפט פיתגורס
במשולש ישר-זווית: \`a² + b² = c²\`. שלשות נפוצות: 3-4-5, 5-12-13, 8-15-17, 7-24-25.

## שטחים ונפחים
טרפז \`(a+b)·h/2\` · עיגול \`πr²\` · היקף מעגל \`2πr\` · תיבה \`a·b·c\` · גליל \`πr²h\`

## הסתברות
מספר התוצאות הרצויות חלקי מספר כל התוצאות האפשריות (כשכולן שוות סיכוי).`,
  9: `## כפל מקוצר
\`(a + b)² = a² + 2ab + b²\` · \`(a − b)² = a² − 2ab + b²\` · \`(a + b)(a − b) = a² − b²\`

## פירוק טרינום \`x² + sx + m\`
מחפשים שני מספרים שמכפלתם m וסכומם s.

## משוואה ריבועית \`ax² + bx + c = 0\`
פירוק לגורמים, או נוסחת השורשים: \`x = (−b ± √(b² − 4ac)) / 2a\`

## פונקציה ריבועית
- קודקוד: \`x = −b / 2a\`, ואז מציבים כדי למצוא y.
- בצורה \`y = (x − h)² + k\` הקודקוד הוא \`(h, k)\`.
- a > 0 ← מינימום; a < 0 ← מקסימום.

## אי-שוויונים
פותרים כמו משוואה — אבל בכפל/חילוק במספר שלילי **הופכים את כיוון הסימן**.

## דמיון משולשים
יחס הצלעות k · יחס השטחים k².`,
}
