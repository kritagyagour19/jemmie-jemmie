import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  studioDirections,
  traitKeys,
  type BrandProfile,
  type StudioDirection,
  type TraitKey,
} from '../contract.ts'
import { curatedBrands } from '../curatedBrands.ts'
import { compactTraitKeys, directionMeta, traitLabels } from './studioModel.ts'

function DirectionPreviewIcon({ direction }: { direction: StudioDirection }) {
  if (direction === 'premium') {
    return (
      <svg className="st-dir-svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle className="st-svg-ring-a" cx="13" cy="14" r="7.5" />
        <circle className="st-svg-ring-b" cx="19" cy="18" r="7.5" opacity=".72" />
      </svg>
    )
  }
  if (direction === 'new-audience') {
    return (
      <svg className="st-dir-svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <line x1="16" y1="16" x2="9" y2="9" />
        <line x1="16" y1="16" x2="23" y2="23" />
        <line x1="16" y1="16" x2="23" y2="10" opacity=".6" />
        <circle cx="16" cy="16" r="2.6" fill="currentColor" />
        <circle className="st-svg-node-a" cx="9" cy="9" r="2.4" />
        <circle className="st-svg-node-b" cx="23" cy="23" r="2.4" />
        <circle cx="23" cy="10" r="1.8" opacity=".65" />
      </svg>
    )
  }
  return (
    <svg className="st-dir-svg st-svg-spark" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <line x1="16" y1="5" x2="16" y2="10" />
      <line x1="16" y1="22" x2="16" y2="27" />
      <line x1="5" y1="16" x2="10" y2="16" />
      <line x1="22" y1="16" x2="27" y2="16" />
      <line x1="8.5" y1="8.5" x2="12" y2="12" opacity=".7" />
      <line x1="20" y1="20" x2="23.5" y2="23.5" opacity=".7" />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    </svg>
  )
}

export function MutationStage({
  brand,
  activeDirection,
  loading,
  error,
  onEditTrait,
  onSelectDirection,
  onCancel,
  onBack,
}: {
  brand: BrandProfile
  activeDirection: StudioDirection | null
  loading: boolean
  error: string
  onEditTrait: (key: TraitKey, value: string) => void
  onSelectDirection: (direction: StudioDirection) => void
  onCancel: () => void
  onBack: () => void
}) {
  const [queueIndex, setQueueIndex] = useState(0)
  const queueInputRef = useRef<HTMLInputElement>(null)

  const curated = brand.id ? curatedBrands[brand.id] : null
  const traitMap = new Map(brand.traits.map((trait) => [trait.key, trait]))
  const compactList = compactTraitKeys
    .map((key) => traitMap.get(key))
    .filter((item): item is NonNullable<typeof item> => Boolean(item && item.value.trim()))
  const allTraitRows = traitKeys.map(
    (key) => traitMap.get(key) ?? { key, value: '', basis: 'user' as const },
  )
  const currentTrait = queueIndex < allTraitRows.length ? allTraitRows[queueIndex] : null
  const nextTrait = queueIndex + 1 < allTraitRows.length ? allTraitRows[queueIndex + 1] : null
  const progressPercent = Math.round(
    (Math.min(queueIndex + (currentTrait ? 1 : 0), allTraitRows.length) / allTraitRows.length) * 100,
  )

  const directionChoices: Array<{
    direction: StudioDirection
    title: string
    summary: string
    isHero: boolean
  }> = curated
    ? [{ direction: curated.heroDirection, title: curated.hero.title, summary: curated.hero.summary, isHero: true }]
    : studioDirections.map((direction) => ({
        direction,
        title: directionMeta[direction].name,
        summary: directionMeta[direction].summary,
        isHero: false,
      }))

  useEffect(() => {
    setQueueIndex(0)
  }, [brand.name, brand.offer])

  function focusQueueInput() {
    requestAnimationFrame(() => {
      queueInputRef.current?.focus()
    })
  }

  function stepQueue(nextIndex: number) {
    setQueueIndex(Math.max(0, Math.min(allTraitRows.length, nextIndex)))
    if (nextIndex < allTraitRows.length) {
      focusQueueInput()
    }
  }

  function handleQueueSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    stepQueue(queueIndex + 1)
  }

  return (
    <section className="st-narrow" aria-labelledby="st-mutate-title">
      <button type="button" className="st-text-btn st-back" onClick={onBack} disabled={loading}>
        ← change brand
      </button>

      <div className="st-stage-head">
        <p className="st-eyebrow">
          <span className="st-signal" aria-hidden="true" />
          step 2 · hero concept flip
        </p>
        <h1 id="st-mutate-title" data-stage-title tabIndex={-1}>
          Flip the concept for <em>{brand.name}</em>.
        </h1>
        <p className="st-lead">{brand.offer}</p>
      </div>

      {brand.before && (
        <div className="st-panel st-before-strip">
          <div className="st-dna-head">
            <span className="st-eyebrow">before · real brand marketing today</span>
            <span className="st-basis is-user">baseline</span>
          </div>
          <p className="st-before-quote">“{brand.before.tagline}”</p>
          <p className="st-muted">{brand.before.positioning}</p>
        </div>
      )}

      <div className="st-panel st-dna-panel">
        <div className="st-dna-head">
          <h2>Brand DNA</h2>
          {brand.evidence ? (
            <a
              className="st-source-link"
              href={brand.evidence.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={brand.evidence.detail}
            >
              source verified ↗
            </a>
          ) : (
            <span className="st-basis is-user">curated brief</span>
          )}
        </div>
        {brand.evidence && <p className="st-evidence">{brand.evidence.detail}</p>}

        {compactList.length > 0 && (
          <dl className="st-trait-summary">
            {compactList.map((trait) => (
              <div key={trait.key} className="st-trait-card">
                <dt>
                  <span>{traitLabels[trait.key]}</span>
                  <span className={'st-basis is-' + trait.basis}>{trait.basis}</span>
                </dt>
                <dd>{trait.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <details className="st-details">
          <summary>
            <span className="st-details-heading">
              <span className="st-hot-logo" aria-hidden="true">
                <img src="/jammie-logo.png" alt="" width={28} height={28} />
              </span>
              <span className="st-details-title">Fine-tune brand details (optional)</span>
            </span>
          </summary>
          <p className="st-hint">
            Edits here will shape your ad concept before it's generated.
          </p>
          <div className="st-trait-queue">
            <div className="st-queue-meta">
              <span>
                {currentTrait
                  ? `Detail ${queueIndex + 1} of ${allTraitRows.length}`
                  : `All ${allTraitRows.length} details reviewed`}
              </span>
              <span className="st-queue-next">
                {currentTrait
                  ? nextTrait
                    ? `up next · ${traitLabels[nextTrait.key]}`
                    : 'last detail'
                  : 'ready to mutate'}
              </span>
            </div>

            <div className="st-queue-progress" aria-hidden="true">
              <span className="st-queue-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className="st-queue-layout">
              <div className="st-queue-main">
                {currentTrait ? (
                  <form key={currentTrait.key} className="st-queue-card" onSubmit={handleQueueSubmit}>
                    <label className="st-trait-input">
                      <span className="st-trait-label-row">
                        <span>{traitLabels[currentTrait.key]}</span>
                        <span className={'st-basis is-' + currentTrait.basis}>{currentTrait.basis}</span>
                      </span>
                      <input
                        ref={queueInputRef}
                        type="text"
                        maxLength={180}
                        placeholder="Optional — leave blank to let AI infer"
                        value={currentTrait.value}
                        disabled={loading}
                        onChange={(event) => onEditTrait(currentTrait.key, event.target.value)}
                      />
                    </label>

                    <div className="st-queue-actions">
                      <button type="submit" className="st-btn st-btn-primary st-queue-submit" disabled={loading}>
                        <span>{nextTrait ? 'Save & next' : 'Finish'}</span>
                        <span aria-hidden="true" className="st-arrow">{nextTrait ? '→' : '✓'}</span>
                      </button>
                      <button
                        type="button"
                        className="st-btn st-btn-secondary st-queue-btn"
                        disabled={loading}
                        onClick={() => stepQueue(queueIndex + 1)}
                      >
                        Skip
                      </button>
                      {queueIndex > 0 && (
                        <button
                          type="button"
                          className="st-text-btn"
                          disabled={loading}
                          onClick={() => stepQueue(queueIndex - 1)}
                        >
                          ← Previous
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  <div key="queue-done" className="st-queue-card st-queue-done">
                    <p className="st-queue-done-title">All {allTraitRows.length} brand details reviewed.</p>
                    <p className="st-hint">Launch the Hero Concept Flip below, or review the queue again.</p>
                    <div className="st-queue-actions">
                      <button
                        type="button"
                        className="st-btn st-btn-secondary st-queue-btn"
                        disabled={loading}
                        onClick={() => stepQueue(0)}
                      >
                        Review again
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="st-queue-loader" aria-hidden="true">
                <img
                  src="/jammie-loader.png"
                  alt=""
                  width={120}
                  height={120}
                />
              </div>
            </div>
          </div>
        </details>
      </div>

      {error && (
        <div className="st-alert" role="alert">
          <p>{error}</p>
        </div>
      )}

      <div className="st-directions" role="group" aria-label="Hero concept flip">
        {directionChoices.map(({ direction, title, summary, isHero }) => {
          const isBusy = loading && activeDirection === direction
          return (
            <button
              key={direction}
              type="button"
              className={`st-direction st-dir-${direction}${isHero ? ' is-hero-direction' : ''}`}
              disabled={loading}
              onClick={() => onSelectDirection(direction)}
            >
              <span className="st-dir-symbol" aria-hidden="true">
                <DirectionPreviewIcon direction={direction} />
              </span>
              <span className="st-dir-copy">
                {isHero && <span className="st-dir-badge">Hero Concept Flip</span>}
                <strong>{isBusy ? `Flipping ${title}…` : title}</strong>
                <small>{summary}</small>
              </span>
              <span className="st-arrow" aria-hidden="true">
                ↗
              </span>
            </button>
          )
        })}
      </div>

      {loading && (
        <div className="st-loading-bar" role="status">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <span className="st-dots" aria-hidden="true"><i /><i /><i /></span>
            Flipping brand theme & drafting visual concept…
          </span>
          <button type="button" className="st-text-btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      )}
    </section>
  )
}
