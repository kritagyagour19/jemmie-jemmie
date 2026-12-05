import { useEffect, useState } from 'react'
import { resolveJammieUrl } from './studioModel.ts'

export type StudioStep = 'intake' | 'mutate' | 'editor' | 'team' | 'compare'

const creatorSteps: Array<{ id: 'intake' | 'mutate' | 'editor'; label: string }> = [
  { id: 'intake', label: 'brand' },
  { id: 'mutate', label: 'mutate' },
  { id: 'editor', label: 'ad & share' },
]

export function StudioHeader({
  step,
  homeHref,
  onGoHome,
}: {
  step: StudioStep
  homeHref?: string
  onGoHome: () => void
}) {
  const activeIndex = creatorSteps.findIndex((item) => item.id === step)

  const identityContent = (
    <>
      <img
        className="st-logo-mark"
        src="/jammie-logo.png"
        alt=""
        width={40}
        height={40}
      />
      <span className="st-wordmark">
        jammie<span>.</span>
      </span>
    </>
  )

  return (
    <header className="st-header">
      {homeHref && (step === 'team' || step === 'compare') ? (
        <a className="st-identity st-identity-link" href={homeHref} aria-label="Jammie Brand Studio home">
          {identityContent}
        </a>
      ) : (
        <button
          type="button"
          className="st-identity st-identity-link"
          onClick={onGoHome}
          aria-label="Jammie Brand Studio home"
        >
          {identityContent}
        </button>
      )}
      {step === 'team' || step === 'compare' ? (
        <span className="st-mode-pill">
          <span className="st-signal" aria-hidden="true" />
          {step === 'team' ? 'team challenge' : 'ai vs. team'}
        </span>
      ) : (
        <ol className="st-steps" aria-label="Studio progress">
          {creatorSteps.map((item, idx) => (
            <li
              key={item.id}
              className={idx <= activeIndex ? 'is-done' : ''}
              aria-current={item.id === step ? 'step' : undefined}
            >
              <span className="st-step-dot" aria-hidden="true" />
              <span>{item.label}</span>
            </li>
          ))}
        </ol>
      )}
    </header>
  )
}

/** Persistent waitlist strip that sits under the header and sticks while scrolling. */
export function WaitlistBar({
  referralUrl,
  onJammieClick,
}: {
  referralUrl: string | null
  onJammieClick?: () => void
}) {
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onScroll = () => setStuck(window.scrollY > 70)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <aside
      className={stuck ? 'st-waitlist-bar is-stuck' : 'st-waitlist-bar'}
      aria-label="Jammie waitlist"
    >
      <div className="st-waitlist-copy">
        <span className="st-jammie-dot" aria-hidden="true" />
        <p className="st-waitlist-text">
          <strong>Jammie AI waitlist</strong>
          <span className="st-waitlist-sub"> · daily ad drafts built from your store &amp; rivals</span>
        </p>
      </div>
      <a
        className="st-btn st-btn-cherry st-waitlist-btn"
        href={resolveJammieUrl(referralUrl)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onJammieClick?.()}
      >
        <span>Join waitlist</span>
        <span aria-hidden="true" className="st-arrow">↗</span>
      </a>
    </aside>
  )
}
