import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { BrandInput } from '../contract.ts'
import { inferBrandNameFromUrl, normalizeBrandUrl, sampleBrands } from './studioModel.ts'

const intakeLoadingSteps = ['Reading site', 'Mapping voice', 'Building angles']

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
  const previewImgRef = useRef<HTMLImageElement>(null)
  const [previewReady, setPreviewReady] = useState(false)
  const [localError, setLocalError] = useState('')
  const [tickerIndex, setTickerIndex] = useState(0)
  const displayedError = localError || error

  useEffect(() => {
    if (previewImgRef.current?.complete) {
      setPreviewReady(true)
    }
  }, [])

  useEffect(() => {
    if (!loading) {
      setTickerIndex(0)
      return
    }
    const id = window.setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % intakeLoadingSteps.length)
    }, 1200)
    return () => window.clearInterval(id)
  }, [loading])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalError('')

    if (mode === 'url') {
      const normalized = normalizeBrandUrl(urlValue)
      if (!normalized) {
        setLocalError('Enter a valid HTTPS website like jammie.ai or switch to manual entry.')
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
          step 1 · add your brand
        </p>
        <h1 id="st-intake-title" data-stage-title tabIndex={-1}>
          Drop your brand. <em>Mutate the concept.</em>
        </h1>
        <p className="st-lead">
          Drop a link or write a quick line. We'll map out your brand, draft an ad concept, and let your team weigh in.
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

      <p className="st-intake-tagline">
        <span className="st-signal st-signal-cherry" aria-hidden="true" />
        <span className="st-intake-tagline-text">You are few steps away...</span>
      </p>

      <form className="st-panel st-form" onSubmit={handleSubmit} noValidate>
        <div className="st-samples">
          <span className="st-samples-label">Quick demos:</span>
          <div className="st-chip-row">
            {sampleBrands.map((sample) => {
              const isSelected =
                (mode === 'manual' && nameValue === sample.name && offerValue === sample.offer) ||
                (mode === 'url' && urlValue === sample.url)
              return (
                <button
                  key={sample.label}
                  type="button"
                  aria-pressed={isSelected}
                  className={isSelected ? 'st-chip is-selected' : 'st-chip'}
                  onClick={() => applySample(sample)}
                >
                  {sample.label}
                </button>
              )
            })}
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
            {loading ? (
              <>
                <span className="st-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>{intakeLoadingSteps[tickerIndex]}…</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </>
            )}
          </button>
          {loading && (
            <button type="button" className="st-btn st-btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <figure className={previewReady ? 'st-intake-preview is-playing' : 'st-intake-preview'}>
        <span className="st-powered-by">POWERED BY</span>
        <img
          ref={previewImgRef}
          src="/jammie-preview.gif"
          alt="Jammie Brand Mutation Lab preview"
          width={440}
          height={340}
          onLoad={() => setPreviewReady(true)}
        />
      </figure>
    </section>
  )
}
