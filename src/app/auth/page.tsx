'use client'

import { useState, useEffect, Suspense } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import {
  Eye, EyeOff, ArrowLeft, Mail, Lock, User, CheckCircle,
  Gamepad2, Sparkles, GraduationCap, Trophy,
} from 'lucide-react'
import { APP_LOGO, APP_NAME } from '@/lib/constants'
import { Art } from '@/components/Art'
import { HeroScene } from '@/components/HeroScene'
import { syncSessionCookies } from '@/lib/sessionCookieClient'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type AuthMode = 'login' | 'signup' | 'reset'

function friendlyError(code: string): string {
  const map: Record<string, string> = {
    'auth/invalid-credential': 'אימייל או סיסמה שגויים',
    'auth/user-not-found': 'משתמש לא נמצא',
    'auth/wrong-password': 'סיסמה שגויה',
    'auth/email-already-in-use': 'אימייל כבר רשום',
    'auth/weak-password': 'סיסמה חלשה — לפחות 6 תווים',
    'auth/invalid-email': 'אימייל לא תקין',
    'auth/too-many-requests': 'יותר מדי ניסיונות — נסה שוב מאוחר יותר',
  }
  return map[code] ?? 'שגיאה — נסה שוב'
}

function AuthPageContent() {
  const searchParams = useSearchParams()
  const { signIn, signUp, resetPassword } = useAuth()
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login'

  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    setResetSent(false)
  }, [mode])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const redirectTo = searchParams.get('redirect') || '/learn'
      if (mode === 'login') {
        await signIn(email, password)
        await syncSessionCookies()
        window.location.assign(redirectTo)
        return
      } else if (mode === 'signup') {
        await signUp(email, password, name)
        await syncSessionCookies()
        window.location.assign(redirectTo)
        return
      } else {
        await resetPassword(email)
        setResetSent(true)
      }
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? ''
      setError(friendlyError(code))
    } finally {
      setLoading(false)
    }
  }

  const features = [
    { icon: Gamepad2, text: 'משחקים שמלמדים בלי לשים לב' },
    { icon: Sparkles, text: 'מורה פרטי AI שזמין תמיד' },
    { icon: Trophy, text: 'נקודות, רצפים והישגים' },
    { icon: GraduationCap, text: 'מותאם לרמה ולכיתה שלך' },
  ]

  return (
    <div className="relative isolate min-h-screen overflow-hidden flex">
      {/* האי החי ברקע — כמו בדף הבית */}
      <HeroScene />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(255_248_236/0.15)_0%,rgb(255_248_236/0.35)_45%,rgb(29_43_83/0.55)_100%)] max-lg:bg-[linear-gradient(180deg,rgb(29_43_83/0.55)_0%,rgb(29_43_83/0.15)_35%,rgb(255_248_236/0.2)_100%)]" />

      {/* צד המסר (בדסקטופ — מימין, על האי) */}
      <div className="hidden lg:flex lg:w-1/2 relative">
        <div className="relative z-10 flex flex-col justify-center px-14 text-white [text-shadow:0_2px_14px_rgb(29_43_83/0.6)]">
          <Link href="/" className="flex items-center gap-3 mb-10">
            <img src={APP_LOGO} alt={`${APP_NAME} Logo`} className="w-14 h-14 rounded-2xl shadow-lg object-cover bg-white" width={56} height={56} />
            <span className="text-3xl font-bold font-display">{APP_NAME}</span>
          </Link>
          <h1 className="text-5xl font-black mb-4 leading-tight font-display">לומדים<br /><span className="text-[var(--sun)]">עד הפסגה</span> 🏔️</h1>
          <p className="text-xl text-white/90 mb-8 max-w-md">התחברות אופציונלית — היא רק שומרת את ההתקדמות, הכוכבים וההישגים שלך בכל מכשיר.</p>
          <div className="space-y-3">
            {features.map((feature, i) => (
              <div key={i} className="rise flex w-fit items-center gap-3 rounded-2xl bg-[rgb(29_43_83/0.35)] px-4 py-2.5 text-white backdrop-blur-sm [text-shadow:none]" style={{ '--i': i } as React.CSSProperties}>
                <div className="w-9 h-9 rounded-xl bg-[var(--sun)] text-[var(--ink)] flex items-center justify-center"><feature.icon className="w-5 h-5" /></div>
                <span className="font-medium">{feature.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* הטופס */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <div className="relative w-full max-w-md animate-scale-in pt-24">
          <Link href="/" className="lg:hidden absolute top-0 inset-x-0 flex items-center gap-2 justify-center text-white [text-shadow:0_2px_10px_rgb(29_43_83/0.7)]">
            <img src={APP_LOGO} alt={`${APP_NAME} Logo`} className="w-11 h-11 rounded-2xl shadow-md object-cover bg-white" width={44} height={44} />
            <span className="text-2xl font-bold font-display">{APP_NAME}</span>
          </Link>

          {/* ינשופי מציץ מעל הכרטיס — תנוחה לפי המצב */}
          <div className="pointer-events-none absolute -top-2 left-4 z-20 w-28 sm:w-32 owl-idle max-lg:top-10 max-lg:w-24">
            <Art key={mode} name={mode === 'signup' ? 'owl_cheer' : mode === 'reset' ? 'owl_think' : 'owl_wave'} fallback="🦉" className="owl-hop h-auto w-full" />
          </div>

          <Card className="relative z-10 bg-[var(--paper)]/95 backdrop-blur-md shadow-[0_6px_0_#EADFC8,0_30px_60px_-20px_rgb(29_43_83/0.55)]">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-2xl font-display">
                {mode === 'login' && 'ברוכים השבים! 👋'}
                {mode === 'signup' && 'יוצרים חשבון'}
                {mode === 'reset' && 'איפוס סיסמה'}
              </CardTitle>
              <CardDescription>
                {mode === 'login' && 'התחברו כדי לשמור את ההתקדמות'}
                {mode === 'signup' && 'חינם לגמרי — בלי כרטיס אשראי'}
                {mode === 'reset' && 'נשלח לך קישור לאיפוס סיסמה'}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              {mode !== 'reset' && (
                <div className="flex p-1.5 bg-[#F3EAD8] rounded-2xl mb-6 shadow-[inset_0_2px_4px_rgb(29_43_83/0.08)]">
                  <button
                    onClick={() => setMode('login')}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                      mode === 'login' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    התחברות
                  </button>
                  <button
                    onClick={() => setMode('signup')}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                      mode === 'signup' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    הרשמה
                  </button>
                </div>
              )}

              {resetSent ? (
                <div className="text-center py-8 animate-scale-in">
                  <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-success" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">נשלח בהצלחה!</h3>
                  <p className="text-muted-foreground mb-6">בדקו את תיבת הדואר שלכם</p>
                  <Button variant="outline" onClick={() => setMode('login')}>חזרה להתחברות</Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">שם</label>
                      <div className="relative">
                        <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          type="text"
                          placeholder="איך קוראים לך?"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="pr-10"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">אימייל</label>
                    <div className="relative">
                      <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        dir="ltr"
                        autoComplete="email"
                        className="pr-10 text-left"
                        required
                      />
                    </div>
                  </div>

                  {mode !== 'reset' && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">סיסמה</label>
                      <div className="relative">
                        <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          type={showPassword ? 'text' : 'password'}
                          placeholder={mode === 'signup' ? 'לפחות 6 תווים' : '••••••••'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          dir="ltr"
                          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                          className="pr-10 pl-10 text-left"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm animate-scale-in">
                      {error}
                    </div>
                  )}

                  <Button type="submit" className="w-full btn-shimmer" size="lg" disabled={loading}>
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        טוען...
                      </span>
                    ) : (
                      <>
                        {mode === 'login' && 'התחבר'}
                        {mode === 'signup' && 'צור חשבון'}
                        {mode === 'reset' && 'שלח קישור'}
                        {mode !== 'reset' && <ArrowLeft className="w-4 h-4 mr-2" />}
                      </>
                    )}
                  </Button>

                  {mode === 'login' && (
                    <button type="button" onClick={() => setMode('reset')} className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors">
                      שכחת סיסמה?
                    </button>
                  )}
                  {mode === 'reset' && (
                    <button type="button" onClick={() => setMode('login')} className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors">
                      חזרה להתחברות
                    </button>
                  )}
                </form>
              )}
            </CardContent>
          </Card>

          <p className="text-center text-sm mt-5">
            <Link href="/learn" className="inline-flex rounded-full bg-[var(--paper)]/90 px-5 py-2.5 font-bold text-[var(--plum)] shadow-lg backdrop-blur-sm hover:bg-[var(--paper)]">
              דלגו והמשיכו ללמוד בלי חשבון →
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
          טוען...
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  )
}
