import type { ReactNode, Ref } from 'react'
import { Clock, ExternalLink, Loader2, MessageCircle, MonitorPlay, Play, Smartphone } from 'lucide-react'
import { Reveal, Section, SectionHeading } from '@/components/public'
import type { Lang } from '@/i18n'
import { cn } from '@/lib/utils'

export type VideoKind = 'full' | 'short'

/** What is playing now. `run` goes up on every press, so the same part can be replayed. */
export interface Clip {
  kind: VideoKind
  start: number
  run: number
}

interface Demo {
  id: string
  length: string
  poster: string
}

/**
 * The demo videos on YouTube. To change one, upload it and put its id here;
 * the pictures are in `public/guide`.
 */
const DEMOS: Record<Lang, Record<VideoKind, Demo>> = {
  gu: {
    full: { id: 'f1UeSCKUCnk', length: '2:20', poster: '/demo-videos/demo-full-gu.webp' },
    short: { id: 'g9kRgm2wPQ0', length: '0:30', poster: '/demo-videos/demo-short-gu.webp' },
  },
  en: {
    full: { id: 'x9y8dZlAICU', length: '2:17', poster: '/demo-videos/demo-full-en.webp' },
    short: { id: 'jsloJMPZ0YM', length: '0:30', poster: '/demo-videos/demo-short-en.webp' },
  },
}

/** Where each topic starts in the full video, in seconds. */
const PARTS: { title: string; at: Record<Lang, number> }[] = [
  { title: 'Create your free account', at: { gu: 11, en: 9 } },
  { title: 'See your dashboard', at: { gu: 28, en: 26 } },
  { title: 'Add a customer', at: { gu: 41, en: 39 } },
  { title: 'Create a job card', at: { gu: 50, en: 47 } },
  { title: 'Payment and WhatsApp receipt', at: { gu: 81, en: 79 } },
  { title: 'Spare parts stock', at: { gu: 99, en: 96 } },
  { title: 'Garage expenses', at: { gu: 107, en: 103 } },
  { title: 'See your real profit', at: { gu: 113, en: 111 } },
]

const LANGUAGES: { lang: Lang; label: string }[] = [
  { lang: 'gu', label: 'ગુજરાતી' },
  { lang: 'en', label: 'English' },
]

/** Sent in the language of the video, whatever language the page is in. */
const SHARE_TEXT: Record<Lang, string> = {
  gu: 'GaragePilot ડેમો વીડિયો — આખું ગેરેજ મોબાઈલથી કેવી રીતે ચલાવવું તે જુઓ:',
  en: 'GaragePilot demo video — see how to run your whole garage from your phone:',
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const pageLink = (kind: VideoKind, id: string) =>
  kind === 'short' ? `https://youtube.com/shorts/${id}` : `https://youtu.be/${id}`

/**
 * The real screen recordings, above the drawn lessons. Only a picture is
 * loaded until someone presses play, so YouTube costs the page nothing.
 */
export function GuideVideos({
  lang,
  onLangChange,
  clip,
  onPlay,
  playerRef,
}: {
  lang: Lang
  onLangChange: (lang: Lang) => void
  clip: Clip | null
  onPlay: (kind: VideoKind, start?: number) => void
  /** The full video's frame, for scrolling to it. */
  playerRef?: Ref<HTMLDivElement>
}) {
  const { full, short } = DEMOS[lang]
  const fullClip = clip?.kind === 'full' ? clip : null
  const shortClip = clip?.kind === 'short' ? clip : null
  const playingPart = fullClip ? PARTS.findIndex((part) => part.at[lang] === fullClip.start) : -1

  return (
    <Section id="videos" labelledBy="videos-title">
      <div>
        <SectionHeading
          id="videos-title"
          eyebrow="Video demo"
          title="See the real app"
          highlight="in 2 minutes"
          lead="Choose your language and press play. Every step is shown on screen and explained by voice."
        />

        <div className="mt-6 flex justify-center">
          <div
            role="group"
            aria-label="Video language"
            className="grid w-full max-w-xs grid-cols-2 rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200"
          >
            {LANGUAGES.map((option) => (
              <button
                key={option.lang}
                type="button"
                lang={option.lang}
                aria-pressed={lang === option.lang}
                onClick={() => onLangChange(option.lang)}
                className={cn(
                  'h-11 rounded-lg text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                  lang === option.lang
                    ? 'bg-primary-600 text-white shadow-md shadow-primary-600/25'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
          {/* -------------------------------------------------- full video */}
          <Reveal className="min-w-0">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-primary-950/5">
              <div ref={playerRef} className="aspect-video bg-primary-950">
                <Player
                  demo={full}
                  clip={fullClip}
                  lang={lang}
                  label="Play the full demo video"
                  title="GaragePilot full demo video"
                  onPlay={() => onPlay('full')}
                />
              </div>
              <div className="p-4 sm:p-5">
                <VideoTitle
                  icon={<MonitorPlay className="h-5 w-5" />}
                  title="Full demo"
                  text="From creating your account to seeing your profit."
                />
                <VideoLinks kind="full" id={full.id} lang={lang} />
              </div>
            </div>
          </Reveal>

          {/* ------------------------------------------------- short video */}
          <Reveal delay={120} className="min-w-0">
            <div
              className={cn(
                'flex overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-primary-950/5 lg:flex-col',
                shortClip && 'flex-col',
              )}
            >
              <div
                className={cn(
                  'aspect-[9/16] shrink-0 bg-primary-950 lg:w-full',
                  shortClip ? 'mx-auto w-full max-w-[20rem] lg:max-w-none' : 'w-32 sm:w-40',
                )}
              >
                <Player
                  demo={short}
                  clip={shortClip}
                  lang={lang}
                  label="Play the short video"
                  title="GaragePilot short video: make a job card"
                  onPlay={() => onPlay('short')}
                  small
                />
              </div>
              <div className="min-w-0 flex-1 self-center p-4 lg:self-auto">
                <VideoTitle
                  icon={<Smartphone className="h-5 w-5" />}
                  title="In a hurry?"
                  text="Make a job card on your phone in half a minute."
                />
                <VideoLinks kind="short" id={short.id} lang={lang} />
              </div>
            </div>
          </Reveal>
        </div>

        {/* ------------------------------------------------ jump to a part */}
        <h3 className="mt-8 text-base font-extrabold text-primary-950">What do you want to see?</h3>
        <p className="mt-1 text-sm text-slate-600">Tap a topic and the full demo starts from there.</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {PARTS.map((part, index) => {
            const active = index === playingPart
            return (
              <li key={part.title}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPlay('full', part.at[lang])}
                  className={cn(
                    'group flex h-full min-h-[3.25rem] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                    active
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-slate-200 bg-white hover:border-primary-300 hover:bg-primary-50/50',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors',
                      active
                        ? 'bg-primary-600 text-white'
                        : 'bg-primary-50 text-primary-600 group-hover:bg-primary-600 group-hover:text-white',
                    )}
                  >
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-800">{part.title}</span>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-slate-500">{clock(part.at[lang])}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}

/** The picture with a play button, swapped for the YouTube player once pressed. */
function Player({
  demo,
  clip,
  lang,
  label,
  title,
  onPlay,
  small,
}: {
  demo: Demo
  clip: Clip | null
  lang: Lang
  label: string
  title: string
  onPlay: () => void
  small?: boolean
}) {
  if (clip) {
    const query = new URLSearchParams({ autoplay: '1', rel: '0', playsinline: '1', hl: lang })
    if (clip.start) query.set('start', String(clip.start))
    return (
      <div className="relative h-full w-full">
        {/* Stays in view until YouTube draws over it, which takes a moment on a slow line. */}
        <img src={demo.poster} alt="" className="h-full w-full object-cover" />
        <span className="absolute inset-0 flex items-center justify-center bg-primary-950/60">
          <Loader2 className="h-10 w-10 animate-spin text-white" />
        </span>
        <iframe
          key={`${demo.id}-${clip.run}`}
          src={`https://www.youtube-nocookie.com/embed/${demo.id}?${query}`}
          title={title}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture; web-share"
          // YouTube refuses to play when it cannot see which site is asking.
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={label}
      className="group relative block h-full w-full focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-accent-400"
    >
      <img
        src={demo.poster}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
      />
      <span className="absolute inset-0 bg-primary-950/10 transition-colors group-hover:bg-primary-950/25" />
      <span
        className={cn(
          'absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-600 shadow-2xl ring-4 ring-white/40 transition-transform group-hover:scale-110 motion-reduce:transition-none',
          // Beside the words on the wide picture, not over them.
          small ? 'left-1/2 h-12 w-12 lg:h-16 lg:w-16' : 'left-[70%] h-14 w-14 sm:h-20 sm:w-20',
        )}
      >
        <Play className={cn('ml-1 fill-current', small ? 'h-5 w-5 lg:h-7 lg:w-7' : 'h-6 w-6 sm:h-9 sm:w-9')} />
      </span>
      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-2 py-1 text-xs font-semibold tabular-nums text-white">
        <Clock className="h-3 w-3" /> {demo.length}
      </span>
    </button>
  )
}

function VideoTitle({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600 sm:flex lg:hidden xl:flex">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-base font-extrabold text-primary-950">{title}</h3>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{text}</p>
      </div>
    </div>
  )
}

function VideoLinks({ kind, id, lang }: { kind: VideoKind; id: string; lang: Lang }) {
  const link = pageLink(kind, id)
  const style =
    'inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
  return (
    <div className="mt-3 flex flex-wrap gap-1">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT[lang]} ${link}`)}`}
        target="_blank"
        rel="noreferrer"
        className={cn(style, 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100')}
      >
        <MessageCircle className="h-4 w-4" /> Share video
      </a>
      <a href={link} target="_blank" rel="noreferrer" className={cn(style, 'text-slate-600 hover:bg-slate-100')}>
        <ExternalLink className="h-4 w-4" /> YouTube
      </a>
    </div>
  )
}
