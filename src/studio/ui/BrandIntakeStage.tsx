import { useState, type FormEvent } from 'react'
import type { BrandInput } from '../contract.ts'
import { inferBrandNameFromUrl, normalizeBrandUrl, sampleBrands } from './studioModel.ts'

export type IntakeMode = 'url' | 'manual'

export function BrandIntakeStage({
  mode,
  urlValue,
  nameValue,
  offerValue,
  loading,
  error,
  errorCode,
  onModeChange,
  onUrlChange,
  onNameChange,
  onOfferChange,
  onSubmit,
  onCancel,
}: {
  mode: IntakeMode
  urlValue: string
  nameValue: string
  offerValue: string
  loading: boolean
  error: string
  errorCode: string | null
  onModeChange: (mode: IntakeMode) => void
  onUrlChange: (value: string) => void
  onNameChange: (value: string) => void
  onOfferChange: (value: string) => void
  onSubmit: (input: BrandInput) => void
  onCancel: () => void
}) {
  const [localError, setLocalError] = useState('')
  const displayedError = localError || error

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalError('')

    if (mode === 'url') {
      const normalized = normalizeBrandUrl(urlValue)
      if (!normalized) {
        setLocalError('Enter a valid website like pocketorbit.com or switch to manual entry.')
        return
      }
      onUrlChange(normalized)
      onSubmit({ url: normalized })
      return
    }

    const name = nameValue.trim()
    const offer = offerValue.trim()
    if (!name || !offer) {
      setLocalError('Add both a brand name and a one-line offer to continue.')
      return
    }
    onSubmit({ name, offer })
  }

  function applySample(sample: typeof sampleBrands[number]) {
    setLocalError('')
    onNameChange(sample.name)
    onOfferChange(sample.offer)
    onModeChange('manual')
  }

  function clearInput() {
    setLocalError('')
    if (mode === 'url') {
      onUrlChange('')
    } else {
      onNameChange('')
      onOfferChange('')
    }
  }

  function switchToManualWithGuess() {
    setLocalError('')
    const guessed = inferBrandNameFromUrl(urlValue)
    if (guessed && !nameValue.trim()) {
      onNameChange(guessed)
    }
    onModeChange('manual')
  }

  return (
    <section className="st-narrow" aria-labelledby="st-intake-title">
      <div className="st-stage-head">
        <p className="st-eyebrow">
          <span className="st-signal" aria-hidden="true" />
          step 1 · brand intake
        </p>
        <h1 id="st-intake-title" data-stage-title tabIndex={-1}>
          Drop your brand. <em>Mutate the ad.</em>
        </h1>
        <p className="st-lead">
          Paste your website or type one line. We pull your brand DNA, build an Instagram ad, and let your team challenge it.
        </p>
      </div>

      <div className="st-segmented" role="tablist" aria-label="Brand input method">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'url'}
          className={mode === 'url' ? 'st-tab is-active' : 'st-tab'}
          onClick={() => {
            setLocalError('')
            onModeChange('url')
          }}
        >
          Website URL
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'manual'}
          className={mode === 'manual' ? 'st-tab is-active' : 'st-tab'}
          onClick={() => {
            setLocalError('')
            onModeChange('manual')
          }}
        >
          Manual entry
        </button>
      </div>

      <form className="st-panel st-form" onSubmit={handleSubmit} noValidate>
        <div className="st-samples">
          <span className="st-samples-label">Quick manual demos:</span>
          <div className="st-chip-row">
            {sampleBrands.map((sample) => (
              <button
                key={sample.label}
                type="button"
                className="st-chip"
                onClick={() => applySample(sample)}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {mode === 'url' ? (
          <label className="st-field">
            <span className="st-field-row">
              <span>Brand website URL</span>
              {urlValue && !loading && (
                <button type="button" className="st-inline-clear" onClick={clearInput}>
                  Clear
                </button>
              )}
            </span>
            <input
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://jammie.ai"
              value={urlValue}
              disabled={loading}
              onChange={(event) => {
                setLocalError('')
                onUrlChange(event.target.value)
              }}
            />
            <span className="st-hint">Paste any public HTTPS storefront or landing page (e.g. jammie.ai).</span>
          </label>
        ) : (
          <div className="st-stack">
            <label className="st-field">
              <span className="st-field-row">
                <span>Brand or creator name</span>
                {(nameValue || offerValue) && !loading && (
                  <button type="button" className="st-inline-clear" onClick={clearInput}>
                    Clear
                  </button>
                )}
              </span>
              <input
                type="text"
                maxLength={48}
                placeholder="e.g. Pocket Orbit"
                value={nameValue}
                disabled={loading}
                onChange={(event) => {
                  setLocalError('')
                  onNameChange(event.target.value)
                }}
              />
            </label>
            <label className="st-field">
              <span>One-line offer</span>
              <textarea
                rows={3}
                maxLength={180}
                placeholder="e.g. Refillable pocket notebooks built for messy sketches on the move."
                value={offerValue}
                disabled={loading}
                onChange={(event) => {
                  setLocalError('')
                  onOfferChange(event.target.value)
                }}
              />
            </label>
          </div>
        )}

        {displayedError && (
          <div className="st-alert" role="alert">
            <p>{displayedError}</p>
            {mode === 'url' && (errorCode === 'BRAND_UNREADABLE' || localError) && (
              <button type="button" className="st-text-btn" onClick={switchToManualWithGuess}>
                Switch to manual entry instead →
              </button>
            )}
          </div>
        )}

        <div className="st-form-actions">
          <button type="submit" className="st-btn st-btn-primary" disabled={loading}>
            <span>{loading ? 'Reading brand signals…' : 'Extract Brand DNA'}</span>
            <span aria-hidden="true" className="st-arrow">↗</span>
          </button>
          {loading && (
            <button type="button" className="st-btn st-btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
