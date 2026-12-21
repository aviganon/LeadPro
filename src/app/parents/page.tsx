import type { Metadata } from 'next'
import Link from 'next/link'
import { JsonLd } from '@/components/seo/SeoShell'
import { ShareWithClass } from '@/components/ShareWithClass'
import { APP_NAME, APP_LOGO } from '@/lib/constants'
import { SITE_URL } from '@/lib/seo'

const title = `משחקי קריאה וחשבון לכיתה א׳–ג׳ בחינם — לימוד קריאה עם ניקוד | ${APP_NAME}`
const description =
  'משחקי לימוד בחינם לכיתות א׳–ג׳: לימוד קריאה עם ניקוד והקראה בקול, סיפורים עם תמונות, חשבון, אנגלית ומדע — לפי תכנית משרד החינוך. בלי הרשמה, צוברים כוכבים ותעודות.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/parents' },
  openGraph: { title, description, url: '/parents', images: ['/og/hero.jpg'] },
}

const GAMES = [
  { art: 'ico_game_story', name: 'סיפור עם תמונות', text: 'סיפורים קצרים מנוקדים, דף אחרי דף, ושאלות הבנה בסוף.', href: '/learn/hebrew?grade=1' },
  { art: 'ico_game_pic2word', name: 'תמונה ← מילה', text: 'רואים ציור ומוצאים את המילה הנכונה. מעל 200 מילים מנוקדות.', href: '/learn/hebrew?grade=1' },
  { art: 'ico_game_buildword', name: 'בניית מילה', text: 'מסדרים אותיות לפי הסדר — מפתח צירוף והגייה.', href: '/learn/hebrew?grade=1' },
  { art: 'ico_game_rhyme', name: 'חרוזים', text: 'מי מתחרז עם בָּלוֹן? מודעות פונולוגית בצורה של משחק.', href: '/learn/hebrew?grade=1' },
  { art: 'ico_game_syllable', name: 'כמה הברות?', text: 'מוחאים כפיים וסופרים הברות — בסיס לקריאה שוטפת.', href: '/learn/hebrew?grade=1' },
  { art: 'ico_game_memory', name: 'זיכרון תרגילים', text: 'חיבור וחיסור דרך משחק זיכרון קלפים.', href: '/learn/math?grade=1' },
  { art: 'ico_game_flashcards', name: 'כרטיסיות באנגלית', text: 'מילים ראשונות באנגלית עם תרגום והקראה.', href: '/learn/english?grade=1' },
  { art: 'ico_game_quiz', name: 'חידון מדע', text: 'שאלות על בעלי חיים, צמחים ומזג אוויר.', href: '/learn/science?grade=1' },
]

const WHY = [
  { art: 'owl_read', title: 'ניקוד מלא והקראה', text: 'כל מילה ומשפט מנוקדים, ולחיצה משמיעה אותם בקול — הילד לא נתקע לבד.' },
  { art: 'reward_star', title: 'כוכבים ותעודות', text: 'כל משחק מוסיף כוכבים, ובכל אבן דרך מקבלים תעודת הצטיינות לשתף עם המשפחה.' },
  { art: 'island_hebrew', title: 'לפי תכנית הלימודים', text: 'התוכן בנוי לפי מה שלומדים בכיתה — קריאה, חשבון, אנגלית ומדע.' },
  { art: 'reward_flame', title: '10 דקות ביום', text: 'משחקים קצרים, רצף ימים ומחמאות — הרגל קטן שעושה הבדל גדול.' },
]

const FAQ = [
  { q: 'האם זה באמת בחינם?', a: 'כן. כל המשחקים פתוחים בחינם, בלי כרטיס אשראי ובלי מנוי.' },
  { q: 'צריך להירשם?', a: 'לא. נכנסים ומשחקים מיד. הרשמה (חינם) רק שומרת את הכוכבים וההתקדמות בין מכשירים.' },
  { q: 'לאיזה גיל זה מתאים?', a: 'המשחקים כאן מיועדים לכיתות א׳–ג׳ (גילאי 6–9). באתר יש גם תוכן לכיתות ד׳–ו׳ ולחטיבת הביניים.' },
  { q: 'הילד/ה עוד לא קורא/ת — זה יעבוד?', a: 'כן. יש הקראה בקול לכל מילה ומשפט, ומשחקים שמתחילים מזיהוי אות ראשונה ותמונה ← מילה.' },
  { q: 'זה עובד בטלפון?', a: 'כן. האתר מותאם לטלפון, טאבלט ומחשב, ואפשר להוסיף אותו למסך הבית כמו אפליקציה.' },
]

const GRADES = [
  { g: 1, name: 'כיתה א׳', tone: 'bg-[var(--sun)]', subjects: ['hebrew', 'math', 'english', 'science'] },
  { g: 2, name: 'כיתה ב׳', tone: 'bg-[var(--sea)]', subjects: ['hebrew', 'math', 'english', 'science'] },
  { g: 3, name: 'כיתה ג׳', tone: 'bg-[var(--coral)]', subjects: ['hebrew', 'math', 'english', 'science'] },
]
const SUBJ: Record<string, string> = { hebrew: 'קריאה ועברית', math: 'חשבון', english: 'אנגלית', science: 'מדע' }

export default function ParentsPage() {
  const faqLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  return (
    <div className="min-h-screen bg-mesh" dir="rtl">
      <JsonLd data={faqLd} />

      {/* כותרת עליונה */}
      <header className="glass sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={APP_LOGO} alt="" width={44} height={44} className="h-11 w-11 object-contain drop-shadow-md" />
            <span className="leading-none"><span className="block font-display text-lg font-bold">{APP_NAME}</span><span className="block text-[10px] font-semibold text-primary">לומדים עד הפסגה</span></span>
          </Link>
          <Link href="/learn/hebrew?grade=1" className="btn-candy btn-sun inline-flex h-10 items-center rounded-xl px-4 text-sm">מתחילים לשחק</Link>
        </div>
      </header>

      {/* גיבור */}
      <section className="relative isolate overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/hero_land.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_65%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(255_248_236/0.92)_0%,rgb(255_248_236/0.8)_55%,rgb(255_248_236/0.55)_80%,#FFF8EC_100%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-14 md:grid-cols-[1.3fr_1fr] md:py-20">
          <div>
            <span className="chip mb-4 inline-flex">⭐ בחינם · בלי הרשמה · ניקוד מלא</span>
            <h1 className="font-display text-4xl font-black leading-tight md:text-6xl">
              משחקי קריאה וחשבון <span className="gradient-text">לכיתה א׳–ג׳</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg/relaxed text-[var(--ink)]/80 md:text-xl/relaxed">
              הילדים לומדים לקרוא, לחשב ולדבר אנגלית — דרך משחקים צבעוניים עם ניקוד, הקראה בקול, כוכבים ותעודות. בלי פרסומות מעצבנות ובלי הרשמה.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {GRADES.map((g) => (
                <Link key={g.g} href={`/learn/hebrew?grade=${g.g}`} className={`btn-candy ${g.g === 1 ? 'btn-sun' : g.g === 2 ? 'btn-sea' : 'btn-coral'} inline-flex h-14 items-center rounded-2xl px-7 text-xl`}>
                  {g.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="relative mx-auto w-56 md:w-72">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/owl_read.webp" alt="ינשופי, הינשוף של ApexLeads, קורא ספר" className="art-drop owl-idle h-auto w-full" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/reward_star.webp" alt="" className="bob absolute -left-4 top-4 h-16 w-16" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/reward_medal.webp" alt="" className="bob absolute -right-2 bottom-6 h-16 w-16" style={{ animationDelay: '-1.5s' }} />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 pb-16">
        {/* המשחקים */}
        <section className="mt-6">
          <h2 className="text-center font-display text-3xl font-bold md:text-4xl">מה מחכה לילדים?</h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-lg text-muted-foreground">כל משחק קצר, צבעוני ומלא מחמאות — ובסופו כוכבים לארנק.</p>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {GAMES.map((g, i) => (
              <Link key={g.name} href={g.href} className="rise paper-card paper-card-hover flex flex-col items-center gap-2 p-4 text-center" style={{ '--i': i } as React.CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/art/${g.art}.webp`} alt="" width={96} height={96} className="art-drop h-24 w-24 object-contain" />
                <h3 className="font-display text-lg font-bold">{g.name}</h3>
                <p className="text-sm text-muted-foreground">{g.text}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* למה */}
        <section className="mt-16 grid gap-4 md:grid-cols-4">
          {WHY.map((w) => (
            <div key={w.title} className="paper-card flex flex-col items-center gap-2 p-5 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/art/${w.art}.webp`} alt="" width={88} height={88} className="art-drop h-[5.5rem] w-[5.5rem] rounded-2xl object-cover" />
              <h3 className="font-display text-xl font-bold">{w.title}</h3>
              <p className="text-muted-foreground">{w.text}</p>
            </div>
          ))}
        </section>

        {/* לפי כיתה */}
        <section className="mt-16">
          <h2 className="text-center font-display text-3xl font-bold md:text-4xl">בוחרים כיתה ומקצוע</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {GRADES.map((g) => (
              <div key={g.g} className="paper-card overflow-hidden">
                <div className={`${g.tone} px-5 py-4 font-display text-2xl font-black text-[var(--ink)] shadow-[inset_0_-5px_0_rgb(0_0_0/0.1)]`}>{g.name}</div>
                <ul className="divide-y divide-border">
                  {g.subjects.map((s) => (
                    <li key={s} className="flex items-center justify-between px-5 py-3">
                      <Link href={`/learn/${s}?grade=${g.g}`} className="font-bold hover:text-[var(--plum)]">משחקי {SUBJ[s]}</Link>
                      <Link href={`/games/${s}/grade-${g.g}`} className="text-sm text-muted-foreground hover:text-foreground">מה בפנים?</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* למורות ולגננות */}
        <section className="mt-16 overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#6C4AB6,#8E6FD8)] p-8 text-white shadow-[0_8px_0_#4E338C] md:p-10">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="font-display text-3xl font-bold">מורה? הורה בקבוצת הכיתה?</h2>
              <p className="mt-2 max-w-2xl text-lg text-white/90">שלחו את הקישור לקבוצת הוואטסאפ של הכיתה — הילדים יכולים לתרגל בבית קריאה וחשבון בחינם, כל אחד בקצב שלו.</p>
            </div>
            <ShareWithClass text="משחקי קריאה וחשבון בחינם לכיתות א׳–ג׳ — עם ניקוד, הקראה בקול, כוכבים ותעודות 🦉⭐" url={`${SITE_URL}/parents`} className="justify-self-start" />
          </div>
        </section>

        {/* שאלות נפוצות */}
        <section className="mt-16">
          <h2 className="text-center font-display text-3xl font-bold md:text-4xl">שאלות של הורים</h2>
          <div className="mx-auto mt-6 max-w-3xl space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="paper-card group p-5 open:shadow-[0_6px_0_var(--border)]">
                <summary className="cursor-pointer list-none font-display text-lg font-bold marker:hidden">
                  <span className="ml-2 inline-block text-[var(--plum)] transition-transform group-open:rotate-90">◂</span>{f.q}
                </summary>
                <p className="mt-2 text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-16 text-center">
          <Link href="/learn/hebrew?grade=1" className="btn-candy btn-sun shine inline-flex h-16 items-center rounded-2xl px-10 text-2xl">יאללה, מתחילים! 🚀</Link>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <nav className="flex flex-wrap justify-center gap-4">
          <Link href="/">דף הבית</Link><Link href="/games">כל משחקי הלימוד</Link><Link href="/privacy">פרטיות</Link><Link href="/terms">תנאי שימוש</Link>
        </nav>
        <p className="mt-3">© {APP_NAME} — לומדים עד הפסגה</p>
      </footer>
    </div>
  )
}
