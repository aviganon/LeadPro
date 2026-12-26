'use client'

import { useEffect } from 'react'
import { Art } from '@/components/Art'
import { trackError } from '@/lib/track'

/** מסך "לא הצלחנו לטעון" עם ינשופי וכפתור נסו שוב — במקום ספינר שנתקע לנצח. */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  // נרשם בניהול כ"שגיאה" — כך רואים אם משתמשים אמיתיים נתקעים בטעינה
  useEffect(() => { trackError('טעינה נכשלה (אופס, החיבור התעכב)', window.location.pathname) }, [])
  return (
    <div className="flex flex-col items-center gap-3 py-14 text-center">
      <Art name="owl_oops" fallback="🦉" className="h-auto w-28 owl-idle" />
      <p className="font-display text-xl font-bold">אופס, החיבור התעכב</p>
      <p className="max-w-xs text-sm text-muted-foreground">זה קורה לפעמים ברשת איטית. ננסה שוב?</p>
      <button type="button" onClick={onRetry} className="btn-candy btn-sun mt-1 inline-flex h-11 items-center rounded-2xl px-6">נסו שוב</button>
    </div>
  )
}
