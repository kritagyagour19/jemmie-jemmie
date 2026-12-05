import { useRef, useState } from 'react'
import { recordEvent } from '../../session.ts'
import {
  sharedCreative,
  studioDirections,
  type AdCopy,
  type BrandDraft,
  type SharePayload,
  type ShareRoute,
  type StudioDirection,
} from '../contract.ts'
import { AdPoster } from './AdPoster.tsx'
import { buildLinkedinShareHref, buildWhatsappHref, directionMeta, isAdCopyValid } from './studioModel.ts'

export function AdEditorStage({
  draft,
  editedAd,
  referralUrl,
  sharingBusy,
  shareError,
  sharePath,
  switchingDirection,
  onAdChange,
  onResetAd,
  onSwitchDirection,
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
  switchingDirection: StudioDirection | null
  onAdChange: (next: AdCopy) => void
  onResetAd: () => void
  onSwitchDirection: (direction: StudioDirection) => void
  onCreateTeamShare: (payload: SharePayload) => Promise<void>
  onOpenLocalShare?: (route: ShareRoute, payload: SharePayload) => void
  onJammieClick?: () => void
  onBack: () => void
  onStartOver: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const linkInputRef = useRef<HTMLInputElement>(null)
  const [pngFile, setPngFile] = useState<File | null>(null)
  const [feedback, setFeedback] = useState('')

  const meta = directionMeta[draft.direction]
  const adDirty =
    editedAd.headline !== draft.ad.headline ||
    editedAd.body !== draft.ad.body ||
    editedAd.cta !== draft.ad.cta
  const canShare = isAdCopyValid(editedAd)

  const currentPayload: SharePayload = {
    kind: 'team',
    creative: sharedCreative({ ...draft, ad: editedAd }),
  }

  const fullShareUrl = sharePath ? new URL(sharePath, location.origin).href : null
  const whatsappUrl = fullShareUrl
    ? buildWhatsappHref(
        `Gave AI 10s on ${draft.brand.name}. Think our marketing team can beat this ad?`,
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

  function downloadPng() {
    const canvas = canvasRef.current
    if (!canvas) return
    const anchor = document.createElement('a')
    const objectUrl = pngFile ? URL.createObjectURL(pngFile) : null
    try {
      anchor.href = objectUrl ?? canvas.toDataURL('image/png')
      anchor.download = pngFile?.name ?? `jammie-${draft.direction}.png`
      document.body.append(anchor)
      anchor.click()
      recordEvent('share_clicked', { channel: 'png' })
      setFeedback('1080 × 1350 Instagram PNG downloaded.')
    } catch {
      setFeedback('PNG download failed. Try again.')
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
    const data: ShareData | null = pngFile
      ? {
          title: `${draft.brand.name} · ${meta.name}`,
          text: fullShareUrl ? `Can you beat this ${draft.brand.name} ad? ${fullShareUrl}` : editedAd.headline,
          files: [pngFile],
        }
      : fullShareUrl
        ? {
            title: `${draft.brand.name} · AI Ad Challenge`,
            text: `Gave AI 10s on ${draft.brand.name}. Think you can beat this hook?`,
            url: fullShareUrl,
          }
        : null
    if (!data || typeof navigator.share !== 'function') {
      setFeedback('Use Download PNG or Copy team link below.')
      return
    }
    if (typeof navigator.canShare === 'function' && !navigator.canShare(data)) {
      if (fullShareUrl) {
        try {
          await navigator.share({
            title: `${draft.brand.name} · AI Ad Challenge`,
            text: `Gave AI 10s on ${draft.brand.name}. Think you can beat this hook?`,
            url: fullShareUrl,
          })
          return
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return
        }
      }
      setFeedback('Device file sharing is unavailable here. Use Download PNG or WhatsApp.')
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
          ← switch direction
        </button>
        <button type="button" className="st-text-btn st-back" onClick={onStartOver}>
          new brand →
        </button>
      </div>

      <div className="st-stage-head">
        <p className="st-eyebrow st-eyebrow-cherry">
          <span className="st-signal st-signal-cherry" aria-hidden="true" />
          step 3 · {meta.name} instagram ad
        </p>
        <h1 id="st-reveal-title" data-stage-title tabIndex={-1}>
          Before → After for <em>{draft.brand.name}</em>
        </h1>
        <p className="st-lead">
          Tweak the ad copy live on the 1080 × 1350 card, then dare your marketing team to beat it.
        </p>
      </div>

      <div className="st-dir-switcher" role="group" aria-label="Try another mutation">
        {studioDirections.map((dir) => (
          <button
            key={dir}
            type="button"
            className={dir === draft.direction ? 'st-chip is-selected' : 'st-chip'}
            disabled={switchingDirection !== null}
            onClick={() => {
              if (dir !== draft.direction) onSwitchDirection(dir)
            }}
          >
            {switchingDirection === dir ? `Mutating ${directionMeta[dir].name}…` : directionMeta[dir].name}
          </button>
        ))}
      </div>

      <div className="st-before-after">
        <article className="st-panel st-ba-card">
          <p className="st-eyebrow">before · original offer</p>
          <h2>{draft.mutation.before}</h2>
        </article>
        <article className="st-panel st-ba-card is-after">
          <p className="st-eyebrow st-eyebrow-cherry">after · mutated angle</p>
          <h2>{draft.mutation.after}</h2>
        </article>
      </div>

      <div className="st-studio-grid">
        <figure className="st-poster-frame">
          <AdPoster
            canvasRef={canvasRef}
            brandName={draft.brand.name}
            direction={draft.direction}
            ad={editedAd}
            onBlobReady={handleBlobReady}
          />
          <figcaption>
            <span>instagram 4:5 creative</span>
            <span>1080 × 1350 px</span>
          </figcaption>
          <div className="st-poster-actions">
            <button type="button" className="st-btn st-btn-secondary" onClick={downloadPng}>
              <span>Download PNG</span>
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

        <div className="st-editor-column">
          <div className="st-panel st-editor-panel">
            <div className="st-panel-head">
              <h2>Edit Instagram Ad</h2>
              {adDirty && (
                <button type="button" className="st-text-btn" onClick={onResetAd}>
                  Reset to AI draft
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

          <div className="st-panel st-insight-panel">
            <p className="st-eyebrow">why this works</p>
            <p>{draft.mutation.rationale}</p>
            <p className="st-eyebrow">first test to run</p>
            <p>{draft.mutation.suggestedTest}</p>
          </div>

          <div className="st-panel st-team-panel">
            <div className="st-panel-head">
              <h2>Challenge your marketing team</h2>
              <span className="st-basis is-inferred">2-way duel</span>
            </div>
            <p className="st-muted">
              Send this AI draft to a teammate or founder. They write their counter-hook and unlock a public AI vs. Team comparison link.
            </p>

            {shareError && (
              <p className="st-alert" role="alert">
                {shareError}
              </p>
            )}

            {!fullShareUrl ? (
              <button
                type="button"
                className="st-btn st-btn-primary"
                disabled={sharingBusy || !canShare}
                onClick={() => void onCreateTeamShare(currentPayload)}
              >
                <span>{sharingBusy ? 'Creating team link…' : 'Create team invite link'}</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </button>
            ) : (
              <div className="st-share-box">
                <label className="st-field">
                  <span>Team invite link</span>
                  <input ref={linkInputRef} value={fullShareUrl} readOnly />
                </label>
                <div className="st-share-buttons">
                  {whatsappUrl && (
                    <a
                      className="st-btn st-btn-primary"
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

          <div className="st-panel st-jammie-cta">
            <div className="st-made-with">
              <span className="st-jammie-dot" aria-hidden="true" />
              <span>made with jammie</span>
            </div>
            <h2>Want fresh drafts for {draft.brand.name} every morning?</h2>
            <p className="st-muted">
              Jammie reads your store, rivals, and reviews overnight—and hands you ready-to-approve ads and reels.
            </p>
            {referralUrl ? (
              <a
                className="st-btn st-btn-cherry"
                href={referralUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onJammieClick?.()}
              >
                <span>Continue to Jammie</span>
                <span aria-hidden="true" className="st-arrow">↗</span>
              </a>
            ) : (
              <>
                <button type="button" className="st-btn st-btn-cherry" disabled>
                  <span>Continue to Jammie</span>
                  <span aria-hidden="true" className="st-arrow">↗</span>
                </button>
                <p className="st-notice">Jammie waitlist link not configured.</p>
              </>
            )}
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
