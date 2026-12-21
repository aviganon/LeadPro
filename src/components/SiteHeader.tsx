'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { LangToggle } from '@/components/LangToggle'
import { UserMenu } from '@/components/UserMenu'
import { Art, type ArtName } from '@/components/Art'
import { getGlobalStats, getStars } from '@/lib/localProgress'
import { APP_LOGO, APP_NAME } from '@/lib/constants'

/** כותרת אחידה לכל דפי האפליקציה — לוגו, כוכבים שנצברו, שפה ומשתמש. */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  const [points, setPoints] = useState(0)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- post-hydration read from localStorage
  useEffect(() => { setPoints(getStars() + getGlobalStats().points) }, [])
  return (
    <header className="glass sticky top-0 z-50">
      <div className="container mx-auto flex h-16 items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={APP_LOGO} alt="" className="h-9 w-9 rounded-2xl object-cover shadow-md transition-transform group-hover:-rotate-6" width={36} height={36} />
          <span className="leading-none">
            <span className="block font-display text-lg font-bold">{APP_NAME}</span>
            <span className="hidden text-[10px] font-semibold text-primary sm:block">לומדים עד הפסגה</span>
          </span>
        </Link>
        {children}
        <div className="flex items-center gap-2">
          {points > 0 && (
            <span className="chip !py-1 text-[var(--ink)]" title="הכוכבים שצברת">
              <Art name="reward_star" fallback="⭐" size={20} />
              {points.toLocaleString('he-IL')}
            </span>
          )}
          <LangToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

/** ינשופי עם בועת דיבור — המדריך שמופיע בראש המסכים. */
export function OwlGuide({ pose = 'owl_point', text, size = 96, className = '' }: { pose?: ArtName; text: React.ReactNode; size?: number; className?: string }) {
  const [hop, setHop] = useState(0)
  return (
    <div className={`flex items-end gap-3 ${className}`}>
      <button type="button" onClick={() => setHop((h) => h + 1)} aria-label="ינשופי" className="shrink-0" style={{ width: size }}>
        <div key={hop} className={hop ? 'owl-hop' : ''}>
          <div className="owl-idle"><Art name={pose} fallback="🦉" className="h-auto w-full" priority /></div>
        </div>
      </button>
      <div className="relative mb-6 rounded-2xl rounded-br-sm bg-card px-4 py-3 text-base font-bold shadow-[0_4px_0_var(--border),0_12px_24px_-14px_rgb(29_43_83/0.4)]">
        {text}
      </div>
    </div>
  )
}
