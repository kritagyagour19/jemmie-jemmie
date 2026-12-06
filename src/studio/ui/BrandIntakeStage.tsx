import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { BrandInput } from '../contract.ts'
import { inferBrandNameFromUrl, normalizeBrandUrl, sampleBrands } from './studioModel.ts'

const intakeLoadingSteps = ['Reading site', 'Mapping voice', 'Building angles']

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
          Drop your brand.{' '}
          <span className="st-concept-lockup">
            <em>Mutate the concept.</em>
            <ConceptDna />
          </span>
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
