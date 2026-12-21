import type { Metadata } from 'next'
import Link from 'next/link'
import { SeoShell } from '@/components/seo/SeoShell'
import { SEO_SUBJECTS, SEO_GRADES, SUBJECT_INFO, SEO_COURSES, APP_NAME, gradeName } from '@/lib/seo'

const title = `משחקי לימוד לילדים בחינם — כיתות א׳–ו׳ | ${APP_NAME}`
const description =
  'משחקי לימוד בעברית בחינם: חשבון, קריאה עם ניקוד, אנגלית ומדע לכיתות א׳–ו׳, לפי תכנית הלימודים. וגם תרגול למבחני מה״ט להנדסאים. בלי הרשמה — נכנסים ומשחקים.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/games' },
  openGraph: { title, description, url: '/games' },
}

export default function GamesHub() {
  return (
    <SeoShell crumbs={[{ href: '/', label: 'דף הבית' }, { label: 'משחקי לימוד' }]}>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">משחקי לימוד לילדים — בחינם</h1>
      <p className="mt-3 max-w-3xl text-lg/relaxed text-slate-600">{description}</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {SEO_SUBJECTS.map((s) => {
          const info = SUBJECT_INFO[s]
          return (
            <section key={s} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-2xl font-bold" style={{ color: info.color }}>
                <span aria-hidden>{info.emoji} </span>משחקי {info.name}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {SEO_GRADES.map((g) => (
                  <li key={g}>
                    <Link href={`/games/${s}/grade-${g}`} className="inline-block rounded-full px-4 py-2 text-sm font-semibold text-white" style={{ background: info.color }}>
                      כיתה {gradeName(g)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      <section className="mt-10 rounded-3xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="text-2xl font-bold">🎓 הנדסאים — תרגול למבחני מה״ט</h2>
        <ul className="mt-3 space-y-2">
          {Object.entries(SEO_COURSES).map(([code, c]) => (
            <li key={code}>
              <Link href={`/courses/${code}`} className="font-semibold text-violet-700 hover:underline">
                {c.name} (קורס {code}) — תרגול ומבחנים
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </SeoShell>
  )
}
