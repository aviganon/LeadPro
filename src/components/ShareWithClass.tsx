'use client'

import { Share2 } from 'lucide-react'

/** כפתור שיתוף לקבוצת הכיתה / ההורים — Web Share בנייד, וואטסאפ בדסקטופ. */
export function ShareWithClass({ text, url, label = 'שלחו לקבוצת הכיתה', className = '' }: { text: string; url: string; label?: string; className?: string }) {
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ text, url }); return }
    } catch { return }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener')
  }
  return (
    <button type="button" onClick={() => void share()} className={`btn-candy btn-leaf inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-lg ${className}`}>
      <Share2 className="h-5 w-5" />{label}
    </button>
  )
}
