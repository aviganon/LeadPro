'use client'

import { useEffect, useRef } from 'react'
import { Art } from '@/components/Art'

/**
 * הרקע החי של דף הבית: האי המצויר + שכבות תנועה.
 * - זום איטי ("קן ברנס") ופרלקסה לפי העכבר/גלילה (משתני CSS, בלי רינדור מחדש)
 * - עננים, שחפים, ינשופי עף, כדור פורח, עפיפון, פרפרים, נצנוצי ים וכוכבים מעל המצפה
 * הכול נכבה ב-prefers-reduced-motion.
 */
export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let tx = 0, ty = 0, cx = 0, cy = 0, sy = 0
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2
      ty = (e.clientY / window.innerHeight - 0.5) * 2
    }
    const onScroll = () => { sy = Math.min(1, window.scrollY / window.innerHeight) }
    const tick = () => {
      cx += (tx - cx) * 0.06
      cy += (ty - cy) * 0.06
      el.style.setProperty('--px', cx.toFixed(3))
      el.style.setProperty('--py', cy.toFixed(3))
      el.style.setProperty('--sy', sy.toFixed(3))
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll) }
  }, [])

  return (
    <div ref={ref} aria-hidden className="hero-scene absolute inset-0 -z-20 overflow-hidden">
      {/* שכבה 1 — האי */}
      <div className="layer absolute -inset-[3%]" style={{ '--depth': 10 } as React.CSSProperties}>
        <div className="kenburns h-full w-full">
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet="/art/hero_port.webp" />
            { }
            <img src="/art/hero_land.webp" alt="" fetchPriority="high" className="h-full w-full object-cover object-[50%_70%] md:object-center" />
          </picture>
        </div>
      </div>

      {/* אור שמש מלמעלה-משמאל (כיוון האור הקבוע של הסגנון) */}
      <div className="sun-glow absolute -left-[10%] -top-[25%] h-[70%] w-[55%] rounded-full" />

      {/* נצנוצי ים */}
      <div className="absolute inset-x-0 bottom-0 h-[30%]">
        {SPARKLES.map((s, i) => (
          <span key={i} className="twinkle absolute rounded-full bg-white" style={{ left: s[0], bottom: s[1], width: s[2], height: s[2], animationDelay: `${s[3]}s` }} />
        ))}
      </div>

      {/* כוכבים מעל המצפה */}
      <div className="absolute left-1/2 top-[6%] hidden h-24 w-48 -translate-x-1/2 md:block">
        {[[10, 30, 0], [80, 10, 1.2], [150, 40, 0.6], [40, 70, 2], [120, 80, 1.6]].map(([x, y, d], i) => (
          <span key={i} className="twinkle absolute text-lg text-[var(--sun)]" style={{ left: x, top: y, animationDelay: `${d}s` }}>✦</span>
        ))}
      </div>

      {/* שכבה 2 — עננים (זזים יותר בפרלקסה) */}
      <div className="layer absolute inset-0" style={{ '--depth': 26 } as React.CSSProperties}>
        <Cloud className="top-[15%] right-[5%] h-14 w-36" dur={38} />
        <Cloud className="top-[27%] left-[3%] h-10 w-28 opacity-80" dur={46} delay={-12} />
        <Cloud className="top-[8%] left-[30%] h-8 w-24 opacity-70" dur={52} delay={-30} />
      </div>

      {/* שכבה 3 — דמויות ותנועה */}
      <div className="layer absolute inset-0" style={{ '--depth': 40 } as React.CSSProperties}>
        {/* כדור פורח */}
        <div className="float-y absolute right-[9%] top-[30%] w-14 md:w-20" style={{ animationDuration: '9s' }}>
          <Art name="sprite_balloon" fallback="🎈" className="h-auto w-full" />
        </div>
        {/* עפיפון */}
        <div className="sway absolute left-[16%] top-[13%] hidden w-16 md:block">
          <Art name="sprite_kite" fallback="🪁" className="h-auto w-full" />
        </div>
        {/* שחפים חוצים */}
        <div className="fly-across absolute top-[20%] w-10 md:w-12" style={{ animationDuration: '26s' }}>
          <div className="flap"><Art name="sprite_gull" fallback="🕊️" className="h-auto w-full" /></div>
        </div>
        <div className="fly-across absolute top-[34%] w-7 md:w-9" style={{ animationDuration: '33s', animationDelay: '-14s' }}>
          <div className="flap" style={{ animationDelay: '-.3s' }}><Art name="sprite_gull" fallback="🕊️" className="h-auto w-full" /></div>
        </div>
        {/* ינשופי עף מדי פעם */}
        <div className="fly-across absolute top-[42%] w-16 md:w-24" style={{ animationDuration: '22s', animationDelay: '-6s' }}>
          <div className="float-y" style={{ animationDuration: '2.4s' }}><Art name="sprite_owl_fly" fallback="🦉" className="h-auto w-full -scale-x-100" /></div>
        </div>
        {/* סירה שטה */}
        <div className="sail absolute bottom-[9%] w-14 md:w-20">
          <div className="rock"><Art name="sprite_boat" fallback="⛵" className="h-auto w-full -scale-x-100" /></div>
        </div>
        {/* פרפרים */}
        <div className="butterfly absolute bottom-[32%] left-[38%] w-8 md:w-10"><Art name="sprite_butterfly" fallback="🦋" className="h-auto w-full" /></div>
        <div className="butterfly absolute bottom-[24%] right-[30%] w-6 md:w-8" style={{ animationDelay: '-3s', animationDuration: '11s' }}><Art name="sprite_butterfly" fallback="🦋" className="h-auto w-full" /></div>
      </div>
    </div>
  )
}

// [left, bottom, size, delay]
const SPARKLES: [string, string, number, number][] = [
  ['8%', '20%', 5, 0], ['18%', '8%', 4, 1.1], ['27%', '30%', 3, 2.2], ['62%', '12%', 5, .5], ['71%', '26%', 4, 1.7],
  ['83%', '9%', 3, 2.8], ['91%', '22%', 5, .9], ['45%', '5%', 4, 1.4], ['55%', '35%', 3, 3.1], ['12%', '40%', 3, 2.5],
]

function Cloud({ className, dur, delay = 0 }: { className: string; dur: number; delay?: number }) {
  return (
    <div className={`cloud-pass absolute ${className}`} style={{ animationDuration: `${dur}s`, animationDelay: `${delay}s` }}>
      <div className="relative h-full w-full">
        <span className="absolute bottom-0 left-0 h-[55%] w-full rounded-full bg-white/90" />
        <span className="absolute bottom-[25%] left-[18%] h-[70%] w-[42%] rounded-full bg-white/90" />
        <span className="absolute bottom-[20%] left-[45%] h-[85%] w-[38%] rounded-full bg-white/90" />
      </div>
    </div>
  )
}
