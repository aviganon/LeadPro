import type { MetadataRoute } from 'next'

const BASE = 'https://apexleads.vip'
const ELEMENTARY = ['math', 'english', 'hebrew', 'science']

/** מפת אתר לגוגל — דפי הבית, בחירת מקצוע, וכל מקצועות היסודי לפי כיתה. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    { url: BASE, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${BASE}/learn`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    ...ELEMENTARY.flatMap((s) =>
      [1, 2, 3, 4, 5, 6].map((g) => ({
        url: `${BASE}/learn/${s}?grade=${g}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: g <= 2 ? 0.8 : 0.7,
      })),
    ),
  ]
}
