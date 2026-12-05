import {
  studioDirections,
  traitKeys,
  type BrandProfile,
  type StudioDirection,
  type TraitKey,
} from '../contract.ts'
import { compactTraitKeys, directionMeta, traitLabels } from './studioModel.ts'

const directionSymbols: Record<StudioDirection, string> = {
  premium: '◇',
  'new-audience': '◉',
  playful: '✴',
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
          step 2 · brand dna &amp; mutation
        </p>
        <h1 id="st-mutate-title" data-stage-title tabIndex={-1}>
          Pick how to flip <em>{brand.name}</em>.
        </h1>
        <p className="st-lead">{brand.offer}</p>
      </div>

      <div className="st-panel st-dna-panel">
        <div className="st-dna-head">
          <h2>Extracted Brand DNA</h2>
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
            Manual brief — pick a direction below right away, or expand the 12 parameters to steer the AI.
          </p>
        )}

        <details className="st-details">
          <summary>Tune all 12 Brand DNA parameters (optional)</summary>
          <p className="st-hint">
            Any edit you make here updates the AI mutation before generating your Instagram ad.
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
                {directionSymbols[direction]}
              </span>
              <span className="st-dir-copy">
                <span className="st-dir-tag">{meta.tag}</span>
                <strong>{isBusy ? `Mutating ${meta.name}…` : meta.name}</strong>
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
          <span>Generating your Instagram draft…</span>
          <button type="button" className="st-text-btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      )}
    </section>
  )
}
