'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, ArrowLeft, Loader2, Gamepad2, FileQuestion, BookOpen, Sparkles, Trophy, Target, ClipboardCheck, Calculator } from 'lucide-react'
import { useLocale, pickLang } from '@/context/LocaleContext'
import { LoadFailed } from '@/components/LoadFailed'
import { CertificateDialog, reachedMilestone } from '@/components/Certificate'
import { SiteHeader, OwlGuide } from '@/components/SiteHeader'
import { Art, GAME_ART, SUBJECT_ART } from '@/components/Art'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { GamePlayer } from '@/components/games/GamePlayer'
import { Quiz } from '@/components/games/Quiz'
import { Exam } from '@/components/games/Exam'
import { AiTutor } from '@/components/AiTutor'
import { SuggestContentButton } from '@/components/SuggestContentButton'
import { Leaderboard } from '@/components/Leaderboard'
import { StudyReference } from '@/components/StudyReference'
import { ComputeExercise } from '@/components/ComputeExercise'
import { GUIDED_SOLUTIONS } from '@/lib/guidedSolutions'
import { getSubjectBySlug, getGames, getQuestions, getMaterials } from '@/lib/db'
import { examScopeFor } from '@/lib/leaderboard'
import { getSubjectProgress, addQuizResult, addExamResult, readinessPct, readinessFromExam, getStars, getStreak, type SubjectProgress } from '@/lib/localProgress'
import { getSavedName } from '@/lib/device'
import { gradeLabel } from '@/lib/constants'
import type { Subject, Game, Question, Material } from '@/types'

type Difficulty = 'all' | 1 | 2 | 3

// אייקון מצויר לכל משחק — לפי מצב הקריאה (config.mode) או סוג המשחק.
const GAME_TINT = ['#FFF3C4', '#E4F4FF', '#FFE3E3', '#E3F7E6', '#EFE6FF', '#E0F7F4']
function gameVisual(g: Game) {
  const mode = (g.config?.mode as string | undefined) || ''
  return GAME_ART[mode] ?? GAME_ART[g.type] ?? { art: 'ico_game_quiz' as const, emoji: '🎮' }
}

export default function SubjectHub() {
  const params = useParams<{ subject: string }>()
  const searchParams = useSearchParams()
  const grade = Number(searchParams.get('grade')) || 1
  const { t, locale, dir } = useLocale()
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft

  const [subject, setSubject] = useState<Subject | null>(null)
  const [games, setGames] = useState<Game[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [materials, setMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [activeGame, setActiveGame] = useState<Game | null>(null)

  // AI-generated questions (when bank empty)
  const [aiQuestions, setAiQuestions] = useState<Question[] | null>(null)
  const [genLoading, setGenLoading] = useState(false)
  const [genError, setGenError] = useState('')

  // difficulty, progress/readiness, leaderboard
  const [difficulty, setDifficulty] = useState<Difficulty>('all')
  const [progress, setProgress] = useState<SubjectProgress | null>(null)
  const [lbRefresh, setLbRefresh] = useState(0)
  const [activeSol, setActiveSol] = useState<string | null>(null)

  // מצב כיתות צעירות (א'–ב') — תצוגה ידידותית, משחקית, עם ארנק כוכבים
  const [stars, setStars] = useState(0)
  const [streak, setStreak] = useState(0)
  const [showTutor, setShowTutor] = useState(false)
  const [showCert, setShowCert] = useState(false)
  useEffect(() => { setStars(getStars()); setStreak(getStreak().streak) }, [activeGame, loading])

  useEffect(() => {
    let active = true
    setLoading(true); setLoadError(false)
    getSubjectBySlug(params.subject)
      .then(async (subj) => {
        if (!active) return
        setSubject(subj)
        if (!subj) return
        setProgress(getSubjectProgress(subj.id))
        const [g, q, m] = await Promise.all([
          getGames(subj.id, grade),
          getQuestions(subj.id, grade),
          getMaterials(subj.id, grade),
        ])
        if (!active) return
        setGames(g); setQuestions(q); setMaterials(m)
      })
      .catch(() => { if (active) setLoadError(true) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [params.subject, grade, reloadKey])

  const subjName = subject ? pickLang(locale, subject.nameHe, subject.nameEn) : ''
  // כיתות צעירות (א'–ב') מקבלות תצוגה ידידותית ומשחקית במקום הטאבים והמבחן
  const isKid = !!subject && subject.level === 'elementary' && grade <= 2

  const generateQuestions = async () => {
    setGenLoading(true); setGenError('')
    try {
      const res = await fetch('/api/ai/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: subject?.slug, subjectName: subjName, grade, level: subject?.level, count: 5, lang: locale }),
      })
      const data = await res.json()
      if (!res.ok) {
        setGenError(data.error === 'AI is not configured' ? 'יצירת השאלות עדיין לא הוגדרה (חסר מפתח API).' : 'שגיאה — נסו שוב')
        return
      }
      const mapped: Question[] = (data.questions ?? []).map((q: { prompt: string; options: string[]; answer: string; explanation?: string }, i: number) => ({
        id: `ai-${i}`,
        subjectId: subject?.id ?? '',
        level: subject?.level ?? 'elementary',
        grade,
        lang: locale,
        type: 'mc',
        prompt: q.prompt,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        difficulty: 1,
      }))
      setAiQuestions(mapped)
    } catch {
      setGenError('שגיאה — נסו שוב')
    } finally {
      setGenLoading(false)
    }
  }

  // הפרדה: שאלות תרגול (אימון) מול מאגר המבחן. אם אין מאגר מבחן — המבחן מורכב משאלות התרגול.
  const practiceQuestions = useMemo(() => questions.filter((q) => q.kind !== 'exam'), [questions])
  const examPool = useMemo(() => {
    const ex = questions.filter((q) => q.kind === 'exam')
    return ex.length ? ex : practiceQuestions
  }, [questions, practiceQuestions])

  const quizQuestions = useMemo(
    () => (practiceQuestions.length ? practiceQuestions : aiQuestions ?? []),
    [practiceQuestions, aiQuestions],
  )

  const filteredQuiz = useMemo(
    () => (difficulty === 'all' ? quizQuestions : quizQuestions.filter((q) => q.difficulty === difficulty)),
    [quizQuestions, difficulty],
  )

  // טבלת המנצחים מציגה ציוני מבחן בלבד
  const examScope = subject ? examScopeFor(subject.id, grade) : ''
  const solutions = subject?.courseNumber ? GUIDED_SOLUTIONS[subject.courseNumber] ?? [] : []

  const onQuizComplete = (correct: number, total: number, score: number) => {
    if (!subject) return
    addQuizResult(subject.id, correct, total, score)   // תרגול — מעדכן אימון בלבד, לא טבלת מנצחים
    setProgress(getSubjectProgress(subject.id))
  }

  const onExamComplete = (gradeResult: number) => {
    if (!subject) return
    addExamResult(subject.id, gradeResult)             // מבחן — משפיע על מוכנות ועל טבלת המנצחים
    setProgress(getSubjectProgress(subject.id))
    setLbRefresh((n) => n + 1)
  }

  const DIFFS: { v: Difficulty; k: 'diff.all' | 'diff.easy' | 'diff.medium' | 'diff.hard' }[] = [
    { v: 'all', k: 'diff.all' }, { v: 1, k: 'diff.easy' }, { v: 2, k: 'diff.medium' }, { v: 3, k: 'diff.hard' },
  ]

  return (
    <div className={`min-h-screen bg-mesh relative overflow-hidden ${subject?.level === 'student' ? 'world-studio' : ''}`}>
      <div className="relative z-10">
      <SiteHeader />

      <main className="container mx-auto px-6 py-8 max-w-5xl">
        <Button variant="outline" size="sm" asChild className="mb-5 gap-1">
          <Link href="/learn"><Back className="w-4 h-4" />{t('learn.back')}</Link>
        </Button>

        {loading ? (
          <div className="py-20 text-center text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />{t('common.loading')}
          </div>
        ) : loadError ? (
          <LoadFailed onRetry={() => setReloadKey((k) => k + 1)} />
        ) : !subject ? (
          <div className="py-20 text-center text-muted-foreground">{t('learn.noSubjects')}</div>
        ) : (
          <>
            {!isKid && (
              <SubjectBanner subject={subject} name={subjName}
                sub={subject.level === 'student' ? (subject.courseNumber ? `קורס ${subject.courseNumber} · ${t('learn.year')} ${grade}` : `${t('learn.year')} ${grade}`) : `${t('learn.grade')} ${gradeLabel(grade)}`} />
            )}

            {isKid ? (
              /* ===== תצוגת כיתות צעירות — ידידותית, משחקית, עם ארנק כוכבים ===== */
              <div className="animate-slide-up">
                <SubjectBanner subject={subject} name={subjName} sub={`כיתה ${gradeLabel(grade)}׳ · היי! בואו נשחק ונלמד 🎈`} kid>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 rounded-3xl bg-white/90 px-4 py-2 shadow-md">
                      <Art name="reward_star" fallback="⭐" size={44} />
                      <div className="leading-none">
                        <div className="font-display text-3xl font-bold tabular-nums text-[var(--ink)]">{stars}</div>
                        <div className="mt-1 text-xs font-semibold text-[var(--ink)]/70">כוכבים שלי</div>
                      </div>
                    </div>
                    {streak > 0 && (
                      <div className="flex items-center gap-2 rounded-3xl bg-white/90 px-4 py-2 shadow-md">
                        <Art name="reward_flame" fallback="🔥" size={40} />
                        <div className="leading-none">
                          <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink)]">{streak}</div>
                          <div className="mt-1 text-xs font-semibold text-[var(--ink)]/70">ימים ברצף</div>
                        </div>
                      </div>
                    )}
                    {reachedMilestone(stars) !== null && (
                      <button onClick={() => setShowCert(true)} className="animate-pop flex items-center gap-2 rounded-3xl bg-white/90 px-4 py-2.5 shadow-[0_4px_0_var(--border)] backdrop-blur-sm transition-transform hover:-translate-y-0.5">
                        <Art name="reward_medal" fallback="🏅" size={40} />
                        <div className="text-start leading-none">
                          <div className="font-display text-base font-bold text-[var(--plum)]">התעודה שלי</div>
                          <div className="mt-1 text-xs font-semibold text-[var(--ink)]/70">{reachedMilestone(stars)} כוכבים</div>
                        </div>
                      </button>
                    )}
                  </div>
                </SubjectBanner>
                {showCert && reachedMilestone(stars) !== null && (
                  <CertificateDialog open onOpenChange={setShowCert} milestone={reachedMilestone(stars) as number} />
                )}

                {activeGame ? (
                  <div>
                    <Button variant="outline" size="sm" onClick={() => setActiveGame(null)} className="mb-4 gap-1">
                      <Back className="w-4 h-4" />חזרה למשחקים
                    </Button>
                    <GamePlayer game={activeGame} questionBank={quizQuestions} />
                  </div>
                ) : (
                  <>
                    <OwlGuide pose="owl_point" text="בחרו משחק — כל משחק מוסיף כוכבים!" size={84} className="mb-5" />
                    {games.length === 0 ? (
                      <div className="py-12 text-center text-muted-foreground">{t('subject.noContent')}</div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                        {games.map((g, i) => {
                          const v = gameVisual(g)
                          return (
                            <button key={g.id} onClick={() => setActiveGame(g)} style={{ '--i': i } as React.CSSProperties}
                              className="rise paper-card paper-card-hover group flex flex-col items-center gap-2 p-4 text-center">
                              <span className="flex aspect-square w-full max-w-[9rem] items-center justify-center rounded-[1.4rem]" style={{ background: GAME_TINT[i % GAME_TINT.length] }}>
                                <Art name={v.art} fallback={v.emoji} className="h-[82%] w-[82%] object-contain transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
                              </span>
                              <span className="font-display text-lg font-bold leading-tight">{pickLang(locale, g.titleHe, g.titleEn)}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}

                    <div className="mt-8 text-center">
                      <button onClick={() => setShowTutor((s) => !s)} className="text-sm text-primary font-medium inline-flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4" />צריך עזרה? שאלו את המורה 🦉
                      </button>
                      {showTutor && (
                        <div className="mt-4 text-right">
                          <AiTutor subject={subject.slug} subjectName={subjName} grade={grade} level={subject.level} />
                        </div>
                      )}
                      <div className="mt-4">
                        <SuggestContentButton subjectId={subject.id} subjectName={subjName} level={subject.level} grade={grade} compact />
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
            <>
            {/* Readiness / progress */}
            <div className="paper-card mb-6 p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 font-bold font-display">
                  <Target className="w-5 h-5 text-primary" />{t('ready.title')}
                </div>
                {progress && (progress.answered > 0 || progress.examsTaken > 0) && (
                  <span className="text-2xl font-bold gradient-text">{readinessPct(progress)}%</span>
                )}
              </div>
              {progress && (progress.answered > 0 || progress.examsTaken > 0) ? (
                <>
                  <div className="h-3 rounded-full bg-muted overflow-hidden mb-3">
                    <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--sea),var(--sun))] transition-all" style={{ width: `${readinessPct(progress)}%` }} />
                  </div>
                  <div className="flex gap-4 text-sm text-muted-foreground flex-wrap">
                    <span className="flex items-center gap-1">
                      {readinessFromExam(progress)
                        ? <><ClipboardCheck className="w-3.5 h-3.5 text-primary" />{t('ready.byExam')}</>
                        : <><FileQuestion className="w-3.5 h-3.5" />{t('ready.byPractice')}</>}
                    </span>
                    {progress.examsTaken > 0 && <span>{t('ready.examGrade')}: <b className="text-foreground">{progress.bestExam}</b></span>}
                    <span>{t('ready.answered')}: <b className="text-foreground">{progress.answered}</b></span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{t('ready.none')}</p>
              )}
            </div>

            <div className="paper-card mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="text-sm text-muted-foreground">יש לכם סיכום, שאלה או מבחן מהקורס? שתפו — אחרי בדיקה זה יעזור לכולם.</span>
              <SuggestContentButton subjectId={subject.id} subjectName={subjName} level={subject.level} grade={grade} compact />
            </div>

            <Tabs defaultValue="games">
              <TabsList className="h-auto w-full flex-wrap gap-1 rounded-2xl border-2 border-border bg-card p-1.5">
                <TabsTrigger value="games" className="flex-1 gap-1.5"><Gamepad2 className="w-4 h-4" />{t('subject.games')}</TabsTrigger>
                <TabsTrigger value="questions" className="flex-1 gap-1.5"><FileQuestion className="w-4 h-4" />{t('subject.questions')}</TabsTrigger>
                <TabsTrigger value="exam" className="flex-1 gap-1.5"><ClipboardCheck className="w-4 h-4" />{t('subject.exam')}</TabsTrigger>
                {solutions.length > 0 && (
                  <TabsTrigger value="guided" className="flex-1 gap-1.5"><Calculator className="w-4 h-4" />{t('subject.guided')}</TabsTrigger>
                )}
                <TabsTrigger value="board" className="flex-1 gap-1.5"><Trophy className="w-4 h-4" />{t('subject.leaderboard')}</TabsTrigger>
                <TabsTrigger value="help" className="flex-1 gap-1.5"><BookOpen className="w-4 h-4" />{t('subject.help')}</TabsTrigger>
              </TabsList>

              {/* GAMES */}
              <TabsContent value="games" className="pt-6">
                {activeGame ? (
                  <div>
                    <Button variant="ghost" size="sm" onClick={() => setActiveGame(null)} className="mb-4 gap-1">
                      <Back className="w-4 h-4" />{t('learn.back')}
                    </Button>
                    <GamePlayer game={activeGame} questionBank={quizQuestions} />
                  </div>
                ) : games.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">{t('subject.noContent')}</div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {games.map((g, i) => {
                      const v = gameVisual(g)
                      return (
                        <button key={g.id} onClick={() => setActiveGame(g)} style={{ '--i': i } as React.CSSProperties}
                          className="rise paper-card paper-card-hover group flex items-center gap-4 p-4 text-right">
                          <Art name={v.art} fallback={v.emoji} size={64} className="shrink-0 transition-transform group-hover:scale-110 group-hover:-rotate-6" />
                          <span className="font-display text-lg font-bold">{pickLang(locale, g.titleHe, g.titleEn)}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </TabsContent>

              {/* QUESTIONS */}
              <TabsContent value="questions" className="pt-6">
                {quizQuestions.length > 0 ? (
                  <div className={materials.length ? 'grid gap-6 items-start lg:grid-cols-[1fr_20rem]' : ''}>
                    {/* עמודה ראשית: השאלות (בימין ב-RTL) */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-5">
                        <span className="text-sm text-muted-foreground">{t('diff.label')}:</span>
                        {DIFFS.map((d) => (
                          <Button
                            key={String(d.v)}
                            variant={difficulty === d.v ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setDifficulty(d.v)}
                            className="rounded-2xl"
                          >
                            {t(d.k)}
                          </Button>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mb-4 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-fun" />{t('subject.practiceHint')}
                      </p>
                      {filteredQuiz.length > 0 ? (
                        <Quiz key={String(difficulty)} questions={filteredQuiz} onComplete={onQuizComplete} />
                      ) : (
                        <div className="py-12 text-center text-muted-foreground">{t('subject.noContent')}</div>
                      )}
                    </div>

                    {/* עמודת צד שמאל: חומר עזר לנושא */}
                    {materials.length > 0 && (
                      <div className="lg:sticky lg:top-20">
                        <StudyReference materials={materials} />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <p className="text-muted-foreground mb-5">{t('subject.noContent')}</p>
                    <Button onClick={generateQuestions} disabled={genLoading} className="rounded-2xl">
                      {genLoading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Sparkles className="w-4 h-4 ml-2" />}
                      {t('subject.generateMore')}
                    </Button>
                    {genError && <p className="text-sm text-destructive mt-4">{genError}</p>}
                  </div>
                )}
              </TabsContent>

              {/* EXAM — מבחן אמיתי, מתוזמן ומדורג; התוצאה נכנסת לטבלת המנצחים */}
              <TabsContent value="exam" className="pt-6">
                <Exam questions={examPool} leaderboardScope={examScope} subjectId={subject.id} grade={grade} mahat={examPool.some((q) => !!q.examPaper)} onComplete={onExamComplete} />
              </TabsContent>

              {/* GUIDED — פתרונות מודרכים מונפשים לתרגילים חישוביים */}
              {solutions.length > 0 && (
                <TabsContent value="guided" className="pt-6">
                  {(() => {
                    const sel = solutions.find((x) => x.id === activeSol)
                    if (sel) return <ComputeExercise sol={sel} onBack={() => setActiveSol(null)} />
                    return (
                      <>
                        <p className="text-sm text-muted-foreground mb-4 flex items-center gap-1.5">
                          <Calculator className="w-4 h-4 text-primary" />פתרו את התרגיל בעצמכם — ואם צריך, יש פתרון מודרך מונפש.
                        </p>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {solutions.map((sol) => (
                            <button
                              key={sol.id}
                              onClick={() => setActiveSol(sol.id)}
                              className="paper-card paper-card-hover flex items-start gap-3 p-5 text-right"
                            >
                              <Art name="owl_grad" fallback="📐" size={48} className="shrink-0" />
                              <div className="min-w-0">
                                <div className="font-bold font-display">{sol.title}</div>
                                <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{sol.question}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </>
                    )
                  })()}
                </TabsContent>
              )}

              {/* LEADERBOARD — ציוני מבחן בלבד */}
              <TabsContent value="board" className="pt-6">
                <Leaderboard scope={examScope} refreshKey={lbRefresh} highlightName={getSavedName()} />
              </TabsContent>

              {/* HELP — מורה פרטי בלבד (חומר העזר עבר לטאב השאלות) */}
              <TabsContent value="help" className="pt-6">
                <AiTutor subject={subject.slug} subjectName={subjName} grade={grade} level={subject.level} />
              </TabsContent>
            </Tabs>
            </>
            )}
          </>
        )}
      </main>
      </div>
    </div>
  )
}

/** כותרת מקצוע מצוירת: אי (ילדים), סטודיו (סטודנטים) או צבע המקצוע. */
function SubjectBanner({ subject, name, sub, kid, children }: { subject: Subject; name: string; sub: string; kid?: boolean; children?: React.ReactNode }) {
  const art = SUBJECT_ART[subject.slug]
  const studio = subject.level === 'student'
  const img = art ? art.island : studio ? 'bg_student_land' as const : null
  return (
    <div className="rise relative mb-8 overflow-hidden rounded-[2rem] shadow-[0_6px_0_var(--border),0_24px_50px_-28px_rgb(29_43_83/0.6)]"
      style={{ background: img ? undefined : `linear-gradient(135deg, ${subject.color}, var(--sea))` }}>
      {img && <Art name={img} fallback="" drop={false} priority className="absolute inset-0 h-full w-full object-cover" />}
      <div aria-hidden className={`absolute inset-0 ${studio ? 'bg-[linear-gradient(270deg,rgb(15_30_54/0.95)_10%,rgb(15_30_54/0.55)_70%,rgb(15_30_54/0.2))]' : 'bg-[linear-gradient(270deg,rgb(255_248_236/0.88)_8%,rgb(255_248_236/0.35)_50%,transparent_80%)]'}`} />
      <div className={`relative flex flex-wrap items-center gap-4 p-6 ${kid ? 'min-h-56 md:min-h-64' : 'min-h-40'}`}>
        {art && <Art name={art.icon} fallback={art.emoji} className="bob h-20 w-20 shrink-0 md:h-24 md:w-24" />}
        <div className="min-w-0">
          <h1 className={`font-display font-bold leading-tight ${kid ? 'text-4xl md:text-5xl' : 'text-3xl md:text-4xl'}`} style={studio ? undefined : { color: 'var(--ink)' }}>{name}</h1>
          <p className={studio ? 'text-[var(--draft)]/80' : 'font-semibold text-[var(--ink)]/75'}>{sub}</p>
        </div>
        {children && <div className="sm:mr-auto">{children}</div>}
      </div>
    </div>
  )
}
