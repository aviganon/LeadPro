import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SeoShell, SampleQuestions, JsonLd } from '@/components/seo/SeoShell'
import { SEO_COURSES, SITE_URL, APP_NAME, courseData } from '@/lib/seo'

type Params = Promise<{ code: string }>

export const dynamicParams = false

export function generateStaticParams() {
  return Object.keys(SEO_COURSES).map((code) => ({ code }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { code } = await params
  const c = courseData(code)
  if (!c) return {}
  const title = `תרגול למבחן מה״ט ${c.meta.name} (${code}) — שאלות ומבחנים | ${APP_NAME}`
  const description = c.meta.intro
  const url = `/courses/${code}`
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url }, twitter: { title, description } }
}

export default async function CoursePage({ params }: { params: Params }) {
  const { code } = await params
  const c = courseData(code)
  if (!c) notFound()
  const playHref = `/learn/${c.meta.slug}`

  return (
    <SeoShell crumbs={[{ href: '/', label: 'דף הבית' }, { href: '/games', label: 'לימוד ותרגול' }, { label: c.meta.name }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: `${c.meta.name} — תרגול למבחן מה״ט`,
          courseCode: code,
          description: c.meta.intro,
          inLanguage: 'he',
          isAccessibleForFree: true,
          url: `${SITE_URL}/courses/${code}`,
          provider: { '@type': 'Organization', name: APP_NAME, url: SITE_URL },
        }}
      />
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 to-violet-800 p-6 text-white shadow-lg sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-amber-300">הנדסאי בניין · קורס {code}</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold sm:text-4xl">
          תרגול למבחן מה״ט — {c.meta.name}
        </h1>
        <p className="mt-3 max-w-3xl text-lg/relaxed text-white/85">{c.meta.intro}</p>
        <ul className="mt-4 flex flex-wrap gap-3 text-sm">
          <li className="rounded-full bg-white/10 px-3 py-1">{c.practiceCount} שאלות תרגול</li>
          {c.examCount > 0 && <li className="rounded-full bg-white/10 px-3 py-1">{c.examCount} שאלות ממבחני מה״ט</li>}
          {c.cardCount > 0 && <li className="rounded-full bg-white/10 px-3 py-1">{c.cardCount} כרטיסיות</li>}
          {c.materials.length > 0 && <li className="rounded-full bg-white/10 px-3 py-1">{c.materials.length} סיכומים</li>}
        </ul>
        <Link href={playHref} className="mt-6 inline-block rounded-full bg-amber-400 px-8 py-3 text-lg font-bold text-slate-900 shadow-md hover:bg-amber-300">
          מתחילים לתרגל ▶
        </Link>
      </section>

      {c.topics.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">נושאי הקורס</h2>
          <ul className="flex flex-wrap gap-2">
            {c.topics.map((t) => (
              <li key={t.topic} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm">
                {t.topic} <span className="text-slate-400">({t.count})</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {c.materials.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">סיכומים ודפי עזר</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {c.materials.map((m) => (
              <li key={m} className="rounded-xl bg-white p-3 shadow-sm">📄 {m}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-bold">שאלות לדוגמה</h2>
        <SampleQuestions samples={c.samples} />
        <p className="mt-4">
          <Link href={playHref} className="font-semibold text-violet-700 hover:underline">לכל השאלות ולמצב מבחן ←</Link>
        </p>
      </section>
    </SeoShell>
  )
}
