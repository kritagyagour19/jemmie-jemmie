import { useRef, useState, type FormEvent } from 'react'
import { recordEvent } from '../../session.ts'
import type { SharePayload, SharedCreative, TeamEdit } from '../contract.ts'
import { matchCuratedBrand } from '../curatedBrands.ts'
import { AdPoster } from './AdPoster.tsx'
import { buildLinkedinShareHref, buildWhatsappHref, directionMeta, resolveJammieUrl } from './studioModel.ts'

export function TeamInviteView({
  creative,
  initialEdit,
  referralUrl,
  createBrandHref,
  submitting,
  error,
  onSubmitEdit,
  onJammieClick,
  onStartOwn,
}: {
  creative: SharedCreative
  initialEdit?: TeamEdit | null
  referralUrl: string | null
  createBrandHref?: string
  submitting: boolean
  error: string
  onSubmitEdit: (edit: TeamEdit) => Promise<void>
  onJammieClick?: () => void
  onStartOwn: () => void
}) {
  const [headline, setHeadline] = useState(initialEdit?.headline ?? '')
  const [why, setWhy] = useState(initialEdit?.why ?? '')
  const [localError, setLocalError] = useState('')
  const meta = directionMeta[creative.direction]
  const resolvedPosterUrl = creative.posterUrl ?? matchCuratedBrand(creative.brandName)?.hero.posterUrl

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalError('')
    const trimmedHeadline = headline.trim()
    const trimmedWhy = why.trim()
    if (!trimmedHeadline || !trimmedWhy) {
      setLocalError('Write both your counter-headline and why it beats the AI draft.')
      return
    }
    void onSubmitEdit({ headline: trimmedHeadline, why: trimmedWhy })
  }

  return (
    <section className="st-wide" aria-labelledby="st-team-title">
      <div className="st-nav-row">
        {createBrandHref ? (
          <a className="st-text-btn st-back" href={createBrandHref}>
            ← mutate your own brand
          </a>
        ) : (
          <button type="button" className="st-text-btn st-back" onClick={onStartOwn}>
            ← mutate your own brand
          </button>
        )}
      </div>

      <div className="st-stage-head">
        <p className="st-eyebrow">
          <span className="st-signal" aria-hidden="true" />
          team challenge · {meta.name}
        </p>
        <h1 id="st-team-title" data-stage-title tabIndex={-1}>
          Can you beat this ad for <em>{creative.brandName}</em>?
        </h1>
        <p className="st-lead">
          AI drafted this Instagram ad in seconds. Write your counter-headline to unlock a side-by-side comparison.
        </p>
      </div>

      <div className="st-studio-grid">
        <figure className="st-poster-frame">
          {resolvedPosterUrl ? (
            <img
              src={resolvedPosterUrl}
              alt={`${creative.brandName} — concept draft poster`}
              className="st-poster-canvas st-poster-art"
            />
          ) : (
            <AdPoster
              brandName={creative.brandName}
              direction={creative.direction}
              ad={creative.ad}
              badgeLabel="concept draft"
            />
          )}
          <figcaption>
            <span>{resolvedPosterUrl ? 'unofficial design concept' : `ai draft · ${meta.name.toLowerCase()}`}</span>
            <span>{resolvedPosterUrl ? 'curated flip' : '1080 × 1350 px'}</span>
          </figcaption>
        </figure>

        <div className="st-editor-column">
          <div className="st-panel st-insight-panel">
            <p className="st-eyebrow">ai draft copy</p>
            <h2 className="st-quote-headline">{creative.ad.headline}</h2>
            <p>{creative.ad.body}</p>
            <p className="st-cta-preview">CTA: {creative.ad.cta}</p>
          </div>

          <form className="st-panel st-form" onSubmit={handleSubmit} noValidate>
            <h2>Your team edit</h2>
            <label className="st-field">
              <span>Your counter-headline</span>
              <input
                type="text"
                maxLength={100}
                placeholder={`Write a sharper hook for ${creative.brandName}`}
                value={headline}
                disabled={submitting}
                onChange={(event) => {
                  setLocalError('')
                  setHeadline(event.target.value)
                }}
              />
            </label>

            <label className="st-field">
              <span>Why yours wins</span>
              <textarea
                rows={3}
                maxLength={200}
                placeholder="e.g. Names the real buyer tension in 5 words instead of sounding clever."
                value={why}
                disabled={submitting}
                onChange={(event) => {
                  setLocalError('')
                  setWhy(event.target.value)
                }}
              />
            </label>

            {(localError || error) && (
              <p className="st-alert" role="alert">
                {localError || error}
              </p>
            )}

            <button type="submit" className="st-btn st-btn-primary" disabled={submitting}>
              <span>{submitting ? 'Building comparison…' : 'Lock in Team Edit & Compare'}</span>
              <span aria-hidden="true" className="st-arrow">↗</span>
            </button>
          </form>

          <div className="st-panel st-secondary-cta">
            <a
              className="st-text-btn"
              href={resolveJammieUrl(referralUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onJammieClick?.()}
            >
              Explore Jammie waitlist ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export function ComparisonView({
  creative,
  edit,
  sharePath,
  referralUrl,
  createBrandHref,
  onBackToTeam,
  onJammieClick,
  onStartOwn,
}: {
  creative: SharedCreative
  edit: TeamEdit
  sharePath: string | null
  referralUrl: string | null
  createBrandHref?: string
  onBackToTeam?: () => void
  onJammieClick?: () => void
  onStartOwn: () => void
}) {
  const [previewSide, setPreviewSide] = useState<'ai' | 'team'>('team')
  const [winner, setWinner] = useState<'ai' | 'team' | null>(null)
  const [pngFile, setPngFile] = useState<File | null>(null)
  const [feedback, setFeedback] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const linkInputRef = useRef<HTMLInputElement>(null)
  const meta = directionMeta[creative.direction]
  const resolvedPosterUrl = creative.posterUrl ?? matchCuratedBrand(creative.brandName)?.hero.posterUrl

  const activeAd =
    previewSide === 'team' ? { ...creative.ad, headline: edit.headline } : creative.ad
  const compareUrl = sharePath ? new URL(sharePath, location.origin).href : location.href
  const whatsappMessage =
    winner === 'team'
      ? `Human copywriter actually smoked AI on ${creative.brandName} ("${edit.headline}"). Think AI got robbed? Cast your vote:`
      : winner === 'ai'
        ? `Oof. AI just cooked our human copywriter on ${creative.brandName} ("${creative.ad.headline}" > "${edit.headline}"). Vote or defend our team:`
        : `AI vs Humans on ${creative.brandName}: "${creative.ad.headline}" vs "${edit.headline}". Honestly—which hook embarrasses the other?`
  const whatsappHref = buildWhatsappHref(whatsappMessage, compareUrl)
  const linkedinHref = buildLinkedinShareHref(compareUrl)
  const canDeviceShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  function handleBlobReady(blob: Blob) {
    const slug =
      creative.brandName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'brand'
    setPngFile(new File([blob], `${slug}-${previewSide}-edit.png`, { type: 'image/png' }))
  }

  function downloadActivePng() {
    if (previewSide === 'ai' && resolvedPosterUrl) {
      const anchor = document.createElement('a')
      anchor.href = resolvedPosterUrl
      anchor.download = `${creative.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-concept.jpg`
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      recordEvent('share_clicked', { channel: 'png' })
      setFeedback('Downloaded Concept Poster.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const anchor = document.createElement('a')
    const objectUrl = pngFile ? URL.createObjectURL(pngFile) : null
    try {
      anchor.href = objectUrl ?? canvas.toDataURL('image/png')
      anchor.download = pngFile?.name ?? `jammie-${previewSide}-edit.png`
      document.body.append(anchor)
      anchor.click()
      recordEvent('share_clicked', { channel: 'png' })
      setFeedback(`Downloaded ${previewSide === 'team' ? 'Team Edit' : 'AI Draft'} 1080 × 1350 PNG.`)
    } catch {
      setFeedback('PNG download failed. Try again.')
    } finally {
      anchor.remove()
      if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    }
  }

  async function copyActiveCaption() {
    const caption = `${activeAd.headline}\n\n${activeAd.body}\n\n${activeAd.cta}`
    try {
      await navigator.clipboard.writeText(caption)
      recordEvent('share_clicked', { channel: 'copy_caption' })
      setFeedback('Ad caption copied.')
    } catch {
      setFeedback('Could not copy caption automatically.')
    }
  }

  async function shareActiveImage() {
    const data: ShareData = pngFile
      ? {
          title: `${creative.brandName} · ${previewSide === 'team' ? 'Team Edit' : 'AI Draft'}`,
          text: `${whatsappMessage}\n\n${compareUrl}`,
          files: [pngFile],
        }
      : {
          title: `${creative.brandName} · AI vs. Team`,
          text: whatsappMessage,
          url: compareUrl,
        }
    if (!canDeviceShare) return
    try {
      await navigator.share(data)
      recordEvent('share_clicked', { channel: 'native' })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setFeedback('Device sharing is unavailable here. Use Download PNG or WhatsApp.')
    }
  }

  async function copyComparisonLink() {
    try {
      await navigator.clipboard.writeText(compareUrl)
      recordEvent('share_clicked', { channel: 'copy_link' })
      setFeedback('Comparison link copied.')
    } catch {
      linkInputRef.current?.focus()
      linkInputRef.current?.select()
      setFeedback('Link selected—copy it from the field.')
    }
  }

  return (
    <section className="st-wide" aria-labelledby="st-compare-title">
      <div className="st-nav-row">
        {onBackToTeam ? (
          <button type="button" className="st-text-btn st-back" onClick={onBackToTeam}>
            ← back to team edit
          </button>
        ) : createBrandHref ? (
          <a className="st-text-btn st-back" href={createBrandHref}>
            ← back to brand studio
          </a>
        ) : (
          <button type="button" className="st-text-btn st-back" onClick={onStartOwn}>
            ← back to brand studio
          </button>
        )}
        {createBrandHref ? (
          <a className="st-text-btn st-back" href={createBrandHref}>
            try your own brand →
          </a>
        ) : (
          <button type="button" className="st-text-btn st-back" onClick={onStartOwn}>
            try your own brand →
          </button>
        )}
      </div>

      <div className="st-stage-head">
        <p className="st-eyebrow st-eyebrow-cherry">
          <span className="st-signal st-signal-cherry" aria-hidden="true" />
          ai draft → team edit · {meta.name}
        </p>
        <h1 id="st-compare-title" data-stage-title tabIndex={-1}>
          AI vs. Team on <em>{creative.brandName}</em>
        </h1>
        <p className="st-lead">
          Same brief, two hooks. Pick the winner, download the 1080 × 1350 card, or run your own brand.
        </p>
      </div>

      <div className="st-compare-grid">
        <article className={`st-panel st-compare-card ${winner === 'ai' ? 'is-picked' : ''}`}>
          <div className="st-compare-label">
            <span className="st-eyebrow">ai draft</span>
            <span className="st-basis is-inferred">generated first</span>
          </div>
          <h2>{creative.ad.headline}</h2>
          <p className="st-muted">{creative.ad.body}</p>
          <div className="st-compare-foot">
            <span className="st-cta-pill-tag">{creative.ad.cta}</span>
            <button
              type="button"
              className={`st-chip ${winner === 'ai' ? 'is-selected' : ''}`}
              aria-pressed={winner === 'ai'}
              onClick={() => {
                setWinner('ai')
                setPreviewSide('ai')
              }}
            >
              {winner === 'ai' ? '✓ Picked AI Draft' : 'Pick AI Draft'}
            </button>
          </div>
        </article>

        <article className={`st-panel st-compare-card is-team-win ${winner === 'team' ? 'is-picked' : ''}`}>
          <div className="st-compare-label">
            <span className="st-eyebrow st-eyebrow-cherry">team edit</span>
            <span className="st-basis is-user">human counter-hook</span>
          </div>
          <h2>{edit.headline}</h2>
          {edit.why ? (
            <>
              <p className="st-eyebrow">why the team changed it</p>
              <p>{edit.why}</p>
            </>
          ) : (
            <p className="st-muted">{creative.ad.body}</p>
          )}
          <div className="st-compare-foot">
            <span className="st-cta-pill-tag">{creative.ad.cta}</span>
            <button
              type="button"
              className={`st-chip ${winner === 'team' ? 'is-selected' : ''}`}
              aria-pressed={winner === 'team'}
              onClick={() => {
                setWinner('team')
                setPreviewSide('team')
              }}
            >
              {winner === 'team' ? '✓ Picked Team Edit' : 'Pick Team Edit'}
            </button>
          </div>
        </article>
      </div>

      <div className="st-studio-grid">
        <div className="st-poster-column">
          <div className="st-segmented" role="tablist" aria-label="Preview poster version">
            <button
              type="button"
              role="tab"
              aria-selected={previewSide === 'ai'}
              className={previewSide === 'ai' ? 'st-tab is-active' : 'st-tab'}
              onClick={() => setPreviewSide('ai')}
            >
              AI draft poster
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={previewSide === 'team'}
              className={previewSide === 'team' ? 'st-tab is-active' : 'st-tab'}
              onClick={() => setPreviewSide('team')}
            >
              Team edit poster
            </button>
          </div>

          <figure className="st-poster-frame">
            {previewSide === 'ai' && resolvedPosterUrl ? (
              <img
                src={resolvedPosterUrl}
                alt={`${creative.brandName} — concept draft poster`}
                className="st-poster-canvas st-poster-art"
              />
            ) : (
              <AdPoster
                canvasRef={canvasRef}
                brandName={creative.brandName}
                direction={creative.direction}
                ad={activeAd}
                badgeLabel={previewSide === 'team' ? 'team edit' : 'concept draft'}
                onBlobReady={handleBlobReady}
              />
            )}
            <figcaption>
              <span>{previewSide === 'team' ? 'team edit preview' : 'concept draft preview'}</span>
              <span>{previewSide === 'ai' && resolvedPosterUrl ? 'curated flip' : '1080 × 1350 px'}</span>
            </figcaption>
            <div className="st-poster-actions">
              <button type="button" className="st-btn st-btn-secondary" onClick={downloadActivePng}>
                <span>Download PNG</span>
                <span aria-hidden="true">↓</span>
              </button>
              <button type="button" className="st-btn st-btn-secondary" onClick={() => void copyActiveCaption()}>
                <span>Copy caption</span>
              </button>
              {canDeviceShare && (
                <button type="button" className="st-btn st-btn-secondary" onClick={() => void shareActiveImage()}>
                  <span>Share image</span>
                  <span aria-hidden="true" className="st-arrow">↗</span>
                </button>
              )}
            </div>
          </figure>
        </div>

        <div className="st-editor-column">
          <div className="st-panel st-team-panel">
            <h2>Share this AI vs. Team comparison</h2>
            <p className="st-muted">Send the matchup link back to your founder, team chat, or feed.</p>
            <label className="st-field">
              <span>Comparison link</span>
              <input ref={linkInputRef} value={compareUrl} readOnly />
            </label>
            <div className="st-share-buttons">
              <a
                className="st-btn st-btn-primary"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordEvent('share_clicked', { channel: 'whatsapp' })}
              >
                <span>Share on WhatsApp</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </a>
              <a
                className="st-btn st-btn-secondary"
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordEvent('share_clicked', { channel: 'linkedin' })}
              >
                <span>Share on LinkedIn</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </a>
              <button type="button" className="st-btn st-btn-secondary" onClick={() => void copyComparisonLink()}>
                <span>Copy link</span>
              </button>
            </div>
            {feedback && (
              <p className="st-feedback" role="status">
                {feedback}
              </p>
            )}
          </div>

          <div className="st-panel st-insight-panel">
            <h2>Run your own brand in 15 seconds</h2>
            <p className="st-muted">
              Drop any brand URL or offer, mutate the ad direction, and challenge your team.
            </p>
            {createBrandHref ? (
              <a className="st-btn st-btn-secondary" href={createBrandHref}>
                <span>Mutate my brand</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </a>
            ) : (
              <button type="button" className="st-btn st-btn-secondary" onClick={onStartOwn}>
                <span>Mutate my brand</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </button>
            )}
          </div>

          <div className="st-panel st-jammie-cta">
            <div className="st-made-with">
              <span className="st-jammie-dot" aria-hidden="true" />
              <span>made with jammie</span>
            </div>
            <h2>Jammie brings fresh ideas like this every morning.</h2>
            <p className="st-muted">
              An AI marketing teammate for brands—nothing ships without your team’s yes.
            </p>
            <a
              className="st-btn st-btn-cherry"
              href={resolveJammieUrl(referralUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onJammieClick?.()}
            >
              <span>Continue to Jammie</span>
              <span aria-hidden="true" className="st-arrow">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export function ShareLoadState({
  loading,
  error,
  createBrandHref,
  onStartOwn,
}: {
  loading: boolean
  error: string
  createBrandHref?: string
  onStartOwn: () => void
}) {
  return (
    <section className="st-narrow" aria-live="polite">
      <div className="st-panel st-share-status">
        <p className="st-eyebrow">
          <span className="st-signal" aria-hidden="true" />
          {loading ? 'loading shared draft' : 'shared link unavailable'}
        </p>
        <h1>{loading ? 'Opening the brand challenge…' : 'This challenge link could not be loaded.'}</h1>
        <p className="st-muted">
          {loading
            ? 'Pulling the AI ad draft so you can inspect or rewrite it.'
            : error || 'The link may have expired or been mistyped.'}
        </p>
        {!loading &&
          (createBrandHref ? (
            <a className="st-btn st-btn-primary" href={createBrandHref}>
              <span>Start a new brand mutation</span>
              <span aria-hidden="true" className="st-arrow">↗</span>
            </a>
          ) : (
            <button type="button" className="st-btn st-btn-primary" onClick={onStartOwn}>
              <span>Start a new brand mutation</span>
              <span aria-hidden="true" className="st-arrow">↗</span>
            </button>
          ))}
      </div>
    </section>
  )
}

export type ResolvedShareState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; payload: SharePayload; path: string | null }
