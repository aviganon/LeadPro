import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// תמונת השיתוף (וואטסאפ / פייסבוק / גוגל): האי המצויר + ינשופי.
// בלי טקסט עברי בתמונה — הכותרת והתיאור בעברית מגיעים מה-metadata.
export const alt = 'ApexLeads — לומדים עד הפסגה'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  const [hero, owl] = await Promise.all([
    readFile(join(process.cwd(), 'public/og/hero.jpg')),
    readFile(join(process.cwd(), 'public/og/owl.png')),
  ])
  const heroSrc = `data:image/jpeg;base64,${hero.toString('base64')}`
  const owlSrc = `data:image/png;base64,${owl.toString('base64')}`

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative' }}>
        <img src={heroSrc} width={1200} height={630} style={{ position: 'absolute', inset: 0 }} alt="" />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', background: 'linear-gradient(180deg, rgba(143,211,255,0.85) 0%, rgba(143,211,255,0.2) 45%, rgba(0,0,0,0) 70%)' }} />
        <div style={{ position: 'absolute', top: 54, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontSize: 112, fontWeight: 800, letterSpacing: -3, color: '#1D2B53' }}>ApexLeads</div>
          <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, color: '#6C4AB6', background: 'rgba(255,255,255,0.9)', padding: '8px 30px', borderRadius: 999, marginTop: 4 }}>
            Learning games · Exam prep · Free
          </div>
        </div>
        <img src={owlSrc} width={280} height={280} style={{ position: 'absolute', left: 40, bottom: 20 }} alt="" />
      </div>
    ),
    { ...size },
  )
}
