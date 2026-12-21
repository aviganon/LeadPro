'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Art } from '@/components/Art'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-8 text-center" dir="rtl">
      <Art name="owl_oops" fallback="🦉" className="h-auto w-40 owl-idle" />
      <h2 className="font-display text-3xl font-bold">אופס! משהו השתבש</h2>
      <p className="text-muted-foreground text-sm max-w-md">
        אירעה שגיאה בטעינת העמוד. ניתן לנסות שוב או לרענן את הדפדפן.
      </p>
      <Button type="button" size="lg" onClick={() => reset()}>
        נסה שוב
      </Button>
    </div>
  )
}
