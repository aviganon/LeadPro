import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SeoShell, SampleQuestions, JsonLd } from '@/components/seo/SeoShell'
import { SEO_SUBJECTS, SEO_GRADES, SUBJECT_INFO, SITE_URL, APP_NAME, gradeName, isSeoSubject, landingFor } from '@/lib/seo'

type Params = Promise<{ subject: string; grade: string }>

export const dynamicParams = false

export function generateStaticParams() {
  return SEO_SUBJECTS.flatMap((subject) => SEO_GRADES.map((g) => ({ subject, grade: `grade-${g}` })))
}

function parse(subject: string, grade: string) {
  const g = Number(grade.replace('grade-', ''))
  if (!isSeoSubject(subject) || !SEO_GRADES.includes(g as 1)) return null
  return { subject, g }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = parse(...Object.values(await params) as [string, string])
  if (!p) return {}
  const info = SUBJECT_INFO[p.subject]
  const title = `משחקי ${info.name} לכיתה ${gradeName(p.g)} — תרגול בחינם | ${APP_NAME}`
  const description = info.blurb(gradeName(p.g))
  const url = `/games/${p.subject}/grade-${p.g}`
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url }, twitter: { title, description } }
}

export default async function Page({ params }: { params: Params }) {
  const { subject, grade } = await params
  const p = parse(subject, grade)
  if (!p) notFound()
  const info = SUBJECT_INFO[p.subject]
  const gName = gradeName(p.g)
  const data = landingFor(p.subject, p.g)
  const playHref = `/learn/${p.subject}?grade=${p.g}`

  return (
    <SeoShell crumbs={[{ href: '/', label: 'דף הבית' }, { href: '/games', label: 'משחקי לימוד' }, { label: `${info.name} כיתה ${gName}` }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'LearningResource',
          name: `משחקי ${info.name} לכיתה ${gName}`,
          description: info.blurb(gName),
          inLanguage: 'he',
          educationalLevel: `כיתה ${gName}`,
          isAccessibleForFree: true,
          url: `${SITE_URL}/games/${p.subject}/grade-${p.g}`,
          provider: { '@type': 'Organization', name: APP_NAME, url: SITE_URL },
        }}
      />
      <section className="rounded-3xl p-6 text-white shadow-lg sm:p-10" style={{ background: `linear-gradient(135deg, ${info.color}, #F59E0B)` }}>
        <p className="text-5xl" aria-hidden>{info.emoji}</p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">
          משחקי {info.name} לכיתה {gName}
        </h1>
        <p className="mt-3 max-w-2xl text-lg/relaxed text-white/90">{info.blurb(gName)}</p>
        <p className="mt-2 text-white/80">
          {data.games.length} משחקים · {data.questionCount} שאלות תרגול · בחינם ובלי הרשמה
        </p>
        <Link href={playHref} className="mt-6 inline-block rounded-full bg-white px-8 py-3 text-lg font-bold shadow-md hover:scale-105" style={{ color: info.color }}>
          מתחילים לשחק ▶
        </Link>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-bold">המשחקים בכיתה {gName}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.games.map((gm) => (
            <li key={gm.title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="font-bold">{gm.title}</h3>
              {gm.desc && <p className="mt-1 text-sm text-slate-600">{gm.desc}</p>}
            </li>
          ))}
        </ul>
      </section>

      {data.samples.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">שאלות לדוגמה — {info.name} כיתה {gName}</h2>
          <SampleQuestions samples={data.samples} />
          <p className="mt-4">
            <Link href={playHref} className="font-semibold text-violet-700 hover:underline">לכל {data.questionCount} השאלות והמשחקים ←</Link>
          </p>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-3 text-xl font-bold">עוד כיתות ומקצועות</h2>
        <div className="flex flex-wrap gap-2">
          {SEO_GRADES.filter((g) => g !== p.g).map((g) => (
            <Link key={g} href={`/games/${p.subject}/grade-${g}`} className="rounded-full bg-white px-4 py-2 text-sm shadow-sm hover:bg-violet-50">
              {info.name} כיתה {gradeName(g)}
            </Link>
          ))}
          {SEO_SUBJECTS.filter((s) => s !== p.subject).map((s) => (
            <Link key={s} href={`/games/${s}/grade-${p.g}`} className="rounded-full bg-white px-4 py-2 text-sm shadow-sm hover:bg-violet-50">
              {SUBJECT_INFO[s].name} כיתה {gName}
            </Link>
          ))}
        </div>
      </section>
    </SeoShell>
  )
}
