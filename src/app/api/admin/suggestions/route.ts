import { NextRequest, NextResponse } from 'next/server'
import { FieldValue } from 'firebase-admin/firestore'
import { getAdminFirestore } from '@/lib/firebaseAdmin'
import { requireAdminSession } from '@/lib/adminAuth'

export const runtime = 'nodejs'

const COL = 'content_suggestions'
const clip = (v: unknown, n: number) => (v ?? '').toString().trim().slice(0, n)
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** GET — כל ההצעות הממתינות לאישור (החדשות קודם). */
export async function GET() {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response
  try {
    // בלי orderBy — נמנעים מאינדקס מורכב; ממיינים בזיכרון
    const snap = await getAdminFirestore().collection(COL).where('status', '==', 'pending').limit(300).get()
    const items = snap.docs
      .map((d) => {
        const x = d.data() as Record<string, unknown> & { createdAt?: { toMillis?: () => number } }
        return { ...x, id: d.id, createdAtMs: x.createdAt?.toMillis ? x.createdAt.toMillis() : 0, createdAt: undefined }
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
    return NextResponse.json({ items })
  } catch (e) {
    console.error('admin/suggestions GET', e)
    return NextResponse.json({ error: 'Load failed' }, { status: 500 })
  }
}

/** POST { id, action: 'approve' | 'reject', edits? } — אישור מפרסם את התוכן למאגר האמיתי. */
export async function POST(req: NextRequest) {
  const auth = await requireAdminSession()
  if (!auth.ok) return auth.response

  let body: { id?: string; action?: string; edits?: Record<string, unknown> }
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }) }
  const id = clip(body.id, 200)
  if (!id || (body.action !== 'approve' && body.action !== 'reject')) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  try {
    const db = getAdminFirestore()
    const ref = db.collection(COL).doc(id)
    const snap = await ref.get()
    if (!snap.exists) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const s = { ...(snap.data() as Record<string, unknown>), ...(body.edits ?? {}) }

    if (body.action === 'reject') {
      await ref.set({ status: 'rejected', reviewedAt: FieldValue.serverTimestamp(), reviewedBy: auth.adminUid }, { merge: true })
      return NextResponse.json({ ok: true })
    }

    const subjectId = clip(s.subjectId, 200)
    const grade = Number(s.grade) || 0
    const level = clip(s.level, 30) || 'elementary'
    const lang = subjectId === 'english' ? 'en' : 'he'

    if (s.kind === 'material') {
      const title = clip(s.title, 120), text = clip(s.text, 6000)
      if (!title || !text) return NextResponse.json({ error: 'חסרים כותרת או תוכן' }, { status: 400 })
      await db.collection('materials').doc(`sug-${id}`).set({
        subjectId, level, grade, lang, order: 50, title, bodyMarkdown: text,
        source: 'user', createdAt: FieldValue.serverTimestamp(),
      })
    } else {
      const prompt = clip(s.prompt, 600), correct = clip(s.correct, 200)
      const wrong = (Array.isArray(s.wrong) ? s.wrong : []).map((w) => clip(w, 200)).filter(Boolean).slice(0, 3)
      if (!prompt || !correct || wrong.length < 2 || wrong.includes(correct)) {
        return NextResponse.json({ error: 'השאלה לא תקינה' }, { status: 400 })
      }
      await db.collection('questions').doc(`sug-${id}`).set({
        subjectId, level, grade, lang, type: 'mc',
        prompt, options: shuffle([correct, ...wrong]), answer: correct,
        explanation: clip(s.explanation, 400), difficulty: 2,
        source: 'user', createdAt: FieldValue.serverTimestamp(),
      })
    }

    await ref.set({ status: 'approved', reviewedAt: FieldValue.serverTimestamp(), reviewedBy: auth.adminUid, ...(body.edits ?? {}) }, { merge: true })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('admin/suggestions POST', e)
    return NextResponse.json({ error: 'Save failed' }, { status: 500 })
  }
}
