import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  brandTypes, compactTraits, directionKeys, directions, extraTraits, generateMutation, goals,
  inviteUrl, officialReferralUrl, rounds, sampleProfile, scoreAnswers, scoreTitles,
  suggestTrait, takeSnapshot, traits, type Direction, type Profile, type Trait,
} from './domain.ts'
import { loadGame, recordEvent, recordReferral, saveGame, startAnalytics, type Stage } from './session.ts'
import { Creative, Helix } from './visuals.tsx'

const jammieUrl = officialReferralUrl(import.meta.env.VITE_JAMMIE_REFERRAL_URL)
const stepNames = ['challenge', 'brand dna', 'mutation', 'reveal']
const stepFor: Record<Stage, number> = { landing: -1, quiz: 0, score: 0, profile: 1, mutate: 2, reveal: 3 }
const directionSymbols: Record<Direction, string> = { cult: '◉', luxury: '◇', chaos: '✴', unfiltered: '↗' }

function Arrow() {
  return <span aria-hidden="true" className="arrow">↗</span>
}

function StepHeader({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <div className="step-header">
      <p className="eyebrow"><span className="signal" />{label}</p>
      <h1 tabIndex={-1} data-stage-title>{title}</h1>
      {children && <p className="step-copy">{children}</p>}
    </div>
  )
}

function LabHeader({ stage }: { stage: Stage }) {
  return (
    <header className="lab-header">
      <div className="identity">
        <span className="jammie-wordmark">jammie<span>.</span></span>
        <span className="identity-label">brand mutation lab</span>
      </div>
      {stage === 'landing' ? (
        <span className="header-note"><span className="signal" /> a game for brand builders</span>
      ) : (
        <ol className="journey" aria-label="Game progress">
          {stepNames.map((name, index) => (
            <li key={name} className={index <= stepFor[stage] ? 'journey-active' : ''} aria-current={index === stepFor[stage] ? 'step' : undefined}>
              <span aria-hidden="true" className="journey-dot" />{name}
            </li>
          ))}
        </ol>
      )}
    </header>
  )
}

function Landing({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="landing" aria-labelledby="landing-title">
      <div className="hero-panel">
        <div className="hero-content">
          <p className="eyebrow"><span className="signal" /> the marketing challenge</p>
          <h1 id="landing-title" data-stage-title tabIndex={-1}>
            Think you know <em>marketing?</em>
          </h1>
          <p className="hero-copy">Three quick rounds. One unexpected ad for your brand.</p>
          <button className="button primary hero-button" onClick={onEnter}>Enter the Lab <Arrow /></button>
        </div>
        <div className="hero-art">
          <Helix />
        </div>
      </div>
      <div className="hero-details">
        <span><span aria-hidden="true">◷</span> about 1 minute</span>
        <span><span aria-hidden="true">◇</span> made for your brand</span>
        <span><span aria-hidden="true">↓</span> take your ad with you</span>
      </div>
    </section>
  )
}

function Quiz({ index, onAnswer }: { index: number; onAnswer: (answer: number) => void }) {
  const round = rounds[index]
  return (
    <section className="narrow quiz">
      <div className="round-progress" aria-label={'Round ' + (index + 1) + ' of ' + rounds.length}>
        {rounds.map((item, part) => <span key={item.name} className={part <= index ? 'filled' : ''} />)}
      </div>
      <StepHeader label={'round ' + (index + 1) + ' / ' + rounds.length + ' · ' + round.name} title={round.question}>
        {round.context}
      </StepHeader>
      {'figures' in round && (
        <dl className="figures">
          {round.figures.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
      {'ad' in round && <blockquote className="sample-ad">{round.ad}</blockquote>}
      <div className="choices">
        {round.options.map((option, answer) => (
          <button className="choice" key={option} onClick={() => onAnswer(answer)}>
            <span className="choice-letter" aria-hidden="true">{'ABC'[answer]}</span>
            <span>{option}</span>
            <Arrow />
          </button>
        ))}
      </div>
    </section>
  )
}

function Score({ answers, onAdvance }: { answers: number[]; onAdvance: () => void }) {
  const score = scoreAnswers(answers)
  return (
    <section className="narrow">
      <div className="score-mark" aria-label={score + ' out of ' + rounds.length}>{score}<span> / {rounds.length}</span></div>
      <StepHeader label="challenge complete" title={scoreTitles[score]}>Now give your own brand a different angle.</StepHeader>
      <div className="answer-list panel">
        {rounds.map((round, index) => {
          const correct = answers[index] === round.answer
          return (
            <div className="answer" key={round.name}>
              <span className={correct ? 'answer-mark correct' : 'answer-mark missed'} aria-hidden="true">{correct ? '✓' : '–'}</span>
              <div><h2>{round.name} <small>{correct ? 'correct' : 'missed'}</small></h2><p>{round.explanation}</p></div>
            </div>
          )
        })}
      </div>
      <button className="button primary" onClick={onAdvance}>Flip my brand <Arrow /></button>
    </section>
  )
}

function TraitField({ trait, profile, onChange }: { trait: Trait; profile: Profile; onChange: (value: string) => void }) {
  const value = profile.confirmed[trait] ?? ''
  const suggestion = suggestTrait(trait, profile)
  const state = value.trim() ? 'provided' : suggestion ? 'suggestion' : 'unknown'
  return (
    <div className="trait-field">
      <label htmlFor={'trait-' + trait}>{traits[trait]}</label>
      <span id={'status-' + trait} className={'trait-status ' + state}>{profile.sample && state === 'provided' ? 'sample' : state}</span>
      <input id={'trait-' + trait} aria-describedby={'status-' + trait} maxLength={120} value={value}
        placeholder={suggestion || 'Add if you know it'} onChange={(event) => onChange(event.target.value)} />
      {state === 'suggestion' && <button type="button" className="text-button suggestion-button" onClick={() => onChange(suggestion)}>Use suggestion</button>}
    </div>
  )
}

function BrandProfile({ profile, onChange, onSubmit, onBack }: {
  profile: Profile; onChange: (profile: Profile) => void; onSubmit: () => void; onBack: () => void
}) {
  const [error, setError] = useState('')
  function changeCore(key: 'name' | 'offer', value: string) {
    setError('')
    onChange({ ...profile, [key]: value, ...(profile.sample ? { sample: false, confirmed: {} } : {}) })
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile.name.trim() || !profile.offer.trim()) {
      setError('Add a brand name and a one-line offer to continue.')
      return
    }
    onSubmit()
  }
  function editTrait(trait: Trait, value: string) {
    onChange({ ...profile, confirmed: { ...profile.confirmed, [trait]: value } })
  }
  return (
    <section className="narrow">
      <button className="text-button back" onClick={onBack}>← back to score</button>
      <StepHeader label="brand dna" title="What are we flipping?">Tell us what you make. A line is enough.</StepHeader>
      <form onSubmit={submit} className="profile-form">
        <div className="panel form-panel">
          <div className="form-topline">
            <button type="button" className="text-button sample-link" onClick={() => { setError(''); onChange(takeSnapshot(sampleProfile)) }}>Try a sample brand <Arrow /></button>
            {profile.sample && <span className="trait-status suggestion" role="status">fictional example</span>}
          </div>
          <label className="field">Brand or creator name
            <input required maxLength={48} placeholder="e.g. Pocket Orbit" value={profile.name} onChange={(event) => changeCore('name', event.target.value)} />
          </label>
          <label className="field">One-line offer
            <textarea required rows={2} maxLength={160} placeholder="e.g. Refillable pocket notebooks for sketches on the go." value={profile.offer} onChange={(event) => changeCore('offer', event.target.value)} />
          </label>
          <fieldset><legend>Campaign goal</legend><div className="chips">
            {goals.map((goal) => <button type="button" key={goal} className="chip" aria-pressed={goal === profile.goal} onClick={() => onChange({ ...profile, goal })}>{goal}</button>)}
          </div></fieldset>
          <fieldset><legend>Brand type <small>optional</small></legend><div className="chips">
            {brandTypes.map((type) => <button type="button" key={type} className="chip" aria-pressed={type === profile.type} onClick={() => onChange({ ...profile, type: type === profile.type ? '' : type })}>{type}</button>)}
          </div></fieldset>
        </div>
        <div className="panel form-panel">
          <div className="section-heading"><h2>Your DNA preview</h2><span className="muted">optional edits</span></div>
          <div className="trait-grid">
            {compactTraits.map((trait) => <TraitField key={trait} trait={trait} profile={profile} onChange={(value) => editTrait(trait, value)} />)}
          </div>
          <details className="traits-details">
            <summary>View all 12 traits</summary>
            <p className="muted">The four above and eight more below. Suggestions only become part of your profile when you use them.</p>
            <div className="trait-grid">
              {extraTraits.map((trait) => <TraitField key={trait} trait={trait} profile={profile} onChange={(value) => editTrait(trait, value)} />)}
            </div>
          </details>
        </div>
        {error && <p role="alert" className="notice">{error}</p>}
        <button className="button primary" type="submit">Choose a mutation <Arrow /></button>
      </form>
    </section>
  )
}

function MutationPicker({ profile, onChoose, onBack }: { profile: Profile; onChoose: (direction: Direction) => void; onBack: () => void }) {
  return (
    <section className="narrow">
      <button className="text-button back" onClick={onBack}>← back to brand dna</button>
      <StepHeader label="the mutation" title="Pick a different angle.">{profile.name} keeps its offer. You choose how to tell the story.</StepHeader>
      <div className="directions">
        {directionKeys.map((key) => (
          <button key={key} className={'direction direction-' + key} onClick={() => onChoose(key)}>
            <span aria-hidden="true" className="direction-symbol">{directionSymbols[key]}</span>
            <span><strong>{directions[key].name}</strong><small>{directions[key].summary}</small></span>
            <Arrow />
          </button>
        ))}
      </div>
      <p className="template-note"><span className="signal" /> lab template · based on your offer and goal</p>
    </section>
  )
}

function Reveal({ profile, direction, invitation, onReplay }: {
  profile: Profile; direction: Direction; invitation: string; onReplay: () => void
}) {
  const mutation = generateMutation(profile, direction)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [sharePanel, setSharePanel] = useState<'card' | 'team' | null>(null)
  const [feedback, setFeedback] = useState('')
  const linkInput = useRef<HTMLInputElement>(null)
  const link = inviteUrl(new URL(location.href), invitation)
  const whatsapp = 'https://wa.me/?text=' + encodeURIComponent('Can you beat my three rounds in the Jammie Brand Mutation Lab? ' + link)

  function onCreative(blob: Blob) {
    const fileName = (profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand') + '-' + direction + '.png'
    setFile(new File([blob], fileName, { type: 'image/png' }))
  }

  function savePng() {
    const canvas = canvasRef.current
    if (!canvas) return
    const anchor = document.createElement('a')
    const objectUrl = file ? URL.createObjectURL(file) : null
    anchor.href = objectUrl ?? canvas.toDataURL('image/png')
    anchor.download = file?.name ?? 'jammie-mutation.png'
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    setFeedback('PNG downloaded.')
  }

  async function share(channel: 'card' | 'team') {
    recordEvent('share_clicked', { channel })
    setFeedback('')
    const cardData = file ? { title: profile.name, files: [file] } : null
    const teamData = { title: 'Jammie Brand Mutation Lab', text: 'Three quick rounds. Can you beat my score?', url: link }
    const data = channel === 'card' ? cardData : teamData
    if (data && navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data)
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    setSharePanel(channel)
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

  return (
    <section className="reveal">
      <StepHeader label={'the reveal · ' + directions[direction].name} title="Before → After">One offer. A different way to tell it.</StepHeader>
      <div className="comparison">
        <article className="panel comparison-box"><p className="eyebrow">before · original offer</p><h2>{profile.offer}</h2></article>
        <article className="panel comparison-box after"><p className="eyebrow">after · {directions[direction].tone}</p><h2>{mutation.headline}</h2></article>
      </div>
      <div className="reveal-layout">
        <figure className="creative-preview">
          <Creative canvasRef={canvasRef} profile={profile} direction={direction} mutation={mutation} onCreative={onCreative} />
          <figcaption><span>ad preview</span><span>1080 × 1350 px</span></figcaption>
        </figure>
        <div className="reveal-details">
          <div className="panel conversion">
            <div className="made-with"><span className="jammie-dot" /> made with jammie</div>
            <h2>More ideas for {profile.name}?</h2>
            <p>Take your brand to Jammie for more campaign ideas and drafts.</p>
            {jammieUrl ? (
              <a className="button primary cherry" href={jammieUrl} target="_blank" rel="noopener noreferrer"
                onClick={() => recordEvent('waitlist_clicked')}>Continue to Jammie <Arrow /></a>
            ) : (
              <>
                <button className="button primary cherry" disabled>Continue to Jammie <Arrow /></button>
                <p className="notice">Jammie signup link not configured.</p>
              </>
            )}
          </div>
          <div className="panel campaign">
            <p className="eyebrow">campaign idea</p><p>{mutation.campaign}</p>
            <p className="eyebrow">trade-off</p><p>{mutation.tradeoff}</p>
            {(profile.confirmed.values || profile.confirmed.usp) && (
              <details><summary>Kept from your original DNA</summary>
                <dl className="guardrails">
                  {profile.confirmed.values && <><dt>Values</dt><dd>{profile.confirmed.values}</dd></>}
                  {profile.confirmed.usp && <><dt>USP</dt><dd>{profile.confirmed.usp}</dd></>}
                </dl>
              </details>
            )}
            <p className="template-note"><span className="signal" /> lab template</p>
          </div>
        </div>
      </div>
      <div className="reveal-actions">
        <button className="button secondary" onClick={onReplay}>Mutate again <span aria-hidden="true">↻</span></button>
        <button className="button secondary" onClick={() => void share('card')}>Share card <Arrow /></button>
        <button className="button secondary" onClick={() => void share('team')}>Challenge my team <Arrow /></button>
        <button className="button secondary" onClick={savePng}>Download PNG <span aria-hidden="true">↓</span></button>
      </div>
      {sharePanel && (
        <div className="panel share-panel" aria-label="Sharing options">
          <h2>{sharePanel === 'card' ? 'Share your ad' : 'Send a team challenge'}</h2>
          {sharePanel === 'card' && <p>Download the card to attach it to your post. Send the game link so friends can make their own.</p>}
          <label className="field">Challenge link<input ref={linkInput} value={link} readOnly /></label>
          <div className="share-options">
            <a className="button secondary" href={whatsapp} target="_blank" rel="noopener noreferrer">Invite on WhatsApp <Arrow /></a>
            <button className="button secondary" onClick={() => void copyLink()}>Copy link</button>
            <button className="text-button" onClick={() => setSharePanel(null)}>Close</button>
          </div>
        </div>
      )}
      <p role="status" className="share-feedback">{feedback}</p>
    </section>
  )
}

export default function App() {
  const [game, setGame] = useState(() => loadGame(new URL(location.href)))
  const stage = game.stage
  const focused = stage + (stage === 'quiz' ? game.answers.length : '')
  const main = useRef<HTMLElement>(null)

  useEffect(() => { startAnalytics() }, [])
  useEffect(() => { saveGame(game) }, [game])
  useEffect(() => { if (game.referral) recordReferral(game.referral) }, [game.referral])
  useEffect(() => {
    if (focused === 'landing') return
    window.scrollTo(0, 0)
    main.current?.querySelector<HTMLElement>('[data-stage-title]')?.focus({ preventScroll: true })
  }, [focused])

  function go(next: Stage) { setGame((current) => ({ ...current, stage: next })) }
  function answer(option: number) {
    const index = game.answers.length
    if (index === rounds.length - 1) recordEvent('challenge_completed', { source: game.referral ? 'share' : 'direct' })
    setGame((current) => {
      if (current.stage !== 'quiz' || index !== current.answers.length) return current
      const answers = [...current.answers, option]
      return { ...current, answers, stage: answers.length === rounds.length ? 'score' : 'quiz' }
    })
  }
  function submitProfile() {
    setGame((current) => ({ ...current, original: takeSnapshot(current.draft), stage: 'mutate' }))
  }
  function choose(direction: Direction) {
    recordEvent('result_made', { direction, source: game.referral ? 'share' : 'direct' })
    setGame((current) => ({ ...current, direction, stage: 'reveal' }))
  }

  return (
    <div className={'app-shell stage-' + stage}>
      <LabHeader stage={stage} />
      <main id="main" ref={main} key={stage}>
        {stage === 'landing' && <Landing onEnter={() => go('quiz')} />}
        {stage === 'quiz' && <Quiz index={game.answers.length} onAnswer={answer} />}
        {stage === 'score' && <Score answers={game.answers} onAdvance={() => go('profile')} />}
        {stage === 'profile' && <BrandProfile profile={game.draft}
          onChange={(draft) => setGame((current) => ({ ...current, draft }))} onBack={() => go('score')} onSubmit={submitProfile} />}
        {stage === 'mutate' && game.original && <MutationPicker profile={game.original} onChoose={choose} onBack={() => go('profile')} />}
        {stage === 'reveal' && game.original && game.direction && <Reveal profile={game.original} direction={game.direction} invitation={game.invitation} onReplay={() => go('mutate')} />}
      </main>
    </div>
  )
}
