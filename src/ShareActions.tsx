import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { teamInvitation, type Direction } from './domain.ts'
import { recordEvent } from './session.ts'

type Channel = 'card' | 'team'

export default function ShareActions({ name, direction, invitation, file, canvasRef, onReplay }: {
  name: string
  direction: Direction
  invitation: string
  file: File | null
  canvasRef: RefObject<HTMLCanvasElement | null>
  onReplay: () => void
}) {
  const [panel, setPanel] = useState<Channel | null>(null)
  const [feedback, setFeedback] = useState('')
  const panelTitle = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const linkInput = useRef<HTMLInputElement>(null)
  const { link, whatsapp, shareData } = teamInvitation(new URL(location.href), invitation)
  const nativeData = panel === 'team' ? shareData : file ? { title: name, files: [file] } : null
  const nativeAvailable = nativeData && typeof navigator.share === 'function'
    && (typeof navigator.canShare !== 'function' || navigator.canShare(nativeData))

  useEffect(() => {
    if (panel) panelTitle.current?.focus()
  }, [panel])

  function open(channel: Channel, event: MouseEvent<HTMLButtonElement>) {
    trigger.current = event.currentTarget
    recordEvent('share_clicked', { channel })
    setFeedback('')
    if (panel === channel) panelTitle.current?.focus()
    else setPanel(channel)
  }

  function close() {
    setPanel(null)
    setFeedback('')
    trigger.current?.focus()
  }

  async function shareWithDevice() {
    if (!nativeData || !nativeAvailable) return
    setFeedback('')
    try {
      await navigator.share(nativeData)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setFeedback('Device sharing is unavailable. Use one of the options below.')
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setFeedback('Challenge link copied.')
    } catch {
      linkInput.current?.focus()
      linkInput.current?.select()
      setFeedback('Link selected. Copy it from the field.')
    }
  }

  function download() {
    const canvas = canvasRef.current
    if (!canvas) return
    const anchor = document.createElement('a')
    const objectUrl = file ? URL.createObjectURL(file) : null
    try {
      anchor.href = objectUrl ?? canvas.toDataURL('image/png')
      anchor.download = file?.name ?? 'jammie-' + direction + '.png'
      document.body.append(anchor)
      anchor.click()
      setFeedback('PNG download started.')
    } catch {
      setFeedback('The PNG export couldn’t start. Try again.')
    } finally {
      anchor.remove()
      if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    }
  }

  return (
    <>
      <div className="reveal-actions">
        <button className="button secondary" onClick={onReplay}>Mutate again <span aria-hidden="true">↻</span></button>
        <button className="button secondary" aria-expanded={panel === 'card'} aria-controls={panel === 'card' ? 'share-options' : undefined}
          onClick={(event) => open('card', event)}>Share card <span aria-hidden="true">↗</span></button>
        <button className="button secondary" aria-expanded={panel === 'team'} aria-controls={panel === 'team' ? 'share-options' : undefined}
          onClick={(event) => open('team', event)}>Challenge my team <span aria-hidden="true">↗</span></button>
        <button className="button secondary" onClick={download}>Download PNG <span aria-hidden="true">↓</span></button>
      </div>
      {panel && (
        <section className="panel share-panel" id="share-options" aria-labelledby="share-options-title"
          onKeyDown={(event) => { if (event.key === 'Escape') close() }}>
          <h2 id="share-options-title" ref={panelTitle} tabIndex={-1}>{panel === 'card' ? 'Share your ad' : 'Send a team challenge'}</h2>
          <p>{panel === 'card' ? 'Share the PNG or download it to attach to a post. Use the challenge link to invite friends to play.' : 'The link takes teammates straight to round one.'}</p>
          {nativeAvailable && <button className="button secondary" onClick={() => void shareWithDevice()}>Share with device <span aria-hidden="true">↗</span></button>}
          <label className="field">Challenge link<input ref={linkInput} value={link} readOnly /></label>
          <div className="share-options">
            <a className="button secondary" href={whatsapp} target="_blank" rel="noopener noreferrer">Invite on WhatsApp <span aria-hidden="true">↗</span></a>
            <button className="button secondary" onClick={() => void copyLink()}>Copy link</button>
            <button className="text-button" onClick={close}>Close</button>
          </div>
        </section>
      )}
      <p role="status" className="share-feedback">{feedback}</p>
    </>
  )
}
