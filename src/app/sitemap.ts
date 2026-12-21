import type { MetadataRoute } from 'next'
import { SITE_URL, SEO_SUBJECTS, SEO_GRADES, SEO_COURSES } from '@/lib/seo'

/** מפת אתר לגוגל — דפי הנחיתה שמרונדרים בשרת (שם יש טקסט אמיתי לאינדקס). */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/parents`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${SITE_URL}/games`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    ...Object.keys(SEO_COURSES).map((code) => ({
      url: `${SITE_URL}/courses/${code}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    ...SEO_SUBJECTS.flatMap((s) =>
      SEO_GRADES.map((g) => ({
        url: `${SITE_URL}/games/${s}/grade-${g}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: g <= 2 ? 0.8 : 0.7,
      })),
    ),
    { url: `${SITE_URL}/learn`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ]
}
