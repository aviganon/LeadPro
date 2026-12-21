'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { burstConfetti } from '@/lib/confetti'
import { cheerAloud } from '@/lib/speech'

/** אבני דרך לתעודה — כל פעם שעוברים אחת מהן, נפתחת תעודה חדשה. */
export const CERT_MILESTONES = [50, 100, 250, 500, 1000, 2000, 5000]
const NAME_KEY = 'apex_kid_name'
const SITE = 'apexleads.vip'

/** אבן הדרך הגבוהה ביותר שהושגה (או null). */
export function reachedMilestone(stars: number): number | null {
  let m: number | null = null
  for (const x of CERT_MILESTONES) if (stars >= x) m = x
  return m
}
/** האם המעבר מ-before ל-after חצה אבן דרך? מחזיר אותה. */
export function crossedMilestone(before: number, after: number): number | null {
  for (const x of CERT_MILESTONES) if (before < x && after >= x) return x
  return null
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** מצייר את התעודה על canvas (1600×1200) ומחזיר אותו. */
async function drawCertificate(canvas: HTMLCanvasElement, name: string, milestone: number) {
  const W = 1600, H = 1200
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d'); if (!ctx) return
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif'
  try { await document.fonts.ready } catch { /* ignore */ }

  const [frame, owl, logo] = await Promise.all([loadImg('/art/cert_frame.webp'), loadImg('/art/owl_trophy.webp'), loadImg('/logo.png')])
  // רקע
  if (frame) ctx.drawImage(frame, 0, 0, W, H)
  else {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFF8EC'); g.addColorStop(1, '#FFE9B8')
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#D4A24C'; ctx.lineWidth = 18; ctx.strokeRect(40, 40, W - 80, H - 80)
  }

  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  // כותרת על הסרט הצהוב (שמאל-למעלה במסגרת)
  ctx.fillStyle = '#7A4A00'
  ctx.font = `900 76px ${font}`
  ctx.fillText('תעודת הצטיינות', 490, 262, 660)

  ctx.fillStyle = '#1D2B53'
  ctx.font = `600 46px ${font}`
  ctx.fillText('מוענקת בגאווה ל', 520, 470)
  ctx.fillStyle = '#FF6B6B'
  ctx.font = `900 112px ${font}`
  ctx.fillText(name.trim() || 'אלוף/ת הלמידה', 520, 580, 740)

  ctx.fillStyle = '#1D2B53'
  ctx.font = `800 62px ${font}`
  ctx.fillText(`על צבירת ${milestone} כוכבים ⭐`, 790, 730, 760)
  ctx.font = `500 44px ${font}`
  ctx.fillText('בדרך לפסגה — כל הכבוד!', 790, 812)
  ctx.font = `500 32px ${font}`
  ctx.fillStyle = '#5B6478'
  ctx.fillText(new Date().toLocaleDateString('he-IL'), 790, 878)

  if (owl) ctx.drawImage(owl, 1150, 690, 300, 300)
  if (logo) ctx.drawImage(logo, 440, 920, 100, 100)
  ctx.textAlign = 'left'; ctx.direction = 'ltr'
  ctx.fillStyle = '#6C4AB6'
  ctx.font = `800 40px ${font}`
  ctx.fillText(SITE, 552, 972)
}

/**
 * חלון תעודת הצטיינות: שם הילד, תצוגה מקדימה, הורדה ושיתוף (וואטסאפ בנייד — כקובץ תמונה).
 */
export function CertificateDialog({ open, onOpenChange, milestone, defaultName }: { open: boolean; onOpenChange: (v: boolean) => void; milestone: number; defaultName?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  // שם שמור מהפעם הקודמת / שם המשתמש
  useEffect(() => {
    if (!open) return
    let saved = ''
    try { saved = localStorage.getItem(NAME_KEY) || '' } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- אתחול שדה השם בפתיחת החלון
    setName(saved || defaultName || '')
    burstConfetti(90); cheerAloud()
  }, [open, defaultName])

  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => { if (canvasRef.current) void drawCertificate(canvasRef.current, name, milestone) }, 60)
    return () => window.clearTimeout(t)
  }, [open, name, milestone])

  const saveName = () => { try { localStorage.setItem(NAME_KEY, name.trim()) } catch { /* ignore */ } }

  const toBlob = () => new Promise<Blob | null>((resolve) => {
    const c = canvasRef.current; if (!c) return resolve(null)
    c.toBlob((b) => resolve(b), 'image/png')
  })

  const download = async () => {
    saveName(); setBusy(true)
    const b = await toBlob(); setBusy(false); if (!b) return
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `תעודה-${milestone}-כוכבים.png`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }

  const share = async () => {
    saveName(); setBusy(true)
    const b = await toBlob(); setBusy(false)
    const text = `🏅 ${name.trim() || 'הילד/ה שלי'} צבר/ה ${milestone} כוכבים ב-ApexLeads! משחקי לימוד בחינם לכיתות א'–ו': https://${SITE}`
    try {
      if (b) {
        const file = new File([b], 'certificate.png', { type: 'image/png' })
        if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return }
      }
      if (navigator.share) { await navigator.share({ text, url: `https://${SITE}` }); return }
    } catch { return /* בוטל */ }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-[2rem] border-2 bg-[var(--paper)] p-5 sm:p-6" dir="rtl">
        <DialogTitle className="text-center font-display text-3xl font-black text-[var(--plum)]">🏅 קיבלתם תעודה!</DialogTitle>
        <DialogDescription className="text-center text-base">צברתם {milestone} כוכבים. כתבו את השם ושתפו עם המשפחה!</DialogDescription>
        <input value={name} onChange={(e) => setName(e.target.value.slice(0, 24))} placeholder="השם שלי"
          className="mx-auto mt-1 w-full max-w-xs rounded-2xl border-2 border-border bg-white px-4 py-3 text-center font-display text-2xl font-bold outline-none focus:border-[var(--plum)]" />
        <canvas ref={canvasRef} className="mt-2 w-full rounded-2xl shadow-[0_6px_0_var(--border)]" aria-label="תצוגה מקדימה של התעודה" />
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button onClick={() => void share()} disabled={busy} className="btn-candy btn-leaf inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-lg"><Share2 className="h-5 w-5" />שתפו בוואטסאפ</button>
          <button onClick={() => void download()} disabled={busy} className="btn-candy btn-paper inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-lg"><Download className="h-5 w-5" />הורדה</button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
