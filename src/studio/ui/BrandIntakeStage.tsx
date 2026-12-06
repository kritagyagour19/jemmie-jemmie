import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { traitKeys, type BrandInput, type CuratedBrandId, type TraitKey } from '../contract.ts'
import { curatedBrands, matchCuratedBrand } from '../curatedBrands.ts'
import { normalizeBrandUrl, traitLabels } from './studioModel.ts'

const intakeLoadingSteps = ['Reading brand', 'Mapping voice', 'Building flip']
const step1Brands: CuratedBrandId[] = ['redbull', 'lenskart', 'apple']

function ConceptDna() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const logicalW = 46
    const logicalH = 54
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    function syncSize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.round(logicalW * dpr)
      const targetH = Math.round(logicalH * dpr)
      if (canvas!.width !== targetW || canvas!.height !== targetH) {
        canvas!.width = targetW
        canvas!.height = targetH
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(time: number) {
      if (!ctx) return
      syncSize()
      ctx.clearRect(0, 0, logicalW, logicalH)
      ctx.save()
      ctx.translate(logicalW / 2, logicalH / 2)
      ctx.rotate(-0.22)

      const points = Array.from({ length: 10 }, (_, i) => {
        const angle = i * 0.62 + time * 0.0022
        return {
          x: Math.sin(angle) * 11.5,
          y: (i - 4.5) * 4.4,
          depth: Math.cos(angle),
        }
      })

      for (const point of points) {
        const frontness = (Math.abs(point.depth) + 0.35) / 1.35
        ctx.beginPath()
        ctx.moveTo(point.x, point.y)
        ctx.lineTo(-point.x, point.y)
        ctx.lineWidth = 1.1 + frontness * 0.6
        ctx.strokeStyle = `rgba(30, 20, 18, ${(0.18 + frontness * 0.28).toFixed(2)})`
        ctx.stroke()
      }

      for (const strand of [1, -1] as const) {
        ctx.beginPath()
        points.forEach((point, i) => {
          if (i === 0) ctx.moveTo(point.x * strand, point.y)
          else ctx.lineTo(point.x * strand, point.y)
        })
        ctx.lineWidth = 2.1
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = strand === 1 ? '#d7192f' : '#c98a3d'
        ctx.stroke()
      }

      const nodes: Array<{ x: number; y: number; depth: number; color: string }> = []
      for (const point of points) {
        nodes.push({ x: point.x, y: point.y, depth: point.depth, color: '#d7192f' })
        nodes.push({ x: -point.x, y: point.y, depth: -point.depth, color: '#c98a3d' })
      }
      nodes.sort((a, b) => a.depth - b.depth)

      for (const node of nodes) {
        const t = (node.depth + 1) / 2
        ctx.beginPath()
        ctx.arc(node.x, node.y, 1.5 + t * 1.4, 0, Math.PI * 2)
        ctx.fillStyle = node.color
        ctx.globalAlpha = 0.45 + t * 0.55
        ctx.fill()
      }

      ctx.restore()
      if (!motion.matches) frame = requestAnimationFrame(draw)
    }

    draw(0)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas className="st-concept-dna" ref={ref} width={46} height={54} aria-hidden="true" />
}

export type IntakeMode = 'url' | 'manual'

export function BrandIntakeStage({
  mode,
  urlValue,
  nameValue,
  offerValue,
  traitOverrides,
  loading,
  error,
  errorCode,
  onModeChange,
  onUrlChange,
  onNameChange,
  onOfferChange,
  onEditTrait,
  onSubmit,
  onCancel,
}: {
  mode: IntakeMode
  urlValue: string
  nameValue: string
  offerValue: string
  traitOverrides: Partial<Record<TraitKey, string>>
  loading: boolean
  error: string
  errorCode: string | null
  onModeChange: (mode: IntakeMode) => void
  onUrlChange: (value: string) => void
  onNameChange: (value: string) => void
  onOfferChange: (value: string) => void
  onEditTrait: (key: TraitKey, value: string) => void
  onSubmit: (input: BrandInput) => void
  onCancel: () => void
}) {
  const previewImgRef = useRef<HTMLImageElement>(null)
  const queueInputRef = useRef<HTMLInputElement>(null)
  const [previewReady, setPreviewReady] = useState(false)
  const [localError, setLocalError] = useState('')
  const [tickerIndex, setTickerIndex] = useState(0)
  const [queueIndex, setQueueIndex] = useState(0)
  const displayedError = localError || error

  const matchedCurated = matchCuratedBrand(urlValue)
  const baseTraitMap = new Map(matchedCurated?.profile.traits.map((trait) => [trait.key, trait]) ?? [])
  const allTraitRows = traitKeys.map((key) => {
    const override = traitOverrides[key]
    if (override !== undefined) return { key, value: override, basis: 'user' as const }
    return baseTraitMap.get(key) ?? { key, value: '', basis: 'user' as const }
  })
  const currentTrait = queueIndex < allTraitRows.length ? allTraitRows[queueIndex] : null
  const nextTrait = queueIndex + 1 < allTraitRows.length ? allTraitRows[queueIndex + 1] : null
  const progressPercent = Math.round(
    (Math.min(queueIndex + (currentTrait ? 1 : 0), allTraitRows.length) / allTraitRows.length) * 100,
  )

  useEffect(() => {
    if (previewImgRef.current?.complete) {
      setPreviewReady(true)
    }
  }, [])

  useEffect(() => {
    setQueueIndex(0)
  }, [matchedCurated?.id])

  useEffect(() => {
    if (!loading) {
      setTickerIndex(0)
      return
    }
    const id = window.setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % intakeLoadingSteps.length)
    }, 550)
    return () => window.clearInterval(id)
  }, [loading])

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

  function handleQueueKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      stepQueue(queueIndex + 1)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalError('')

    if (mode === 'manual') {
      const cleanName = nameValue.trim()
      const cleanOffer = offerValue.trim()
      if (!cleanName || !cleanOffer) {
        setLocalError('Add both your brand name and a short description of what you sell.')
        return
      }
      onSubmit({ name: cleanName, offer: cleanOffer })
      return
    }

    const raw = urlValue.trim()
    if (!raw) {
      setLocalError('Paste any brand website URL above—or pick Red Bull, Lenskart, or Apple below.')
      return
    }

    const normalized = normalizeBrandUrl(raw)
    if (!normalized) {
      setLocalError('Enter a valid HTTPS link like https://stripe.com, https://redbull.com, or https://lenskart.com.')
      return
    }
    onUrlChange(normalized)
    onSubmit({ url: normalized })
  }

  function launchBrand(id: CuratedBrandId) {
    setLocalError('')
    if (mode !== 'url') onModeChange('url')
    const url = curatedBrands[id].displayUrl
    onUrlChange(url)
    onSubmit({ url })
  }

  function clearInput() {
    setLocalError('')
    onUrlChange('')
  }

  return (
    <section className="st-narrow" aria-labelledby="st-intake-title">
      <div className="st-stage-head">
        <p className="st-eyebrow">
          <span className="st-signal" aria-hidden="true" />
          step 1 · choose or paste brand
        </p>
        <h1 id="st-intake-title" data-stage-title tabIndex={-1}>
          Drop a brand.{' '}
          <span className="st-concept-lockup">
            <em>Flip the entire theme.</em>
            <ConceptDna />
          </span>
        </h1>
        <p className="st-lead">
          Select a brand below or paste its website link to flip the real campaign into a fresh concept.
        </p>
      </div>

      <p className="st-intake-tagline">
        <span className="st-signal st-signal-cherry" aria-hidden="true" />
        <span className="st-intake-tagline-text">You are few steps away...</span>
      </p>

      <form className="st-panel st-form" onSubmit={handleSubmit} noValidate>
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
              placeholder="https://redbull.com or any website link"
              value={urlValue}
              disabled={loading}
              onChange={(event) => {
                setLocalError('')
                onUrlChange(event.target.value)
              }}
            />
            <div className="st-brand-text-row">
              <span className="st-samples-label">Try:</span>
              {step1Brands.map((id, idx) => (
                <span key={id} className="st-brand-text-item">
                  {idx > 0 && <span className="st-brand-sep" aria-hidden="true">·</span>}
                  <button
                    type="button"
                    className="st-brand-link"
                    disabled={loading}
                    onClick={() => launchBrand(id)}
                  >
                    {curatedBrands[id].profile.name}
                  </button>
                </span>
              ))}
              <span className="st-brand-sep" aria-hidden="true">·</span>
              <button
                type="button"
                className="st-brand-link"
                disabled={loading}
                onClick={() => {
                  setLocalError('')
                  onModeChange('manual')
                }}
              >
                enter manually
              </button>
            </div>
          </label>
        ) : (
          <div className="st-stack">
            <label className="st-field">
              <span className="st-field-row">
                <span>Brand name</span>
                <button
                  type="button"
                  className="st-inline-clear"
                  disabled={loading}
                  onClick={() => {
                    setLocalError('')
                    onModeChange('url')
                  }}
                >
                  ← Use URL instead
                </button>
              </span>
              <input
                type="text"
                maxLength={64}
                placeholder="e.g. Stripe"
                value={nameValue}
                disabled={loading}
                onChange={(event) => {
                  setLocalError('')
                  onNameChange(event.target.value)
                }}
              />
            </label>
            <label className="st-field">
              <span>What does your brand sell?</span>
              <textarea
                maxLength={240}
                rows={2}
                placeholder="e.g. Global payments infrastructure built for startups and internet businesses."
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
            {matchedCurated
              ? `Pre-loaded ${matchedCurated.profile.name} details below—tweak any trait before flipping.`
              : 'Paste a URL above or tweak any detail below before running the flip.'}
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
                  : 'ready to flip'}
              </span>
            </div>

            <div className="st-queue-progress" aria-hidden="true">
              <span className="st-queue-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className="st-queue-layout">
              <div className="st-queue-main">
                {currentTrait ? (
                  <div key={currentTrait.key} className="st-queue-card">
                    <label className="st-trait-input">
                      <span className="st-trait-label-row">
                        <span>{traitLabels[currentTrait.key]}</span>
                        <span className={'st-basis is-' + currentTrait.basis}>{currentTrait.basis}</span>
                      </span>
                      <input
                        ref={queueInputRef}
                        type="text"
                        maxLength={180}
                        placeholder={
                          matchedCurated
                            ? 'Optional — leave blank to let curated DNA fill it'
                            : 'Optional — leave blank to let Studio AI read it'
                        }
                        value={currentTrait.value}
                        disabled={loading}
                        onKeyDown={handleQueueKeyDown}
                        onChange={(event) => onEditTrait(currentTrait.key, event.target.value)}
                      />
                    </label>

                    <div className="st-queue-actions">
                      <button
                        type="button"
                        className="st-btn st-btn-primary st-queue-submit"
                        disabled={loading}
                        onClick={() => stepQueue(queueIndex + 1)}
                      >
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
                  </div>
                ) : (
                  <div key="queue-done" className="st-queue-card st-queue-done">
                    <p className="st-queue-done-title">All {allTraitRows.length} brand details reviewed.</p>
                    <p className="st-hint">Hit Scan Brand & Flip Theme below, or review the queue again.</p>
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

        {displayedError && (
          <div className="st-alert" role="alert">
            <p>{displayedError}</p>
            {errorCode === 'BRAND_UNREADABLE' && mode === 'url' && (
              <button
                type="button"
                className="st-inline-clear"
                style={{ justifySelf: 'start', paddingInline: 0 }}
                onClick={() => {
                  setLocalError('')
                  onModeChange('manual')
                }}
              >
                Switch to manual brand entry →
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
                <span>Scan Brand & Flip Theme</span>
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
