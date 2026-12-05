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

  return (
    <header className="st-header">
      {homeHref && (step === 'team' || step === 'compare') ? (
        <a className="st-identity st-identity-link" href={homeHref} aria-label="Jammie Brand Studio home">
          <span className="st-wordmark">
            jammie<span>.</span>
          </span>
          <span className="st-identity-label">brand studio</span>
        </a>
      ) : (
        <button
          type="button"
          className="st-identity st-identity-link"
          onClick={onGoHome}
          aria-label="Jammie Brand Studio home"
        >
          <span className="st-wordmark">
            jammie<span>.</span>
          </span>
          <span className="st-identity-label">brand studio</span>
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
