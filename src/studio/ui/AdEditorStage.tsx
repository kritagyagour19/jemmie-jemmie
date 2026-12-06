import { useEffect, useRef, useState } from 'react'
import { recordEvent } from '../../session.ts'
import {
  sharedCreative,
  type AdCopy,
  type BrandDraft,
  type SharePayload,
  type ShareRoute,
} from '../contract.ts'
import { curatedBrands } from '../curatedBrands.ts'
import { AdPoster } from './AdPoster.tsx'
import { buildLinkedinShareHref, buildWhatsappHref, directionMeta, isAdCopyValid, resolveJammieUrl } from './studioModel.ts'

export function AdEditorStage({
  draft,
  editedAd,
  referralUrl,
  sharingBusy,
  shareError,
  sharePath,
  onAdChange,
  onResetAd,
  onCreateTeamShare,
  onOpenLocalShare,
  onJammieClick,
  onBack,
  onStartOver,
}: {
  draft: BrandDraft
  editedAd: AdCopy
  referralUrl: string | null
  sharingBusy: boolean
  shareError: string
  sharePath: string | null
  onAdChange: (next: AdCopy) => void
  onResetAd: () => void
  onCreateTeamShare: (payload: SharePayload) => Promise<void>
  onOpenLocalShare?: (route: ShareRoute, payload: SharePayload) => void
  onJammieClick?: () => void
  onBack: () => void
  onStartOver: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const linkInputRef = useRef<HTMLInputElement>(null)
  const [pngFile, setPngFile] = useState<File | null>(null)
  const [conceptFile, setConceptFile] = useState<File | null>(null)
  const [feedback, setFeedback] = useState('')

  const meta = directionMeta[draft.direction]
  const curated = draft.brand.id ? curatedBrands[draft.brand.id] : null
  const displayDirName = draft.directionLabel ?? curated?.hero.title ?? meta.name
  const adDirty =
    editedAd.headline !== draft.ad.headline ||
    editedAd.body !== draft.ad.body ||
    editedAd.cta !== draft.ad.cta
  const canShare = isAdCopyValid(editedAd)
  const showUploadedConcept = Boolean(draft.posterUrl)
  const isGeneratedConcept = Boolean(draft.posterUrl?.startsWith('data:'))
  const shareablePosterPath =
    draft.posterUrl && draft.posterUrl.startsWith('/posters/') ? draft.posterUrl : undefined

  useEffect(() => {
    if (!draft.posterUrl) {
      setConceptFile(null)
      return
    }
    let active = true
    const slug =
      draft.brand.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'brand'
    fetch(draft.posterUrl)
      .then((res) => res.blob())
      .then((blob) => {
        if (active) setConceptFile(new File([blob], `${slug}-concept.jpg`, { type: blob.type || 'image/jpeg' }))
      })
      .catch(() => {
        if (active) setConceptFile(null)
      })
    return () => {
      active = false
    }
  }, [draft.posterUrl, draft.brand.name])

  const currentPayload: SharePayload = {
    kind: 'team',
    creative: sharedCreative({
      ...draft,
      posterUrl: shareablePosterPath,
      ad: editedAd,
    }),
  }

  const fullShareUrl = sharePath ? new URL(sharePath, location.origin).href : null
  const whatsappUrl = fullShareUrl
    ? buildWhatsappHref(
        `AI just wrote a better ${draft.brand.name} ad in 10 seconds ("${editedAd.headline}") than most marketing teams ship all quarter. Prove it wrong if you can:`,
        fullShareUrl,
      )
    : null
  const linkedinUrl = fullShareUrl ? buildLinkedinShareHref(fullShareUrl) : null

  function handleBlobReady(blob: Blob) {
    const slug =
      draft.brand.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'brand'
    setPngFile(new File([blob], `${slug}-${draft.direction}.png`, { type: 'image/png' }))
  }

  function downloadPoster() {
    const activeFile = showUploadedConcept ? conceptFile : pngFile
    const anchor = document.createElement('a')
    const objectUrl = activeFile ? URL.createObjectURL(activeFile) : null
    try {
      if (showUploadedConcept && !objectUrl && draft.posterUrl) {
        anchor.href = draft.posterUrl
        anchor.download = `${draft.brand.name.toLowerCase()}-concept.jpg`
      } else {
        const canvas = canvasRef.current
        if (!objectUrl && !canvas) return
        anchor.href = objectUrl ?? canvas!.toDataURL('image/png')
        anchor.download = activeFile?.name ?? `jammie-${draft.direction}.png`
      }
      document.body.append(anchor)
      anchor.click()
      recordEvent('share_clicked', { channel: 'png' })
      setFeedback(showUploadedConcept ? 'Concept poster downloaded.' : '1080 × 1350 Instagram PNG downloaded.')
    } catch {
      setFeedback('Poster download failed. Try again.')
    } finally {
      anchor.remove()
      if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    }
  }

  async function copyCaption() {
    const caption = `${editedAd.headline}\n\n${editedAd.body}\n\n${editedAd.cta}`
    try {
      await navigator.clipboard.writeText(caption)
      recordEvent('share_clicked', { channel: 'copy_caption' })
      setFeedback('Ad caption copied.')
    } catch {
      setFeedback('Could not copy caption automatically.')
    }
  }

  async function copyShareLink() {
    if (!fullShareUrl) return
    try {
      await navigator.clipboard.writeText(fullShareUrl)
      recordEvent('share_clicked', { channel: 'copy_link' })
      setFeedback('Team challenge link copied.')
    } catch {
      linkInputRef.current?.focus()
      linkInputRef.current?.select()
      setFeedback('Link selected—copy it from the field.')
    }
  }

  async function nativeShareCard() {
    const shareFile = showUploadedConcept ? conceptFile : pngFile
    const data: ShareData | null = shareFile
      ? {
          title: `${draft.brand.name} · ${displayDirName}`,
          text: fullShareUrl
            ? `AI just cooked a sharper ${draft.brand.name} ad in 10 seconds. Prove it wrong: ${fullShareUrl}`
            : editedAd.headline,
          files: [shareFile],
        }
      : fullShareUrl
        ? {
            title: `${draft.brand.name} · Marketing Flip`,
            text: `AI just wrote a better ${draft.brand.name} ad in 10s ("${editedAd.headline}") than most teams ship all quarter. Your move:`,
            url: fullShareUrl,
          }
        : null
    if (!data || typeof navigator.share !== 'function') {
      setFeedback('Use Download Poster or Copy team link below.')
      return
    }
    if (typeof navigator.canShare === 'function' && !navigator.canShare(data)) {
      if (fullShareUrl) {
        try {
          await navigator.share({
            title: `${draft.brand.name} · Marketing Flip`,
            text: `AI just wrote a better ${draft.brand.name} ad in 10s ("${editedAd.headline}") than most teams ship all quarter. Your move:`,
            url: fullShareUrl,
          })
          recordEvent('share_clicked', { channel: 'native' })
          return
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return
        }
      }
      setFeedback('Device file sharing is unavailable here. Use Download Poster or WhatsApp.')
      return
    }
    try {
      await navigator.share(data)
      recordEvent('share_clicked', { channel: 'native' })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setFeedback('Share sheet closed. Use the options below.')
    }
  }

  const canDeviceShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  return (
    <section className="st-wide" aria-labelledby="st-reveal-title">
      <div className="st-nav-row">
        <button type="button" className="st-text-btn st-back" onClick={onBack}>
          ← back to brand DNA
        </button>
        <button type="button" className="st-text-btn st-back" onClick={onStartOver}>
          new brand →
        </button>
      </div>

      <div className="st-stage-head">
        <p className="st-eyebrow st-eyebrow-cherry">
          <span className="st-signal st-signal-cherry" aria-hidden="true" />
          step 3 · {displayDirName}
        </p>
        <h1 id="st-reveal-title" data-stage-title tabIndex={-1}>
          Before → After for <em>{draft.brand.name}</em>
        </h1>
        <p className="st-lead">
          Compare {draft.brand.name}’s real marketing baseline against our mutated concept, tweak the hook, or dare your team.
        </p>
      </div>

      <div className="st-before-after">
        <article className="st-panel st-ba-card">
          <div className="st-dna-head">
            <p className="st-eyebrow">before · real brand marketing</p>
            {draft.brand.before && <span className="st-basis is-user">{draft.brand.before.tone}</span>}
          </div>
          {draft.brand.before && <p className="st-before-quote">“{draft.brand.before.tagline}”</p>}
          <h2>{draft.mutation.before}</h2>
        </article>
        <article className="st-panel st-ba-card is-after">
          <div className="st-dna-head">
            <p className="st-eyebrow st-eyebrow-cherry">after · mutated concept</p>
            {draft.mutationShift && <span className="st-shift-pill">{draft.mutationShift}</span>}
          </div>
          <h2>{draft.mutation.after}</h2>
        </article>
      </div>

      <div className="st-studio-grid">
        <div className="st-poster-column">
          <figure className="st-poster-frame">
            {showUploadedConcept && draft.posterUrl ? (
              <img
                src={draft.posterUrl}
                alt={`${draft.brand.name} — ${displayDirName} unofficial concept poster`}
                className="st-poster-canvas st-poster-art"
              />
            ) : (
              <AdPoster
                canvasRef={canvasRef}
                brandName={draft.brand.name}
                productHint={draft.brand.offer}
                direction={draft.direction}
                ad={editedAd}
                badgeLabel={displayDirName}
                onBlobReady={handleBlobReady}
              />
            )}
            <figcaption>
              <span>{showUploadedConcept ? 'unofficial design concept' : 'instagram 4:5 live edit'}</span>
              <span>{isGeneratedConcept ? 'ai studio concept · 4:5' : showUploadedConcept ? 'curated flip' : '1080 × 1350 px'}</span>
            </figcaption>
            <div className="st-poster-actions">
              <button type="button" className="st-btn st-btn-secondary" onClick={downloadPoster}>
                <span>{showUploadedConcept ? 'Download Concept' : 'Download PNG'}</span>
                <span aria-hidden="true">↓</span>
              </button>
              <button type="button" className="st-btn st-btn-secondary" onClick={() => void copyCaption()}>
                <span>Copy caption</span>
              </button>
              {canDeviceShare && (
                <button type="button" className="st-btn st-btn-secondary" onClick={() => void nativeShareCard()}>
                  <span>Share image</span>
                  <span aria-hidden="true" className="st-arrow">↗</span>
                </button>
              )}
            </div>
          </figure>
        </div>

        <div className="st-editor-column">
          <div className="st-panel st-team-panel st-duel-hero">
            <div className="st-panel-head">
              <p className="st-eyebrow st-eyebrow-cherry">
                <span className="st-signal st-signal-cherry" aria-hidden="true" />
                founder vs. marketing team
              </p>
              <span className="st-shift-pill">20-sec duel</span>
            </div>
            <h2>Think your team can beat this 10s AI hook?</h2>
            <p className="st-muted">
              Drop it in your marketing WhatsApp or Slack. Your team gets 20 seconds to write a sharper counter-hook—then both ads go head-to-head.
            </p>
            <div className="st-duel-bait">
              <span className="st-duel-bait-label">Message preview</span>
              <p>
                “AI just wrote a better {draft.brand.name} ad in 10 seconds (“{editedAd.headline}”) than most marketing teams ship all quarter. Prove it wrong if you can.”
              </p>
            </div>

            {shareError && (
              <p className="st-alert" role="alert">
                {shareError}
              </p>
            )}

            {!fullShareUrl ? (
              <button
                type="button"
                className="st-btn st-btn-cherry st-duel-cta"
                disabled={sharingBusy || !canShare}
                onClick={() => void onCreateTeamShare(currentPayload)}
              >
                <span>{sharingBusy ? 'Generating duel link…' : 'Dare my marketing team'}</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </button>
            ) : (
              <div className="st-share-box">
                <label className="st-field">
                  <span>Team duel link ready</span>
                  <input ref={linkInputRef} value={fullShareUrl} readOnly />
                </label>
                <div className="st-share-buttons">
                  {whatsappUrl && (
                    <a
                      className="st-btn st-btn-cherry"
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => recordEvent('share_clicked', { channel: 'whatsapp' })}
                    >
                      <span>Invite on WhatsApp</span>
                      <span aria-hidden="true" className="st-arrow">↗</span>
                    </a>
                  )}
                  {linkedinUrl && (
                    <a
                      className="st-btn st-btn-secondary"
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => recordEvent('share_clicked', { channel: 'linkedin' })}
                    >
                      <span>Share on LinkedIn</span>
                      <span aria-hidden="true" className="st-arrow">↗</span>
                    </a>
                  )}
                  <button type="button" className="st-btn st-btn-secondary" onClick={() => void copyShareLink()}>
                    <span>Copy link</span>
                  </button>
                  {onOpenLocalShare && sharePath && (
                    <button
                      type="button"
                      className="st-text-btn"
                      onClick={() => {
                        const token = sharePath.split('/').pop() ?? ''
                        onOpenLocalShare({ kind: 'team', token }, currentPayload)
                      }}
                    >
                      Preview team view →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="st-panel st-editor-panel">
            <div className="st-panel-head">
              <h2>Edit Ad Concept Copy</h2>
              {adDirty && (
                <button
                  type="button"
                  className="st-text-btn"
                  onClick={onResetAd}
                >
                  Reset to concept
                </button>
              )}
            </div>

            <label className="st-field">
              <span>Headline</span>
              <input
                type="text"
                maxLength={100}
                value={editedAd.headline}
                onChange={(event) => onAdChange({ ...editedAd, headline: event.target.value })}
              />
            </label>

            <label className="st-field">
              <span>Caption / Body</span>
              <textarea
                rows={3}
                maxLength={170}
                value={editedAd.body}
                onChange={(event) => onAdChange({ ...editedAd, body: event.target.value })}
              />
            </label>

            <label className="st-field">
              <span>Button CTA</span>
              <input
                type="text"
                maxLength={32}
                value={editedAd.cta}
                onChange={(event) => onAdChange({ ...editedAd, cta: event.target.value })}
              />
            </label>

            {!canShare && (
              <p className="st-alert" role="alert">
                Fill in headline, body, and CTA before inviting your team.
              </p>
            )}
          </div>

          <div className="st-panel st-jammie-cta">
            <div className="st-made-with">
              <span className="st-jammie-dot" aria-hidden="true" />
              <span>made with jammie</span>
            </div>
            <h2>Want fresh flips for your brand every morning?</h2>
            <p className="st-muted">
              Jammie reads your store, rivals, and reviews overnight—and wakes you up with ready-to-approve concepts.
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

          {feedback && (
            <p className="st-feedback" role="status">
              {feedback}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
