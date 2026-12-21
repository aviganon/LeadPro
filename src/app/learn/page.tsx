'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import * as Icons from 'lucide-react'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { LoadFailed } from '@/components/LoadFailed'
import { SiteHeader, OwlGuide } from '@/components/SiteHeader'
import { Art, LEVEL_ART, SUBJECT_ART } from '@/components/Art'
import { LEVEL_THEME } from '@/lib/levelTheme'
import { useLocale, pickLang } from '@/context/LocaleContext'
import { Button } from '@/components/ui/button'
import { getSubjects, getInstitutions, getDepartments, getDepartmentSubjects } from '@/lib/db'
import { LEVELS, gradeLabel } from '@/lib/constants'
import type { Level, Subject, Institution, Department } from '@/types'

type Step = 'level' | 'grade' | 'institution' | 'department' | 'year' | 'semester' | 'subject'

export default function LearnWizard() {
  const router = useRouter()
  const { t, locale, dir } = useLocale()
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft

  const [step, setStep] = useState<Step>('level')
  const [level, setLevel] = useState<Level | null>(null)
  const [grade, setGrade] = useState<number | null>(null)
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  // student path
  const [institutions, setInstitutions] = useState<Institution[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [institutionId, setInstitutionId] = useState<string | null>(null)
  const [departmentId, setDepartmentId] = useState<string | null>(null)
  const [semester, setSemester] = useState<'a' | 'b' | null>(null)

  const studentLevel = LEVELS.find((l) => l.id === 'student')

  useEffect(() => {
    getInstitutions().then(setInstitutions).catch(() => {})
  }, [])

  // שחזור המיקום באשף — כך ש"חזרה" מקורס מחזירה לרשימת המקצועות ולא להתחלה.
  // (קריאת sessionStorage לאחר hydration; ריבוי setState כאן הוא חד-פעמי בעליה.)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('apex_wizard')
      if (!raw) return
      const c = JSON.parse(raw) as { level?: Level; grade?: number; institutionId?: string; departmentId?: string; semester?: 'a' | 'b' }
      if (!c.level) return
      setLevel(c.level)
      if (c.grade != null) setGrade(c.grade)
      if (c.institutionId) setInstitutionId(c.institutionId)
      if (c.departmentId) setDepartmentId(c.departmentId)
      if (c.semester) setSemester(c.semester)
      setStep('subject')
    } catch { /* ignore */ }
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  const goToSubject = (slug: string) => {
    try { sessionStorage.setItem('apex_wizard', JSON.stringify({ level, grade, institutionId, departmentId, semester })) } catch { /* ignore */ }
    router.push(`/learn/${slug}?grade=${grade}`)
  }
  const resetWizard = () => { try { sessionStorage.removeItem('apex_wizard') } catch { /* ignore */ } }

  useEffect(() => {
    let active = true
    if (step === 'institution') {
      getInstitutions().then((d) => { if (active) { setInstitutions(d); setLoadError(false); setLoading(false) } }).catch(() => { if (active) { setInstitutions([]); setLoadError(true); setLoading(false) } })
    } else if (step === 'department' && institutionId) {
      getDepartments(institutionId).then((d) => { if (active) { setDepartments(d); setLoadError(false); setLoading(false) } }).catch(() => { if (active) { setDepartments([]); setLoadError(true); setLoading(false) } })
    } else if (step === 'subject') {
      const loader = level === 'student' && departmentId
        ? getDepartmentSubjects(departmentId, grade ?? 1, semester ?? undefined)
        : level ? getSubjects(level) : Promise.resolve([])
      loader.then((s) => { if (active) { setSubjects(s); setLoadError(false); setLoading(false) } }).catch(() => { if (active) { setSubjects([]); setLoadError(true); setLoading(false) } })
    }
    return () => { active = false }
  }, [step, institutionId, departmentId, level, grade, semester, reloadKey])

  const goBack = () => {
    if (step === 'grade' || step === 'institution') { resetWizard(); setStep('level') }
    else if (step === 'department') setStep('institution')
    else if (step === 'year') setStep('department')
    else if (step === 'semester') setStep('year')
    else if (step === 'subject') setStep(level === 'student' ? 'semester' : 'grade')
  }

  const chooseLevel = (id: Level) => {
    resetWizard()
    setLevel(id)
    if (id === 'student') {
      if (institutions.length === 0) setLoading(true)
      setStep('institution')
    } else setStep('grade')
  }

  const visibleSubjects = level === 'student'
    ? subjects
    : grade ? subjects.filter((s) => grade >= s.gradeFrom && grade <= s.gradeTo) : subjects

  const isStudio = level === 'student'
  const OWL_LINE: Record<Step, string> = {
    level: 'היי! לאיזה שביל עולים היום?',
    grade: 'באיזו כיתה אתם? בוחרים אבן ומתחילים לטפס!',
    institution: 'ערב טוב במצפה. איפה לומדים?',
    department: 'איזו מגמה?',
    year: 'באיזו שנה?',
    semester: 'איזה סמסטר?',
    subject: isStudio ? 'בחרו קורס — יש פה מבחנים ופתרונות מודרכים.' : 'איזה אי מבקרים קודם?',
  }
  const STONE = ['var(--sun)', 'var(--sea)', 'var(--coral)', 'var(--leaf)', 'var(--plum)', 'var(--sky)']

  const stepTitle = (label: string) => (
    <h1 className="mb-8 text-center font-display text-4xl font-bold md:text-5xl"><span className="gradient-text">{label}</span></h1>
  )

  return (
    <div className={`min-h-screen bg-mesh relative overflow-hidden ${isStudio ? 'world-studio' : ''}`}>
      <SiteHeader />
      <main className="container relative mx-auto max-w-5xl px-5 py-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          {step !== 'level' ? (
            <Button variant="outline" size="sm" onClick={goBack} className="gap-1">
              <Back className="h-4 w-4" /> {t('learn.back')}
            </Button>
          ) : <span />}
          {level && (
            <span className="chip text-[var(--ink)]">
              <Art name={LEVEL_ART[level].art} fallback={LEVEL_ART[level].emoji} size={22} />
              {pickLang(locale, LEVELS.find((l) => l.id === level)?.nameHe ?? '', LEVELS.find((l) => l.id === level)?.nameEn ?? '')}
              {grade && step === 'subject' && !isStudio ? ` · כיתה ${gradeLabel(grade)}` : ''}
            </span>
          )}
        </div>

        <OwlGuide key={step} pose={isStudio ? 'owl_grad' : step === 'subject' ? 'owl_read' : step === 'grade' ? 'owl_point' : 'owl_wave'} text={OWL_LINE[step]} className="rise mb-8 justify-center" />

        {/* ===== Step: Level ===== */}
        {step === 'level' && (
          <section>
            {stepTitle(t('learn.chooseLevel'))}
            <div className="grid gap-5 sm:grid-cols-3">
              {LEVELS.map((l, i) => {
                const dark = l.id === 'student'
                const tone = l.id === 'elementary' ? 'bg-[linear-gradient(160deg,#FFF3C4,#FFE08A)]' : l.id === 'middle_high' ? 'bg-[linear-gradient(160deg,#E4F4FF,#BFE6FF)]' : 'bg-[linear-gradient(160deg,#1E4E8C,#0F1E36)] text-[var(--draft)]'
                return (
                  <button key={l.id} onClick={() => chooseLevel(l.id as Level)} style={{ '--i': i } as React.CSSProperties}
                    className={`rise group flex flex-col items-center rounded-[2rem] p-6 text-center shadow-[0_6px_0_rgb(0_0_0/0.08),0_20px_40px_-24px_rgb(29_43_83/0.5)] transition-transform duration-300 hover:-translate-y-1.5 ${tone}`}>
                    <Art name={LEVEL_ART[l.id].art} fallback={l.emoji} className="h-32 w-32 object-contain transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
                    <span className={`mt-2 text-sm font-bold ${dark ? 'text-[var(--brass)]' : 'text-[var(--plum)]'}`}>{l.id === 'elementary' ? 'בוקר על האי ☀️' : l.id === 'middle_high' ? 'צהריים על הרמה 🌤️' : 'ערב במצפה 🌙'}</span>
                    <span className="font-display text-2xl font-bold">{pickLang(locale, l.nameHe, l.nameEn)}</span>
                    <span className={`mt-1 text-sm ${dark ? 'text-[var(--draft)]/75' : 'text-[var(--ink)]/70'}`}>{LEVEL_THEME[l.id].tagline}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* ===== Step: Grade — אבני השביל ===== */}
        {step === 'grade' && level && level !== 'student' && (
          <section>
            {stepTitle(t('learn.chooseGrade'))}
            <div className="mx-auto grid max-w-3xl grid-cols-3 gap-4 sm:grid-cols-6">
              {(LEVELS.find((l) => l.id === level)?.grades ?? []).map((g, i) => (
                <button key={g} onClick={() => { setGrade(g); setLoading(true); setStep('subject') }}
                  className="rise btn-candy flex aspect-square flex-col items-center justify-center rounded-[1.75rem] font-display"
                  style={{ '--i': i, '--btn': STONE[i % STONE.length], '--btn-fg': i % STONE.length === 0 || i % STONE.length === 5 ? '#3A2A00' : '#fff', marginTop: i % 2 ? '1.25rem' : 0 } as React.CSSProperties}>
                  <span className="text-4xl font-bold leading-none">{gradeLabel(g)}׳</span>
                  <span className="mt-1 text-xs font-semibold opacity-80">{t('learn.grade')}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ===== Step: Institution (student) ===== */}
        {step === 'institution' && (
          <section>
            {stepTitle(t('learn.chooseInstitution'))}
            {loading ? <Loading t={t} /> : loadError ? <LoadFailed onRetry={() => { setLoadError(false); setLoading(true); setReloadKey((k) => k + 1) }} /> : institutions.length === 0 ? <Empty text={t('learn.noInstitutions')} /> : (
              <div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
                {institutions.map((inst, i) => (
                  <button key={inst.id} onClick={() => { setInstitutionId(inst.id); setLoading(true); setStep('department') }}
                    className="rise paper-card paper-card-hover flex items-center gap-4 p-5 text-right" style={{ '--i': i } as React.CSSProperties}>
                    <Art name="ico_level_student" fallback="🏛️" size={56} />
                    <span>
                      <span className="block font-display text-xl font-bold">{inst.name}</span>
                      <span className="text-xs text-muted-foreground">{inst.type === 'university' ? 'אוניברסיטה' : 'מכללה'}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ===== Step: Department (student) ===== */}
        {step === 'department' && (
          <section>
            {stepTitle(t('learn.chooseDepartment'))}
            {loading ? <Loading t={t} /> : loadError ? <LoadFailed onRetry={() => { setLoadError(false); setLoading(true); setReloadKey((k) => k + 1) }} /> : departments.length === 0 ? <Empty text={t('learn.noDepartments')} /> : (
              <div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
                {departments.map((dep, i) => (
                  <button key={dep.id} onClick={() => { setDepartmentId(dep.id); setStep('year') }}
                    className="rise paper-card paper-card-hover flex items-center gap-4 p-5 text-right" style={{ '--i': i } as React.CSSProperties}>
                    <Art name="owl_grad" fallback="🎓" size={56} />
                    <span className="font-display text-xl font-bold">{dep.name}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ===== Step: Year (student) ===== */}
        {step === 'year' && (
          <section>
            {stepTitle(t('learn.chooseYear'))}
            <div className="mx-auto grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-4">
              {(studentLevel?.grades ?? []).map((y, i) => (
                <button key={y} onClick={() => { setGrade(y); setStep('semester') }}
                  className="rise btn-candy flex aspect-square flex-col items-center justify-center rounded-[1.75rem] font-display" style={{ '--i': i } as React.CSSProperties}>
                  <span className="text-4xl font-bold">{y}</span>
                  <span className="mt-1 text-xs font-semibold opacity-80">{t('learn.year')}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ===== Step: Semester (student) ===== */}
        {step === 'semester' && (
          <section>
            {stepTitle(t('learn.chooseSemester'))}
            <div className="mx-auto grid max-w-md grid-cols-2 gap-4">
              {(['a', 'b'] as const).map((sem, i) => (
                <button key={sem} onClick={() => { setSemester(sem); setLoading(true); setStep('subject') }}
                  className="rise paper-card paper-card-hover flex flex-col items-center justify-center p-8 font-display" style={{ '--i': i } as React.CSSProperties}>
                  <span className="mb-2 text-5xl font-bold text-primary">{sem === 'a' ? "א'" : "ב'"}</span>
                  <span className="text-sm text-muted-foreground">{sem === 'a' ? t('learn.semesterA') : t('learn.semesterB')}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ===== Step: Subject / Course ===== */}
        {step === 'subject' && (
          <section>
            {stepTitle(isStudio ? 'הקורסים שלך' : t('learn.chooseSubject'))}
            {loading ? <Loading t={t} /> : loadError ? <LoadFailed onRetry={() => { setLoadError(false); setLoading(true); setReloadKey((k) => k + 1) }} /> : visibleSubjects.length === 0 ? <Empty text={t('subject.noContent')} /> : (
              <div className={`mx-auto grid gap-5 ${isStudio ? 'max-w-3xl sm:grid-cols-2' : 'max-w-4xl sm:grid-cols-2'}`}>
                {visibleSubjects.map((s, i) => {
                  const art = SUBJECT_ART[s.slug]
                  const Icon = (Icons[s.icon as keyof typeof Icons] as React.ElementType) ?? Icons.BookOpen
                  if (art && !isStudio) {
                    return (
                      <button key={s.id} onClick={() => goToSubject(s.slug)} style={{ '--i': i } as React.CSSProperties}
                        className="rise paper-card paper-card-hover group overflow-hidden text-right">
                        <span className="relative block aspect-[16/7] overflow-hidden">
                          <Art name={art.island} fallback={art.emoji} drop={false} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                          <span className="bob absolute -bottom-5 right-4 w-20" style={{ animationDelay: `${i * -1.1}s` }}>
                            <Art name={art.icon} fallback={art.emoji} className="h-auto w-full" />
                          </span>
                        </span>
                        <span className="flex items-center justify-between p-5 pt-6">
                          <span className="font-display text-2xl font-bold" style={{ color: s.color }}>{pickLang(locale, s.nameHe, s.nameEn)}</span>
                          <span className="btn-candy btn-sun inline-flex h-10 items-center rounded-xl px-4 text-sm">יוצאים לאי ←</span>
                        </span>
                      </button>
                    )
                  }
                  return (
                    <button key={s.id} onClick={() => goToSubject(s.slug)} style={{ '--i': i } as React.CSSProperties}
                      className="rise paper-card paper-card-hover group flex items-center gap-4 p-5 text-right">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: `color-mix(in oklch, ${s.color} 20%, transparent)`, color: s.color }}>
                        <Icon className="h-7 w-7" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-lg font-bold">{pickLang(locale, s.nameHe, s.nameEn)}</span>
                        {s.courseNumber && <span className="text-xs text-muted-foreground">קורס {s.courseNumber}</span>}
                      </span>
                      <span aria-hidden className="text-xl text-primary transition-transform group-hover:-translate-x-1">←</span>
                    </button>
                  )
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

function Loading({ t }: { t: (k: 'common.loading') => string }) {
  return (
    <div className="py-16 text-center text-muted-foreground">
      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />{t('common.loading')}
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <div className="py-16 text-center text-muted-foreground">{text}</div>
}
