'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { sendHeartbeat } from '@/lib/presence'
import { setFlusher, track, trackError } from '@/lib/track'

const HEARTBEAT_MS = 30_000

/**
 * שולח פעימת לב כל 30 שניות בזמן שהדף פעיל — מזין את "מחוברים עכשיו" ואת היסטוריית הביקורים.
 * בנוסף: רושם מעבר בין דפים (לפי הסדר) ושגיאות בדפדפן, ושולח אותם עם הפעימה.
 * ?internal=1 בכתובת מסמן את המכשיר כ"שלי" (לא נספר בסטטיסטיקה); ?internal=0 מבטל.
 */
export function PresenceTracker() {
  const { user } = useAuth()
  const pathname = usePathname()
  const ctx = useRef({ name: null as string | null, page: '/' })
  useEffect(() => { ctx.current = { name: user?.name ?? null, page: pathname || '/' } })

  // סימון מכשיר פנימי (מנהל, או קישור ?internal=1)
  useEffect(() => {
    try {
      if (user?.role === 'admin') window.localStorage.setItem('apex_internal', '1')
      const q = new URLSearchParams(window.location.search).get('internal')
      if (q === '1') window.localStorage.setItem('apex_internal', '1')
      if (q === '0') window.localStorage.removeItem('apex_internal')
    } catch { /* ignore */ }
  }, [user])

  // פעימות לב + שליחת אירועים
  useEffect(() => {
    const send = () => void sendHeartbeat(ctx.current.name, ctx.current.page)
    setFlusher(send)
    const beat = () => { if (document.visibilityState === 'visible') send() }
    beat()
    const id = window.setInterval(beat, HEARTBEAT_MS)
    const onVis = () => { if (document.visibilityState === 'visible') beat(); else send() }
    document.addEventListener('visibilitychange', onVis)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [user])

  // מסלול: כל מעבר דף נרשם לפי הסדר (עם השעה) — כך רואים כמה זמן היו בכל דף ואיפה עזבו
  useEffect(() => {
    const qs = typeof window !== 'undefined' ? window.location.search : ''
    const grade = new URLSearchParams(qs).get('grade')
    track({ t: 'page', p: (pathname || '/') + (grade ? `?grade=${grade}` : '') })
  }, [pathname])

  // שגיאות בדפדפן
  useEffect(() => {
    const onErr = (e: ErrorEvent) => trackError(e.message, ctx.current.page)
    const onRej = (e: PromiseRejectionEvent) => trackError(String((e.reason as { message?: string })?.message ?? e.reason), ctx.current.page)
    window.addEventListener('error', onErr)
    window.addEventListener('unhandledrejection', onRej)
    return () => { window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej) }
  }, [])

  return null
}
