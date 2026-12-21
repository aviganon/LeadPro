'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { LangToggle } from '@/components/LangToggle'
import { UserMenu } from '@/components/UserMenu'
import { Art, SUBJECT_ART, type ArtName } from '@/components/Art'
import { getGlobalStats, getStars, getStreak } from '@/lib/localProgress'
import { APP_LOGO, APP_NAME } from '@/lib/constants'
import { SEO_COURSES } from '@/lib/courses'

// ===== עזרי אנימציה =====

/** מגלה את הילדים בהחלקה עדינה כשהם נכנסים לתצוגה. */
function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let io: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setShown(true) }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
      io.observe(el)
    }
    const fb = window.setTimeout(() => setShown(true), 1200)
    return () => { io?.disconnect(); window.clearTimeout(fb) }
  }, [])
  return (
    <div ref={ref} className={`transition-all duration-700 ease-out ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} ${className ?? ''}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}

function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 1100)
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
        if (p < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [to])
  return <span ref={ref}>{n.toLocaleString('he-IL')}{suffix}</span>
}

/** ענן מצויר (CSS) שנע לאט. */
function Cloud({ className, delay = '0s' }: { className: string; delay?: string }) {
  return (
    <div aria-hidden className={`absolute cloud-drift ${className}`} style={{ animationDelay: delay }}>
      <div className="relative h-full w-full">
        <span className="absolute bottom-0 left-0 h-[55%] w-full rounded-full bg-white/90" />
        <span className="absolute bottom-[25%] left-[18%] h-[70%] w-[42%] rounded-full bg-white/90" />
        <span className="absolute bottom-[20%] left-[45%] h-[85%] w-[38%] rounded-full bg-white/90" />
      </div>
    </div>
  )
}

const ROTATE = ['חשבון', 'קריאה', 'אנגלית', 'מדעים', 'בטיחות בבנייה', 'סטטיקה']

const SUBJECTS: { id: keyof typeof SUBJECT_ART; name: string; desc: string; color: string }[] = [
  { id: 'math', name: 'אי החשבון', desc: 'מגדלי מספרים, חשבונייה ובעיות מילוליות', color: 'var(--plum)' },
  { id: 'hebrew', name: 'יער הקריאה', desc: '11 משחקי קריאה עם ניקוד והקראה קולית', color: '#D6457F' },
  { id: 'english', name: 'נמל האנגלית', desc: 'מילים, דקדוק וכרטיסיות — מפליגים לאנגלית', color: '#1F9C92' },
  { id: 'science', name: 'גבעת המדע', desc: 'גוף האדם, טבע, חומרים, אנרגיה וחלל', color: '#3E9A4B' },
]
const GRADES = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳']

function Navbar() {
  const { user } = useAuth()
  const [points, setPoints] = useState(0)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- post-hydration read from localStorage
  useEffect(() => { setPoints(getStars() + getGlobalStats().points) }, [])

  return (
    <nav className="fixed top-0 inset-x-0 z-50 glass">
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={APP_LOGO} alt="" className="w-10 h-10 rounded-2xl shadow-md object-cover group-hover:rotate-[-6deg] transition-transform" width={40} height={40} />
          <span className="leading-none">
            <span className="block text-xl font-bold font-display text-[var(--ink)]">{APP_NAME}</span>
            <span className="hidden sm:block text-[11px] font-semibold text-[var(--plum)]">לומדים עד הפסגה</span>
          </span>
        </Link>
        <div className="hidden md:flex items-center gap-1 text-sm font-semibold">
          <Link href="/games" className="rounded-xl px-3 py-2 hover:bg-secondary">משחקים</Link>
          <Link href="/courses/6966" className="rounded-xl px-3 py-2 hover:bg-secondary">מבחני מה״ט</Link>
          <a href="#islands" className="rounded-xl px-3 py-2 hover:bg-secondary">האיים</a>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          {points > 0 && (
            <span className="chip !py-1 text-[var(--ink)]" title="הכוכבים שצברת">
              <Art name="reward_star" fallback="⭐" size={20} />
              {points.toLocaleString('he-IL')}
            </span>
          )}
          {user && <Link href="/learn" className="btn-candy btn-sun hidden sm:inline-flex h-9 items-center rounded-xl px-4 text-sm">ללמוד</Link>}
          <LangToggle />
          <UserMenu />
        </div>
      </div>
    </nav>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const [wi, setWi] = useState(0)
  useEffect(() => { const id = window.setInterval(() => setWi((i) => i + 1), 2200); return () => window.clearInterval(id) }, [])
  const word = ROTATE[wi % ROTATE.length]

  const [stats, setStats] = useState({ points: 0, answered: 0, subjects: 0, streak: 0 })
  // eslint-disable-next-line react-hooks/set-state-in-effect -- post-hydration read from localStorage
  useEffect(() => { const g = getGlobalStats(); setStats({ ...g, points: getStars() + g.points, streak: getStreak().streak }) }, [])
  const hasProgress = stats.answered > 0 || stats.points > 0

  // ינשופי קופץ כשלוחצים עליו
  const [hop, setHop] = useState(0)

  return (
    <div className="min-h-screen bg-mesh relative overflow-x-hidden text-[var(--ink)]">
      <Navbar />

      {/* ===== HERO — האי והפסגה ===== */}
      <section className="relative isolate min-h-[100svh] overflow-hidden">
        <picture>
          <source media="(max-width: 767px)" srcSet="/art/hero_port.webp" />
          { }
          <img src="/art/hero_land.webp" alt="אי הלמידה — שביל שמטפס מהחוף אל המצפה שבפסגה" fetchPriority="high"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_70%] md:object-center" />
        </picture>
        {/* שמיים בהירים מאחורי הכותרת + מעבר רך לנייר בתחתית */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(143_211_255/0.75)_0%,rgb(143_211_255/0.25)_32%,transparent_50%,transparent_80%,#FFF8EC_100%)]" />
        <Cloud className="top-[16%] right-[6%] h-14 w-36 opacity-90" />
        <Cloud className="top-[26%] left-[4%] h-10 w-28 opacity-80" delay="-5s" />
        <Cloud className="top-[9%] left-[34%] h-8 w-24 opacity-70" delay="-9s" />

        <div className="container relative mx-auto px-5 pt-28 md:pt-32 text-center">
          {/* הילה בהירה מאחורי הטקסט — קריאות על רקע ההר */}
          <div aria-hidden className="absolute left-1/2 top-16 -z-10 h-[26rem] w-[min(52rem,100%)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgb(255_250_240/0.8)_0%,rgb(255_250_240/0.45)_45%,transparent_70%)] blur-xl" />
          <p className="rise inline-flex items-center gap-2 chip !bg-white/85 !border-white text-[var(--plum)]" style={{ '--i': 0 } as React.CSSProperties}>
            <Art name="reward_star" fallback="⭐" size={20} priority />
            משחקי לימוד, תרגול ומבחנים — בחינם
          </p>
          <h1 className="rise mt-4 font-display font-bold leading-[0.95] tracking-tight text-[clamp(3rem,9vw,6.5rem)] text-[var(--ink)] [text-shadow:0_3px_0_rgb(255_255_255/0.7)]" style={{ '--i': 1 } as React.CSSProperties}>
            לומדים <span className="gradient-text [text-shadow:none] drop-shadow-[0_3px_0_rgb(255_255_255/0.8)]">עד הפסגה</span>
          </h1>
          <div className="rise mt-4 flex items-center justify-center gap-2 text-xl md:text-2xl font-display" style={{ '--i': 2 } as React.CSSProperties}>
            <span className="font-semibold text-[var(--ink)]/80">היום מטפסים ב</span>
            <span key={wi} className="animate-pop inline-block rounded-2xl bg-white px-4 py-1 font-bold text-[var(--plum)] shadow-[0_4px_0_#E8DCC4]">{word}</span>
          </div>
          <p className="rise mx-auto mt-4 max-w-xl text-lg font-medium text-[var(--ink)]/80" style={{ '--i': 3 } as React.CSSProperties}>
            מכיתה א׳ ועד מבחני מה״ט — כל משחק הוא עוד צעד בשביל. צוברים כוכבים, שומרים על רצף, ומגיעים לפסגה.
          </p>
          <div className="rise mt-8 flex flex-col sm:flex-row items-center justify-center gap-3" style={{ '--i': 4 } as React.CSSProperties}>
            <Link href="/learn" className="btn-candy btn-sun shine inline-flex h-14 items-center gap-2 rounded-2xl px-9 text-lg">
              {hasProgress ? 'ממשיכים לטפס' : 'יאללה, מתחילים!'} <span aria-hidden>🚀</span>
            </Link>
            <a href="#studio" className="btn-candy btn-paper inline-flex h-14 items-center gap-2 rounded-2xl px-7 text-lg">
              <Art name="ico_level_student" fallback="🎓" size={30} /> אני סטודנט/ית
            </a>
          </div>
        </div>

        {/* ינשופי מברך */}
        <button type="button" onClick={() => setHop((h) => h + 1)} aria-label="ינשופי — לחצו עליו"
          className="absolute bottom-[6%] left-[3%] md:left-[7%] w-28 md:w-44 cursor-pointer">
          <div key={hop} className={hop ? 'owl-hop' : ''}>
            <div className="owl-idle"><Art name={hop % 2 ? 'owl_cheer' : 'owl_wave'} fallback="🦉" className="w-full h-auto" priority /></div>
          </div>
          <span className="absolute -top-12 left-[70%] md:left-[85%] whitespace-nowrap rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm font-bold shadow-lg">
            {hop ? 'יש! בואו נטפס יחד 🎉' : 'היי! אני ינשופי 👋'}
          </span>
        </button>

        {/* מספרים */}
        <div className="absolute inset-x-0 bottom-5 hidden md:flex justify-center gap-3">
          {[
            { n: 1000, s: '+', l: 'שאלות ומשחקים', a: 'reward_star' as ArtName, e: '⭐' },
            { n: 80, s: '+', l: 'משחקים', a: 'ico_game_memory' as ArtName, e: '🎮' },
            { n: 330, s: '+', l: 'שאלות מה״ט', a: 'ico_game_exam' as ArtName, e: '📝' },
          ].map((c) => (
            <div key={c.l} className="chip !bg-white/90 !px-4 !py-2 shadow-md">
              <Art name={c.a} fallback={c.e} size={26} />
              <b className="text-lg font-display"><CountUp to={c.n} suffix={c.s} /></b>
              <span className="text-[var(--ink)]/70">{c.l}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ===== ההתקדמות שלי ===== */}
      {hasProgress && (
        <section className="px-5 -mt-4 relative z-10">
          <Reveal className="container mx-auto max-w-4xl">
            <div className="paper-card flex flex-wrap items-center justify-around gap-5 p-5 text-center">
              <div className="flex items-center gap-2 font-display text-lg font-bold">
                <Art name="owl_trophy" fallback="🏆" size={56} /> {user ? `כל הכבוד, ${user.name}!` : 'ההתקדמות שלך'}
              </div>
              <Stat art="reward_star" e="⭐" value={stats.points} label="כוכבים" />
              <Stat art="reward_flame" e="🔥" value={stats.streak} label="ימים ברצף" />
              <Stat art="ico_game_quiz" e="❓" value={stats.answered} label="שאלות שפתרת" />
            </div>
          </Reveal>
        </section>
      )}

      {/* ===== בחרו שביל ===== */}
      <section className="px-5 py-16">
        <div className="container mx-auto max-w-5xl">
          <Reveal>
            <h2 className="text-center font-display text-4xl md:text-5xl font-bold">באיזה שביל אתם?</h2>
            <p className="mt-2 text-center text-lg text-[var(--ink)]/70">כל אחד מגיע לאי בשעה שמתאימה לו</p>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <PathCard i={0} href="/learn" art="ico_level_elementary" e="🎒" title="יסודי" time="בוקר על האי ☀️"
              desc="מפת הרפתקאות, ינשופי מלווה, משחקי קריאה עם ניקוד וכוכבים על כל צעד." tone="bg-[linear-gradient(160deg,#FFF3C4,#FFE08A)]" />
            <PathCard i={1} href="/learn" art="ico_level_middle" e="📚" title="חטיבה ותיכון" time="צהריים על הרמה 🌤️"
              desc="תרגול ממוקד, חידונים ומבחני תרגול — בלי קישוטים מיותרים." tone="bg-[linear-gradient(160deg,#E4F4FF,#BFE6FF)]" />
            <PathCard i={2} href="#studio" art="ico_level_student" e="🎓" title="סטודנטים והנדסאים" time="ערב במצפה 🌙"
              desc="מבחני מה״ט אמיתיים, פתרונות מודרכים וסיכומים — בסטודיו שקט." tone="bg-[linear-gradient(160deg,#1E4E8C,#0F1E36)] text-[var(--draft)]" dark />
          </div>
        </div>
      </section>

      {/* ===== האיים ===== */}
      <section id="islands" className="px-5 pb-16 scroll-mt-20">
        <div className="container mx-auto max-w-6xl">
          <Reveal>
            <h2 className="text-center font-display text-4xl md:text-5xl font-bold">ארבעה איים, אינסוף משחקים</h2>
            <p className="mt-2 text-center text-lg text-[var(--ink)]/70">בחרו אי וכיתה — ומתחילים לשחק. בלי הרשמה.</p>
          </Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {SUBJECTS.map((s, i) => (
              <Reveal key={s.id} delay={i * 90}>
                <article className="paper-card paper-card-hover overflow-hidden">
                  <div className="relative aspect-[16/8] overflow-hidden">
                    <Art name={SUBJECT_ART[s.id].island} fallback={SUBJECT_ART[s.id].emoji} drop={false} className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
                    <div className="absolute -bottom-6 right-5 w-20 bob" style={{ animationDelay: `${i * -1.1}s` }}>
                      <Art name={SUBJECT_ART[s.id].icon} fallback={SUBJECT_ART[s.id].emoji} className="w-full h-auto" />
                    </div>
                  </div>
                  <div className="p-5 pt-7">
                    <h3 className="font-display text-2xl font-bold" style={{ color: s.color }}>{s.name}</h3>
                    <p className="mt-1 text-[var(--ink)]/75">{s.desc}</p>
                    <div className="mt-4 flex flex-wrap gap-2" aria-label={`${s.name} — בחירת כיתה`}>
                      {GRADES.map((g, gi) => (
                        <Link key={g} href={`/learn/${s.id}?grade=${gi + 1}`}
                          className="btn-candy btn-paper inline-flex h-10 min-w-12 items-center justify-center rounded-xl px-3 text-sm"
                          aria-label={`${s.name} כיתה ${g}`}>
                          {g}
                        </Link>
                      ))}
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== איך מטפסים ===== */}
      <section className="px-5 pb-20">
        <div className="container mx-auto max-w-5xl">
          <Reveal><h2 className="text-center font-display text-4xl md:text-5xl font-bold">איך מטפסים?</h2></Reveal>
          <div className="relative mt-12">
            <svg aria-hidden viewBox="0 0 1000 120" className="absolute inset-x-0 top-10 hidden h-28 w-full md:block" preserveAspectRatio="none">
              <path d="M40 90 C 220 -10, 330 130, 500 60 S 790 -10, 960 70" fill="none" stroke="#E8D3A8" strokeWidth="10" strokeLinecap="round" />
              <path d="M40 90 C 220 -10, 330 130, 500 60 S 790 -10, 960 70" fill="none" stroke="var(--sun)" strokeWidth="10" strokeLinecap="round" className="path-draw" style={{ '--len': 1100 } as React.CSSProperties} />
            </svg>
            <div className="relative grid gap-8 md:grid-cols-3">
              {[
                { a: 'owl_point' as ArtName, e: '🦉', t: 'בוחרים שביל', d: 'רמה, כיתה ומקצוע — והאי מתאים את עצמו אליכם.' },
                { a: 'ico_game_buildword' as ArtName, e: '🧩', t: 'משחקים ומתרגלים', d: 'כל משחק הוא תחנה. ינשופי מחמיא, מסביר ומעודד.' },
                { a: 'owl_trophy' as ArtName, e: '🏆', t: 'מגיעים לפסגה', d: 'צוברים כוכבים ורצף ימים, וניגשים למבחן.' },
              ].map((s, i) => (
                <Reveal key={s.t} delay={i * 140} className="text-center">
                  <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-full bg-white shadow-[0_6px_0_#EFE2C6,0_18px_30px_-16px_rgb(29_43_83/0.4)]">
                    <Art name={s.a} fallback={s.e} className="h-28 w-28 object-contain" />
                  </div>
                  <div className="mx-auto -mt-4 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--plum)] font-display font-bold text-white shadow-md relative">{i + 1}</div>
                  <h3 className="mt-3 font-display text-xl font-bold">{s.t}</h3>
                  <p className="mx-auto mt-1 max-w-xs text-[var(--ink)]/70">{s.d}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== סטודיו — סטודנטים והנדסאים ===== */}
      <section id="studio" className="world-studio relative isolate overflow-hidden scroll-mt-16">
        <picture>
          <source media="(max-width: 767px)" srcSet="/art/bg_student_port.webp" />
          { }
          <img src="/art/bg_student_land.webp" alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        </picture>
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(270deg,rgb(15_30_54/0.96)_0%,rgb(15_30_54/0.85)_45%,rgb(15_30_54/0.35)_100%)] max-md:bg-[rgb(15_30_54/0.82)]" />
        <div className="container mx-auto px-5 py-20 md:py-28">
          <div className="max-w-xl">
            <Reveal>
              <p className="text-sm font-bold tracking-widest text-[var(--brass)]">ערב במצפה · הנדסאים וסטודנטים</p>
              <h2 className="mt-3 font-display text-4xl md:text-6xl font-bold leading-tight">
                המבחן מתקרב? <span className="gradient-text">בואו לסטודיו.</span>
              </h2>
              <p className="mt-4 text-lg text-[var(--draft)]/80">
                שאלות ממבחני מה״ט אמיתיים, מצב מבחן עם ציון, פתרונות חישוביים מודרכים שלב-אחר-שלב וסיכומים לפי נושא.
              </p>
            </Reveal>
            <div className="mt-8 grid gap-4">
              {Object.entries(SEO_COURSES).map(([code, c], i) => (
                <Reveal key={code} delay={i * 120}>
                  <Link href={`/learn/${c.slug}`} className="paper-card group flex items-center gap-4 p-4 transition-transform hover:-translate-x-1">
                    <Art name={i ? 'owl_grad' : 'ico_game_exam'} fallback={i ? '📐' : '🦺'} size={64} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl font-bold">{c.name}</span>
                      <span className="block text-sm text-[var(--draft)]/70">קורס {code} · {i ? 'תרגילי חישוב עם פתרון מונפש' : '330+ שאלות, כולל מבחני מה״ט'}</span>
                    </span>
                    <span aria-hidden className="text-2xl text-[var(--brass)] transition-transform group-hover:-translate-x-1">←</span>
                  </Link>
                </Reveal>
              ))}
            </div>
            <Link href="/learn" className="btn-candy mt-8 inline-flex h-12 items-center rounded-2xl px-7 text-base">לכל הקורסים</Link>
          </div>
        </div>
      </section>

      {/* ===== קריאה לפעולה ===== */}
      <section className="px-5 py-20">
        <Reveal className="container mx-auto max-w-4xl">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-[linear-gradient(135deg,var(--plum),#8E5BD0_55%,var(--sea))] px-8 py-14 text-center text-white shadow-[0_8px_0_#4B3285,0_30px_60px_-30px_rgb(108_74_182/0.8)]">
            <div className="absolute -left-4 -bottom-4 w-36 md:w-48 owl-idle"><Art name="owl_cheer" fallback="🦉" className="w-full h-auto" /></div>
            <div className="absolute right-6 top-6 w-14 bob"><Art name="reward_chest" fallback="🎁" className="w-full h-auto" /></div>
            <h2 className="relative font-display text-4xl md:text-5xl font-bold">הצעד הראשון לוקח דקה</h2>
            <p className="relative mx-auto mt-3 max-w-md text-lg text-white/85">בלי הרשמה ובלי תשלום. בוחרים, משחקים, ורואים את הכוכבים מצטברים.</p>
            <Link href="/learn" className="btn-candy btn-sun shine relative mt-8 inline-flex h-14 items-center rounded-2xl px-10 text-lg">מתחילים לטפס 🚀</Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t-2 border-[var(--border)] px-5 py-10 text-center text-sm text-[var(--ink)]/65">
        <nav aria-label="משחקי לימוד" className="mb-4 flex flex-wrap justify-center gap-x-5 gap-y-2 font-medium">
          <Link href="/games" className="hover:text-[var(--plum)]">כל משחקי הלימוד</Link>
          <Link href="/games/math/grade-1" className="hover:text-[var(--plum)]">חשבון לכיתה א׳</Link>
          <Link href="/games/hebrew/grade-1" className="hover:text-[var(--plum)]">קריאה עם ניקוד לכיתה א׳</Link>
          <Link href="/games/english/grade-3" className="hover:text-[var(--plum)]">אנגלית לכיתה ג׳</Link>
          <Link href="/games/science/grade-4" className="hover:text-[var(--plum)]">מדע לכיתה ד׳</Link>
          <Link href="/courses/6966" className="hover:text-[var(--plum)]">מבחן מה״ט בטיחות</Link>
          <Link href="/courses/6902" className="hover:text-[var(--plum)]">סטטיקה ולימודי מבנים</Link>
        </nav>
        © {new Date().getFullYear()} {APP_NAME} · לומדים עד הפסגה
      </footer>
    </div>
  )
}

function PathCard({ i, href, art, e, title, time, desc, tone, dark }: { i: number; href: string; art: ArtName; e: string; title: string; time: string; desc: string; tone: string; dark?: boolean }) {
  return (
    <Reveal delay={i * 110}>
      <Link href={href} className={`group relative flex h-full flex-col rounded-[2rem] p-6 shadow-[0_6px_0_rgb(0_0_0/0.08),0_20px_40px_-24px_rgb(29_43_83/0.5)] transition-transform duration-300 hover:-translate-y-1.5 ${tone}`}>
        <Art name={art} fallback={e} className="h-28 w-28 object-contain transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
        <span className={`mt-2 text-sm font-bold ${dark ? 'text-[var(--brass)]' : 'text-[var(--plum)]'}`}>{time}</span>
        <h3 className={`font-display text-2xl font-bold ${dark ? 'font-serif' : ''}`}>{title}</h3>
        <p className={`mt-1 ${dark ? 'text-[var(--draft)]/75' : 'text-[var(--ink)]/75'}`}>{desc}</p>
        <span className={`mt-4 font-bold ${dark ? 'text-[var(--brass)]' : 'text-[var(--plum)]'}`}>בחירה ←</span>
      </Link>
    </Reveal>
  )
}

function Stat({ art, e, value, label }: { art: ArtName; e: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <Art name={art} fallback={e} size={40} />
      <div className="text-right">
        <div className="font-display text-2xl font-bold leading-none"><CountUp to={value} /></div>
        <div className="text-xs text-[var(--ink)]/60">{label}</div>
      </div>
    </div>
  )
}
