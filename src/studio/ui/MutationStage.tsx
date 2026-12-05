import {
  studioDirections,
  traitKeys,
  type BrandProfile,
  type StudioDirection,
  type TraitKey,
} from '../contract.ts'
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
  const traitMap = new Map(brand.traits.map((trait) => [trait.key, trait]))
  const compactList = compactTraitKeys
    .map((key) => traitMap.get(key))
    .filter((item): item is NonNullable<typeof item> => Boolean(item && item.value.trim()))
  const allTraitRows = traitKeys.map(
    (key) => traitMap.get(key) ?? { key, value: '', basis: 'user' as const },
  )

  return (
    <section className="st-narrow" aria-labelledby="st-mutate-title">
      <button type="button" className="st-text-btn st-back" onClick={onBack} disabled={loading}>
        ← change brand
      </button>

      <div className="st-stage-head">
        <p className="st-eyebrow">
          <span className="st-signal" aria-hidden="true" />
          step 2 · pick a direction
        </p>
        <h1 id="st-mutate-title" data-stage-title tabIndex={-1}>
          Choose a direction for <em>{brand.name}</em>.
        </h1>
        <p className="st-lead">{brand.offer}</p>
      </div>

      <div className="st-panel st-dna-panel">
        <div className="st-dna-head">
          <h2>Brand Profile</h2>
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
            <span className="st-basis is-user">manual brief</span>
          )}
        </div>
        {brand.evidence && <p className="st-evidence">{brand.evidence.detail}</p>}

        {compactList.length > 0 ? (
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
        ) : (
          <p className="st-hint">
            Quick brief — pick a direction below, or fine-tune the brand details first.
          </p>
        )}

        <details className="st-details">
          <summary>Fine-tune brand details (optional)</summary>
          <p className="st-hint">
            Edits here will shape your ad concept before it's generated.
          </p>
          <div className="st-trait-editor">
            {allTraitRows.map((trait) => (
              <label key={trait.key} className="st-trait-input">
                <span className="st-trait-label-row">
                  <span>{traitLabels[trait.key]}</span>
                  <span className={'st-basis is-' + trait.basis}>{trait.basis}</span>
                </span>
                <input
                  type="text"
                  maxLength={180}
                  placeholder="Optional — leave blank to let AI infer"
                  value={trait.value}
                  disabled={loading}
                  onChange={(event) => onEditTrait(trait.key, event.target.value)}
                />
              </label>
            ))}
          </div>
        </details>
      </div>

      {error && (
        <div className="st-alert" role="alert">
          <p>{error}</p>
        </div>
      )}

      <div className="st-directions" role="group" aria-label="Mutation directions">
        {studioDirections.map((direction) => {
          const meta = directionMeta[direction]
          const isBusy = loading && activeDirection === direction
          return (
            <button
              key={direction}
              type="button"
              className={`st-direction st-dir-${direction}`}
              disabled={loading}
              onClick={() => onSelectDirection(direction)}
            >
              <span className="st-dir-symbol" aria-hidden="true">
                <DirectionPreviewIcon direction={direction} />
              </span>
              <span className="st-dir-copy">
                <strong>{isBusy ? `Creating ${meta.name}…` : meta.name}</strong>
                <small>{meta.summary}</small>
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
            Creating your ad concept…
          </span>
          <button type="button" className="st-text-btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      )}
    </section>
  )
}
