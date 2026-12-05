import {
  blankProfile, directionKeys, incomingReferral, rounds, takeSnapshot,
  type Direction, type Profile,
} from './domain.ts'

export type Stage = 'landing' | 'quiz' | 'score' | 'profile' | 'mutate' | 'reveal'
export type Game = {
  stage: Stage
  answers: number[]
  draft: Profile
  original: Profile | null
  direction: Direction | null
  referral: string | null
  invitation: string
}

const key = 'jammie-lab:game:v1'
const eventKey = 'jammie-lab:events:v1'
const stages: Stage[] = ['landing', 'quiz', 'score', 'profile', 'mutate', 'reveal']

function makeGame(referral: string | null): Game {
  const invitation = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) =>
    byte.toString(16).padStart(2, '0')).join('')
  return {
    stage: referral ? 'quiz' : 'landing',
    answers: [],
    draft: takeSnapshot(blankProfile),
    original: null,
    direction: null,
    invitation,
    referral,
  }
}

export function loadGame(url: URL): Game {
  const referral = incomingReferral(url)
  try {
    const saved = JSON.parse(localStorage.getItem(referral ? key + ':' + referral : key) || 'null') as Game | null
    if (
      saved && (!referral || saved.referral === referral) && stages.includes(saved.stage)
      && Array.isArray(saved.answers) && saved.answers.length <= rounds.length
      && saved.answers.every((answer, index) => Number.isInteger(answer) && answer >= 0 && answer < rounds[index].options.length)
      && typeof saved.draft?.name === 'string' && typeof saved.draft.offer === 'string'
      && saved.draft.confirmed && typeof saved.invitation === 'string'
      && !((saved.stage === 'mutate' || saved.stage === 'reveal') && !saved.original)
      && !(saved.stage === 'quiz' && saved.answers.length >= rounds.length)
      && !(saved.stage === 'reveal' && (!saved.direction || !directionKeys.includes(saved.direction)))
    ) return saved
  } catch {
    // A denied storage read or an older session still leaves the game playable.
  }
  return makeGame(referral)
}

export function saveGame(game: Game) {
  try {
    localStorage.setItem(game.referral ? key + ':' + game.referral : key, JSON.stringify(game))
  } catch {
    // The current play session can continue without persistence.
  }
}

type EventName =
  | 'studio_loaded'
  | 'brand_submitted'
  | 'referral_visit'
  | 'challenge_completed'
  | 'result_made'
  | 'share_clicked'
  | 'waitlist_clicked'
type EventParams = {
  direction?: string
  channel?: 'card' | 'team' | 'whatsapp' | 'linkedin' | 'copy_link' | 'copy_caption' | 'png' | 'native'
  source?: 'share' | 'direct'
  mode?: 'url' | 'manual'
}
type Event = { name: EventName; at: string; params: EventParams }
type GoogleTag = (...args: unknown[]) => void

let googleTag: GoogleTag | undefined
let loadedRecorded = false
const seenReferrals = new Set<string>()

export function startAnalytics() {
  const id = import.meta.env.VITE_GA_MEASUREMENT_ID
  if (id && /^G-[A-Z0-9]+$/.test(id) && !googleTag) {
    const target = window as Window & { dataLayer?: unknown[] }
    const queue = target.dataLayer ??= []
    googleTag = function () { queue.push(arguments) }
    googleTag('js', new Date())
    googleTag('config', id, { send_page_view: true })
    const script = document.createElement('script')
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
    script.async = true
    document.head.append(script)
  }
  if (!loadedRecorded) {
    loadedRecorded = true
    const fromShare = typeof location !== 'undefined' && new URLSearchParams(location.search).get('from') === 'share'
    recordEvent('studio_loaded', { source: fromShare ? 'share' : 'direct' })
  }
}

export function recordEvent(name: EventName, params: EventParams = {}) {
  const event: Event = { name, at: new Date().toISOString(), params }
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(eventKey) || '[]')
    const events = Array.isArray(stored) ? stored.slice(-199) : []
    localStorage.setItem(eventKey, JSON.stringify([...events, event]))
  } catch {
    // Analytics never interrupts play, sharing, or the outbound link.
  }
  googleTag?.('event', name, params)
}

export function recordReferral(code: string) {
  if (seenReferrals.has(code)) return
  seenReferrals.add(code)
  try {
    const key = 'jammie-lab:referral:' + code
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    // Fall back to the in-memory check for this page load.
  }
  recordEvent('referral_visit', { source: 'share' })
}
