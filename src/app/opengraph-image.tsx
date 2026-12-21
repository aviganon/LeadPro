import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// תמונת השיתוף (וואטסאפ / פייסבוק / גוגל). בלי טקסט עברי בתמונה — הכותרת והתיאור
// בעברית מגיעים מה-metadata ומוצגים כטקסט בתצוגה המקדימה.
export const alt = 'ApexLeads — לומדים תוך כדי משחק'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  const logo = await readFile(join(process.cwd(), 'public/logo-apexleads.jpg'))
  const logoSrc = `data:image/jpeg;base64,${logo.toString('base64')}`

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 64,
          background: 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 45%, #06B6D4 100%)', color: 'white',
        }}
      >
        <img src={logoSrc} width={280} height={280} style={{ borderRadius: 56, border: '6px solid rgba(255,255,255,0.35)' }} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 104, fontWeight: 800, letterSpacing: -2 }}>ApexLeads</div>
          <div style={{ fontSize: 42, opacity: 0.95, marginTop: 6 }}>Learn by playing</div>
          <div style={{ fontSize: 30, opacity: 0.85, marginTop: 4 }}>Grades 1–12 · College · Exam prep</div>
          <div style={{ display: 'flex', marginTop: 34, fontSize: 30, padding: '10px 26px', borderRadius: 999, background: 'rgba(255,255,255,0.18)' }}>
            apexleads.vip
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
