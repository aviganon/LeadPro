import type { Metadata } from 'next'

// כותרות ותיאורים לכל מקצוע — לגוגל ולתצוגה המקדימה בוואטסאפ.
const SUBJECT_META: Record<string, { name: string; desc: string }> = {
  math: { name: 'חשבון', desc: 'משחקי חשבון לכיתות א׳–ו׳: חיבור, חיסור, כפל, חילוק, שברים ובעיות מילוליות — לומדים תוך כדי משחק.' },
  english: { name: 'אנגלית', desc: 'משחקי אנגלית לכיתות א׳–ו׳: אוצר מילים, כרטיסיות וזיכרון — לומדים תוך כדי משחק.' },
  hebrew: { name: 'עברית וקריאה', desc: 'לימוד קריאה עם ניקוד לכיתה א׳: 11 משחקי קריאה — תמונה ומילה, בניית מילה, חרוזים, הברות ומשפטים.' },
  science: { name: 'מדע', desc: 'משחקי מדע וחידונים לכיתות א׳–ו׳ — לומדים תוך כדי משחק.' },
}

export async function generateMetadata({ params }: { params: Promise<{ subject: string }> }): Promise<Metadata> {
  const { subject } = await params
  const m = SUBJECT_META[subject]
  if (!m) return {}
  const title = `${m.name} — לומדים תוך כדי משחק | ApexLeads`
  return {
    title,
    description: m.desc,
    alternates: { canonical: `/learn/${subject}` },
    openGraph: { title, description: m.desc, url: `/learn/${subject}` },
    twitter: { title, description: m.desc },
  }
}

export default function SubjectLayout({ children }: { children: React.ReactNode }) {
  return children
}
