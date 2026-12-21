import Link from 'next/link'

// דף 404 — ינשופי הלך לאיבוד בשביל.
export default function NotFound() {
  return (
    <div className="bg-mesh flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center" dir="rtl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/art/owl_think.webp" alt="" width={180} height={180} className="art-drop owl-idle" />
      <h1 className="font-display text-4xl font-bold">הדף הזה לא על המפה</h1>
      <p className="max-w-md text-lg text-muted-foreground">אולי השביל השתנה. בואו נחזור לאי ונמשיך לטפס.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-candy btn-sun inline-flex h-12 items-center rounded-2xl px-7">לדף הבית</Link>
        <Link href="/learn" className="btn-candy btn-paper inline-flex h-12 items-center rounded-2xl px-7">למשחקים</Link>
      </div>
    </div>
  )
}
