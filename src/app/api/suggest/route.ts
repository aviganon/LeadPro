import { NextRequest, NextResponse } from 'next/server'
import { FieldValue } from 'firebase-admin/firestore'
import { getAdminAuth, getAdminFirestore } from '@/lib/firebaseAdmin'
import { decodeSessionCookieToken } from '@/lib/sessionCookieCodec'
import { rateLimitCheck, rateLimitResponse } from '@/lib/rateLimit'

// POST /api/suggest — הצעת תוכן ממשתמשים (שאלה או חומר לימוד).
// נשמר כ"ממתין לאישור" ב-content_suggestions. שום דבר לא מגיע לתלמידים בלי אישור מנהל.
const clip = (v: unknown, n: number) => (v ?? '').toString().trim().slice(0, n)

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon'
  const rl = await rateLimitCheck(ip, 'suggest')
  if (!rl.ok) return rateLimitResponse(rl)

  let body: Record<string, unknown>
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }) }

  const kind = body.kind === 'material' ? 'material' : 'question'
  const subjectId = clip(body.subjectId, 200)
  const subjectName = clip(body.subjectName, 120)
  const level = clip(body.level, 30)
  const grade = Number.isFinite(Number(body.grade)) ? Number(body.grade) : 0
  const author = clip(body.author, 60)
  if (!subjectId || !grade) return NextResponse.json({ error: 'חסר מקצוע או כיתה' }, { status: 400 })

  let content: Record<string, unknown>
  if (kind === 'question') {
    const prompt = clip(body.prompt, 600)
    const correct = clip(body.correct, 200)
    const wrong = (Array.isArray(body.wrong) ? body.wrong : []).map((w) => clip(w, 200)).filter(Boolean).slice(0, 3)
    const explanation = clip(body.explanation, 400)
    if (prompt.length < 5 || !correct || wrong.length < 2) {
      return NextResponse.json({ error: 'צריך שאלה, תשובה נכונה ולפחות 2 תשובות שגויות' }, { status: 400 })
    }
    if (wrong.includes(correct) || new Set(wrong).size !== wrong.length) {
      return NextResponse.json({ error: 'התשובות צריכות להיות שונות זו מזו' }, { status: 400 })
    }
    content = { prompt, correct, wrong, explanation }
  } else {
    const title = clip(body.title, 120)
    const text = clip(body.text, 6000)
    if (title.length < 2 || text.length < 20) {
      return NextResponse.json({ error: 'צריך כותרת ותוכן של לפחות 20 תווים' }, { status: 400 })
    }
    content = { title, text }
  }

  // משתמש מחובר — נשמר מזהה (עוזר לזהות תורמים אמינים)
  let userId: string | null = null
  const token = decodeSessionCookieToken(req.cookies.get('__session')?.value)
  if (token) { try { userId = (await getAdminAuth().verifyIdToken(token)).uid } catch { /* anonymous */ } }

  try {
    await getAdminFirestore().collection('content_suggestions').add({
      kind, subjectId, subjectName, level, grade, author: author || null, userId,
      ...content,
      status: 'pending',
      createdAt: FieldValue.serverTimestamp(),
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('suggest POST', e)
    return NextResponse.json({ error: 'Save failed' }, { status: 500 })
  }
}
