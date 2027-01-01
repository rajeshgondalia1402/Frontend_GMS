import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  ListVideo,
  MessageCircle,
  Pause,
  Play,
  ReceiptIndianRupee,
  RotateCcw,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { Button, useToast } from '@/components/ui'
import { getLang, t, type Lang } from '@/i18n'
import { CtaBand, FaqList, PageHero, Reveal, Section, SectionHeading, type FaqItem } from '@/components/public'
import { PhoneFrame } from '@/components/guide/GuideMock'
import { GuideVideos, type Clip, type VideoKind } from '@/components/guide/GuideVideos'
import { GUIDE_CHAPTERS, GUIDE_STEP_MS } from '@/components/guide/guideChapters'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useTrialDays } from '@/hooks/useTrialDays'
import { trialName } from '@/lib/trial'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------ helpers */

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** Long enough to read the caption — or to hear it read out. */
function stepDuration(ms: number | undefined, say: string, speaking: boolean) {
  const base = ms ?? GUIDE_STEP_MS
  if (!speaking) return base
  return Math.max(base, say.split(/\s+/).length * 420 + 1500)
}

const wasReloaded = () =>
  (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload'

function guideUrl(chapterId?: string) {
  const url = new URL('/guide', window.location.origin)
  if (chapterId) url.searchParams.set('c', chapterId)
  return url.toString()
}

/* -------------------------------------------------------------- content */

const BENEFITS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ClipboardCheck,
    title: 'No more paper register',
    text: 'Every customer, vehicle and job card is saved. Search by name, mobile or number plate in a second.',
  },
  {
    icon: Wallet,
    title: 'Know who still has to pay',
    text: 'Unpaid and part-paid job cards are marked clearly, so no money is forgotten.',
  },
  {
    icon: MessageCircle,
    title: 'Receipts on WhatsApp',
    text: 'The customer gets the payment receipt on WhatsApp — it looks professional and saves paper.',
  },
  {
    icon: BarChart3,
    title: 'Earnings in one tap',
    text: 'See this month’s revenue and download it as Excel or a PDF with your garage name.',
  },
  {
    icon: TrendingUp,
    title: 'See your real profit',
    text: 'Note what the garage spends — rent, parts, electricity, tea. The dashboard shows what is left after costs and salaries.',
  },
  {
    icon: Boxes,
    title: 'Know what is on the shelf',
    text: 'Parts on a job card come out of stock by themselves, and you are told before a part runs out.',
  },
  {
    icon: Smartphone,
    title: 'Works on your phone',
    text: 'Use it at the counter on your mobile, or on a computer in the office — same account.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe and private',
    text: 'Your account is verified with your mobile number. Only you can see your garage data.',
  },
]

/** The newest features, each with the lesson that shows it. */
const NEW_FEATURES: {
  id: string
  icon: LucideIcon
  tile: string
  title: string
  text: string
  points: string[]
}[] = [
  {
    id: 'expenses',
    icon: ReceiptIndianRupee,
    tile: 'bg-rose-50 text-rose-600',
    title: 'Garage expenses & profit',
    text: 'Note every rupee the garage spends and see what you really made — not just what came in.',
    points: [
      'Tap what it was for, type the amount — saved',
      'Salaries counted in from Manage Salary',
      'Profit for 7 days, 30 days, 3 months, 6 months or a year',
    ],
  },
  {
    id: 'stock',
    icon: Boxes,
    tile: 'bg-sky-50 text-sky-600',
    title: 'Spare parts stock',
    text: 'Keep your parts with their stock. Job cards take parts out by themselves, and you see which part went to which car.',
    points: [
      'Pick a part on the job card — stock goes down',
      'Add Stock also saves the purchase as an expense',
      'Parts running low shown on the dashboard',
    ],
  },
]

const faqFor = (trialDays: number): FaqItem[] => [
  {
    question: 'Do I need to pay to start?',
    answer: `No. Every new garage gets a ${trialName(trialDays)}. No card or payment is needed to register.`,
  },
  {
    question: 'Can I use it on my mobile?',
    answer: 'Yes. GaragePilot works in the browser of any smartphone, tablet or computer. Nothing to install.',
  },
  {
    question: 'What if the customer has no vehicle with them today?',
    answer: 'Tap “Save only” while adding the customer. You can add the vehicle any time from their page.',
  },
  {
    question: 'The customer paid only half. What do I do?',
    answer:
      'Tap Collect, choose Half (or type the amount) and tap Receive. The job card shows Partial Paid until the rest is paid.',
  },
  {
    question: 'Where do I note rent, electricity or tea expenses?',
    answer:
      'Open Garage Expenses and tap Add. Tap what it was for, type the amount and save. Staff salaries are counted from Manage Salary by themselves, so do not add them twice.',
  },
  {
    question: 'Do I have to keep spare parts stock?',
    answer:
      'No, it is optional. If you add your parts under Spare Parts, picking one on a job card takes it out of stock. You can still type any item or labour on a job card without stock.',
  },
  {
    question: 'I bought new parts. Do I add an expense too?',
    answer:
      'No need. Tap Add Stock on the part and keep “Also add to Garage Expenses” ticked — the stock goes up and the purchase is saved as a Spare Parts expense in one go.',
  },
  {
    question: 'I forgot my password.',
    answer: (
      <>
        Tap <b>Forgot Password?</b> on the{' '}
        <Link to="/login" className="font-semibold text-primary-600 underline">
          login page
        </Link>
        , verify your mobile number and set a new password.
      </>
    ),
  },
  {
    question: 'Who do I call for help?',
    answer: (
      <>
        Our team is happy to help — see the{' '}
        <Link to="/contact" className="font-semibold text-primary-600 underline">
          Contact Us
        </Link>{' '}
        page for phone, WhatsApp and email.
      </>
    ),
  },
]

/* ---------------------------------------------------------------- page */

/**
 * The public "how to use" page — an animated, step-by-step tour of the app
 * that an admin can send to a new garage owner. Each chapter is a short
 * clip played on a drawn phone, with a plain caption under it, and it can be
 * read out loud. `/guide?c=payment` opens straight at one chapter.
 */
export function Guide() {
  const trialDays = useTrialDays()

  usePageMeta({
    title: 'How to use GaragePilot — step-by-step guide',
    description:
      'A short animated guide for garage owners: register, log in, add customers and vehicles, create job cards, collect payments, track garage expenses and profit, keep spare parts stock and download reports.',
  })

  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const startAt = Math.max(
    0,
    GUIDE_CHAPTERS.findIndex((c) => c.id === params.get('c')),
  )

  const [chapter, setChapter] = useState(startAt)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  /** Bumped to replay the current clip from its start. */
  const [run, setRun] = useState(0)
  const [watched, setWatched] = useState<Set<string>>(() => new Set())
  /** The whole tour runs on by itself; one picked lesson stops at its end. */
  const [tour, setTour] = useState(false)
  /** The open lesson has just played to its end. */
  const [finished, setFinished] = useState(false)
  const playerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const finishedRef = useRef<HTMLDivElement>(null)
  const lessonsRef = useRef<HTMLElement>(null)

  /** The demo video follows the page's language until the visitor picks one. */
  const [videoLang, setVideoLang] = useState<Lang>(getLang)
  const [clip, setClip] = useState<Clip | null>(null)
  const videoRef = useRef<HTMLDivElement>(null)

  const current = GUIDE_CHAPTERS[chapter]
  const currentStep = current.steps[step]
  const duration = stepDuration(currentStep.ms, currentStep.say, speaking)
  const nextLesson = GUIDE_CHAPTERS[chapter + 1]
  const isLast = chapter === GUIDE_CHAPTERS.length - 1 && step === current.steps.length - 1

  const goTo = useCallback((c: number, s = 0) => {
    setChapter(c)
    setStep(s)
    setFinished(false)
    setRun((r) => r + 1)
  }, [])

  const next = useCallback(() => {
    if (step < current.steps.length - 1) {
      goTo(chapter, step + 1)
      return
    }
    setWatched((w) => new Set(w).add(current.id))
    // Someone who came for one answer gets it and stops there — unless they
    // started the whole tour, or asked for the next lesson themselves.
    if (chapter < GUIDE_CHAPTERS.length - 1 && (tour || !playing)) goTo(chapter + 1, 0)
    else {
      setPlaying(false)
      setFinished(true)
    }
  }, [chapter, current, goTo, playing, step, tour])

  const playLesson = (i: number) => {
    setTour(false)
    goTo(i, 0)
    setPlaying(true)
    // On a phone, bring the clip and its buttons onto one screen.
    if (window.innerWidth < 768) stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const prev = () => {
    if (step > 0) goTo(chapter, step - 1)
    else if (chapter > 0) goTo(chapter - 1, GUIDE_CHAPTERS[chapter - 1].steps.length - 1)
    else goTo(0, 0)
  }

  // On a phone the lessons are a sideways strip — keep the open one in view
  // (sideways only, so the page itself never jumps).
  useEffect(() => {
    const strip = lessonsRef.current
    const item = strip?.querySelectorAll('li')[chapter]
    if (!strip || !item || strip.scrollWidth <= strip.clientWidth) return
    strip.scrollTo({ left: item.offsetLeft - 16, behavior: 'smooth' })
  }, [chapter])

  // A short phone may have the "what next" card below its edge.
  useEffect(() => {
    if (finished) finishedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [finished])

  // Auto-advance while playing.
  useEffect(() => {
    if (!playing) return
    const t = window.setTimeout(next, duration)
    return () => window.clearTimeout(t)
  }, [playing, duration, next, run])

  // Keep the link in the address bar pointing at the open chapter.
  useEffect(() => {
    if (params.get('c') === current.id) return
    const p = new URLSearchParams(params)
    p.set('c', current.id)
    setParams(p, { replace: true, preventScrollReset: true })
  }, [current.id, params, setParams])

  // Read the caption out loud.
  useEffect(() => {
    if (!canSpeak()) return
    window.speechSynthesis.cancel()
    if (!speaking) return
    // Read in Gujarati only where the device has a Gujarati voice.
    const voice =
      getLang() === 'gu'
        ? window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith('gu'))
        : undefined
    const u = new SpeechSynthesisUtterance(voice ? t(currentStep.say) : currentStep.say)
    if (voice) u.voice = voice
    u.lang = voice ? voice.lang : 'en-IN'
    u.rate = 0.95
    window.speechSynthesis.speak(u)
  }, [speaking, currentStep, run])

  useEffect(() => () => {
    if (canSpeak()) window.speechSynthesis.cancel()
  }, [])

  // The video and the lessons never play over each other.
  useEffect(() => {
    if (playing || speaking) setClip(null)
  }, [playing, speaking])

  const playVideo = (kind: VideoKind, start = 0) => {
    setPlaying(false)
    setSpeaking(false)
    setClip((c) => ({ kind, start, run: (c?.run ?? 0) + 1 }))
    // A topic button can be well below the player on a phone.
    if (kind === 'full') videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const changeVideoLang = (lang: Lang) => {
    if (lang === videoLang) return
    setVideoLang(lang)
    // Carry on in the new language, from the beginning.
    setClip((c) => c && { ...c, start: 0, run: c.run + 1 })
  }

  // A link to one lesson (`/guide?c=payment`) opens at that lesson, past the
  // videos. Reloading the page, e.g. to change its language, stays at the top.
  const { key: locationKey } = useLocation()
  const openAtLesson = useRef(startAt > 0 && !(locationKey === 'default' && wasReloaded()))
  useEffect(() => {
    if (!openAtLesson.current) return
    const timer = window.setTimeout(() => {
      openAtLesson.current = false
      playerRef.current?.scrollIntoView({ block: 'start' })
    }, 100)
    return () => window.clearTimeout(timer)
  }, [])

  const scrollToPlayer = () => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const watchTour = () => {
    setTour(true)
    goTo(0, 0)
    setPlaying(true)
    scrollToPlayer()
  }

  const watchLesson = (id: string) => {
    playLesson(GUIDE_CHAPTERS.findIndex((c) => c.id === id))
    if (window.innerWidth >= 768) scrollToPlayer()
  }

  const share = async () => {
    const url = guideUrl()
    const text = t('GaragePilot — watch this short guide to start using your garage app')
    if (navigator.share) {
      try {
        await navigator.share({ title: 'GaragePilot guide', text, url })
        return
      } catch {
        /* closed the share sheet — fall back to copying */
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      toast('Guide link copied', 'success')
    } catch {
      toast(url, 'info')
    }
  }

  const copyChapter = async () => {
    try {
      await navigator.clipboard.writeText(guideUrl(current.id))
      toast(`Link to “${current.title}” copied`, 'success')
    } catch {
      toast(guideUrl(current.id), 'info')
    }
  }

  const whatsappHref = useMemo(
    () =>
      `https://wa.me/?text=${encodeURIComponent(
        `GaragePilot — watch this short guide to start using your garage app: ${typeof window === 'undefined' ? '' : guideUrl()}`,
      )}`,
    [],
  )

  const Icon = current.icon

  return (
    <>
      <PageHero
        id="guide-title"
        eyebrow="Step-by-step guide"
        title="How to use"
        highlight="GaragePilot"
        lead="Watch short animated clips that show every step — from creating your account to collecting payment, noting expenses and keeping your spare parts stock. No training needed."
      >
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" variant="accent" leftIcon={<Play className="h-5 w-5" />} onClick={() => playVideo('full')}>
            Watch the demo video
          </Button>
          <button
            type="button"
            onClick={watchTour}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
          >
            <ListVideo className="h-5 w-5" /> Step-by-step lessons
          </button>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
          >
            <MessageCircle className="h-5 w-5" /> Share on WhatsApp
          </a>
        </div>
        <p className="mt-4 text-sm text-blue-100/70">
          {GUIDE_CHAPTERS.length} short lessons · about {Math.round(
            GUIDE_CHAPTERS.reduce((t, c) => t + c.steps.reduce((s, st) => s + (st.ms ?? GUIDE_STEP_MS), 0), 0) / 60000,
          )}{' '}
          minutes
        </p>
      </PageHero>

      <GuideVideos
        lang={videoLang}
        onLangChange={changeVideoLang}
        clip={clip}
        onPlay={playVideo}
        playerRef={videoRef}
      />

      {/* ------------------------------------------------------- the player */}
      <Section id="tour" tone="tinted" labelledBy="tour-title">
        <div ref={playerRef} className="scroll-mt-24">
          <SectionHeading
            id="tour-title"
            eyebrow="Help for daily use"
            title="Stuck on one step? Find it here"
            lead="Already using GaragePilot? Pick a topic and see it step by step."
          />

          {/* Lessons — chips on a phone, a list on a computer. */}
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[17rem_1fr]">
            <nav ref={lessonsRef} aria-label="Lessons" className="relative -mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
              <ol className="flex gap-2 lg:flex-col">
                {GUIDE_CHAPTERS.map((c, i) => {
                  const active = i === chapter
                  const done = watched.has(c.id)
                  const CIcon = c.icon
                  return (
                    <li key={c.id} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => playLesson(i)}
                        aria-current={active ? 'step' : undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400',
                          active
                            ? 'border-primary-600 bg-primary-600 text-white shadow-lg shadow-primary-600/20'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300 hover:bg-primary-50/50',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold',
                            active ? 'bg-white/20' : done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600',
                          )}
                        >
                          {done && !active ? <CheckCircle2 className="h-4 w-4" /> : <CIcon className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0">
                          <span
                            className={cn(
                              'flex items-center gap-1.5 text-[11px] font-semibold',
                              active ? 'text-blue-100' : 'text-slate-400',
                            )}
                          >
                            Lesson {i + 1}
                            {c.isNew && (
                              <span
                                className={cn(
                                  'rounded-full px-1.5 py-px text-[9px] font-bold uppercase tracking-wide',
                                  active ? 'bg-white/25 text-white' : 'bg-accent-100 text-accent-700',
                                )}
                              >
                                New
                              </span>
                            )}
                          </span>
                          <span className="block whitespace-nowrap text-sm font-bold lg:whitespace-normal">{c.title}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </nav>

            <div ref={stageRef} className="grid min-w-0 grid-cols-[minmax(0,1fr)] scroll-mt-28 gap-x-8 gap-y-3 rounded-3xl border border-slate-200 bg-gradient-to-b from-slate-50 to-primary-50/40 p-4 sm:p-6 md:grid-cols-[minmax(0,320px)_1fr] md:grid-rows-[auto_1fr]">
              {/* What to do — above the phone on a small screen, so both are seen together */}
              <div className="min-w-0 md:col-start-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-accent-600">
                  <Icon className="h-4 w-4 shrink-0" />
                  Lesson {chapter + 1} · {current.title}
                </div>
                <p className="mt-1 hidden text-sm text-slate-500 md:block">{current.blurb}</p>
                <div key={`cap-${chapter}-${step}`} className="g-in mt-2 min-h-[4.5rem] md:mt-5">
                  <p className="text-xs font-semibold text-slate-500">
                    Step {step + 1} of {current.steps.length}
                  </p>
                  <h3 className="mt-0.5 text-lg font-extrabold leading-snug text-primary-950 sm:text-2xl">
                    {currentStep.title}
                  </h3>
                </div>
              </div>

              {/* The clip */}
              <div className="md:col-start-1 md:row-span-2 md:row-start-1">
                <PhoneFrame>
                  <div key={`${chapter}-${step}-${run}`} className="h-full">
                    {currentStep.screen()}
                  </div>
                </PhoneFrame>
                <div className="mx-auto mt-4 h-1.5 max-w-[320px] overflow-hidden rounded-full bg-slate-200">
                  <div
                    key={`bar-${chapter}-${step}-${run}-${playing}`}
                    className={cn('h-full rounded-full bg-accent-500', playing ? 'g-bar' : 'w-full scale-x-0')}
                    style={{ '--g-duration': `${duration}ms` } as CSSProperties}
                  />
                </div>
              </div>

              {/* The controls, the words and the steps */}
              <div className="flex min-w-0 flex-col gap-4 md:col-start-2">
                {finished ? (
                  <div ref={finishedRef} className="g-in scroll-mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" role="status">
                    <p className="flex items-center gap-2 font-bold text-emerald-900">
                      <CheckCircle2 className="h-5 w-5 shrink-0" /> Lesson finished
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {nextLesson && (
                        <Button className="h-auto min-h-[2.75rem] max-w-full whitespace-normal py-2 text-left" onClick={() => playLesson(chapter + 1)} rightIcon={<ArrowRight className="h-4 w-4 shrink-0" />}>
                          Next: {nextLesson.title}
                        </Button>
                      )}
                      <Button variant="outline" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => playLesson(chapter)}>
                        Watch again
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-[auto_1fr_auto] gap-2">
                    <Button variant="outline" onClick={prev} aria-label="Previous step" disabled={chapter === 0 && step === 0}>
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <Button
                      onClick={() => {
                        // Resuming replays the clip, so the picture and the
                        // progress bar start together again.
                        if (!playing) setRun((r) => r + 1)
                        setPlaying(!playing)
                      }}
                      leftIcon={playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                    >
                      {playing ? 'Pause' : 'Play'}
                    </Button>
                    <Button variant="outline" onClick={next} aria-label="Next step" disabled={isLast}>
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </div>
                )}

                <p className="text-base leading-relaxed text-slate-700">{currentStep.say}</p>

                {/* Every step by name — tap the one you are stuck on. */}
                <ol aria-label="Steps in this lesson" className="space-y-1">
                  {current.steps.map((s, i) => (
                    <li key={s.title}>
                      <button
                        type="button"
                        onClick={() => goTo(chapter, i)}
                        aria-current={i === step ? 'step' : undefined}
                        className={cn(
                          'flex min-h-[44px] w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400',
                          i === step ? 'bg-white font-bold text-primary-900 shadow-sm ring-1 ring-primary-200' : 'text-slate-600 hover:bg-white/70',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                            i === step ? 'bg-primary-600 text-white' : i < step ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600',
                          )}
                        >
                          {i + 1}
                        </span>
                        {s.title}
                      </button>
                    </li>
                  ))}
                </ol>

                <div className="flex flex-wrap gap-2 md:mt-auto">
                  <Link
                    to={current.to}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary-200 bg-white px-3 text-sm font-semibold text-primary-700 hover:bg-primary-50"
                  >
                    Try it now in the app <ArrowRight className="h-4 w-4" />
                  </Link>
                  {canSpeak() && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-pressed={speaking}
                      leftIcon={speaking ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                      onClick={() => setSpeaking((s) => !s)}
                    >
                      {speaking ? 'Reading aloud' : 'Read aloud'}
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" leftIcon={<Copy className="h-4 w-4" />} onClick={copyChapter}>
                    Copy lesson link
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* --------------------------------------------------- new in the app */}
      <Section tone="tinted" labelledBy="new-title">
        <SectionHeading
          id="new-title"
          eyebrow="New in GaragePilot"
          title="Expenses and spare parts,"
          highlight="now in the app"
          lead="Two new lessons for the two newest features. Tap Watch to play one."
        />
        <div className="mx-auto mt-10 grid max-w-5xl gap-5 md:grid-cols-2">
          {NEW_FEATURES.map((f, i) => (
            <Reveal key={f.id} delay={i * 120} className="h-full">
              <div className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="flex items-start justify-between gap-3">
                  <span className={cn('flex h-12 w-12 items-center justify-center rounded-2xl', f.tile)}>
                    <f.icon className="h-6 w-6" />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-accent-700">
                    <Sparkles className="h-3 w-3" /> New
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-primary-950">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.text}</p>
                <ul className="mt-4 space-y-2">
                  {f.points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      {point}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-6">
                  <Button
                    fullWidth
                    leftIcon={<Play className="h-4 w-4" />}
                    onClick={() => watchLesson(f.id)}
                  >
                    Watch the lesson
                  </Button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* ----------------------------------------------------- the benefits */}
      <Section labelledBy="benefits-title">
        <SectionHeading
          id="benefits-title"
          eyebrow="Why garages use it"
          title="What GaragePilot does"
          highlight="for you"
          lead="Less writing, fewer phone calls, and you always know where your money is."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={i * 80}>
              <div className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <b.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-primary-950">{b.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{b.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* --------------------------------------------------- the day, short */}
      <Section tone="tinted" labelledBy="daily-title">
        <SectionHeading
          id="daily-title"
          eyebrow="Remember this"
          title="Your daily work in 4 steps"
          lead="When a vehicle comes in, this is all you do."
        />
        <ol className="mx-auto mt-10 grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Add customer', 'Name and mobile number', 'customer'],
            ['Add vehicle', 'Number plate and work needed', 'vehicle'],
            ['Create job card', 'Jobs and prices — total adds itself', 'jobcard'],
            ['Collect payment', 'Tap Collect, then Receive', 'payment'],
          ].map(([title, text, id], i) => (
            <Reveal key={id} as="li" delay={i * 100}>
              <button
                type="button"
                onClick={() => watchLesson(id)}
                className="group h-full w-full rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-primary-300"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-500 text-sm font-extrabold text-white">
                  {i + 1}
                </span>
                <p className="mt-3 text-base font-bold text-primary-950">{title}</p>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
                <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 group-hover:underline">
                  <Play className="h-3.5 w-3.5" /> Watch
                </p>
              </button>
            </Reveal>
          ))}
        </ol>
      </Section>

      {/* ---------------------------------------------------------- answers */}
      <Section labelledBy="faq-title">
        <SectionHeading id="faq-title" eyebrow="Questions" title="Common questions" />
        <div className="mx-auto mt-8 max-w-3xl">
          <FaqList items={faqFor(trialDays)} />
        </div>
        <div className="mt-8 flex justify-center">
          <Button variant="outline" leftIcon={<Share2 className="h-4 w-4" />} onClick={share}>
            Share this guide
          </Button>
        </div>
      </Section>

      <CtaBand title="Ready? Start your free trial" />
    </>
  )
}
