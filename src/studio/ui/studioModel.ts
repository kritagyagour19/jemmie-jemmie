import {
  studioErrorCodes,
  studioSharePath,
  traitKeys,
  type AdCopy,
  type BrandDraft,
  type BrandInput,
  type BrandProfile,
  type BrandTrait,
  type SharePayload,
  type ShareRoute,
  type StudioApi,
  type StudioDirection,
  type StudioErrorCode,
  type TraitKey,
} from '../contract.ts'

export type DirectionMeta = {
  id: StudioDirection
  name: string
  tag: string
  summary: string
  hint: string
  background: string
  surface: string
  ink: string
  accent: string
  mutedInk: string
}

export const directionMeta: Record<StudioDirection, DirectionMeta> = {
  premium: {
    id: 'premium',
    name: '2× Premium',
    tag: '01 / EDITORIAL',
    summary: 'Make it feel scarce, considered, and worth twice the price.',
    hint: 'Tighten the craft, slow down the copy, lead with restraint.',
    background: '#22182b',
    surface: '#2f213b',
    ink: '#fff4e2',
    accent: '#f0ba90',
    mutedInk: '#dfd0c7',
  },
  'new-audience': {
    id: 'new-audience',
    name: 'New Audience',
    tag: '02 / CROSSOVER',
    summary: 'Keep the exact offer, drop it into an unexpected crowd.',
    hint: 'Reframe who it is for and why they need it today.',
    background: '#122c2a',
    surface: '#193b38',
    ink: '#e7fff9',
    accent: '#83f2c6',
    mutedInk: '#b7dfd5',
  },
  playful: {
    id: 'playful',
    name: 'Playful Twist',
    tag: '03 / UNFILTERED',
    summary: 'Say the quiet part out loud with wit and zero corporate gloss.',
    hint: 'Hook the thumb in 0.8s with charm instead of polish.',
    background: '#2c1724',
    surface: '#3b1f2f',
    ink: '#fff2ee',
    accent: '#ff8398',
    mutedInk: '#e8c4ca',
  },
}

export const traitLabels: Record<TraitKey, string> = {
  personality: 'Personality',
  values: 'Values',
  positioning: 'Positioning',
  usp: 'USP',
  tone: 'Tone of voice',
  communication: 'Communication style',
  visual: 'Visual identity',
  content: 'Content personality',
  audience: 'Target audience',
  needs: 'Customer needs',
  connection: 'Emotional connection',
  ambition: 'Brand ambition',
}

export const compactTraitKeys: TraitKey[] = ['positioning', 'usp', 'audience', 'tone']

export const sampleBrands: Array<{ label: string; url: string; name: string; offer: string }> = [
  {
    label: 'Amazon',
    url: 'https://amazon.com',
    name: 'Amazon',
    offer: 'Everything store with fast delivery, cloud infrastructure, and everyday essentials.',
  },
  {
    label: 'Facebook',
    url: 'https://facebook.com',
    name: 'Facebook',
    offer: 'Social network connecting people, communities, and local marketplaces worldwide.',
  },
  {
    label: 'upGrad',
    url: 'https://upgrad.com',
    name: 'upGrad',
    offer: 'Online higher education and career upskilling programs built for working professionals.',
  },
]

export function normalizeBrandUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const withProtocol = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withProtocol)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    if (!url.hostname.includes('.') || url.hostname.startsWith('.') || url.hostname.endsWith('.')) return null
    return url.href
  } catch {
    return null
  }
}

export function inferBrandNameFromUrl(raw: string): string {
  const normalized = normalizeBrandUrl(raw)
  if (!normalized) return ''
  try {
    const host = new URL(normalized).hostname.replace(/^www\./i, '')
    const stem = host.split('.')[0] ?? ''
    if (!stem) return ''
    return stem
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')
  } catch {
    return ''
  }
}

export class StudioApiError extends Error {
  readonly code: StudioErrorCode
  constructor(code: StudioErrorCode, message?: string) {
    super(message ?? code)
    this.code = code
  }
}

export function extractErrorCode(err: unknown): StudioErrorCode | null {
  if (!err || typeof err !== 'object') return null
  const maybeCode = (err as { code?: unknown }).code
  if (typeof maybeCode === 'string' && (studioErrorCodes as readonly string[]).includes(maybeCode)) {
    return maybeCode as StudioErrorCode
  }
  return null
}

export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError'
}

export function friendlyErrorMessage(err: unknown, fallback: string): { code: StudioErrorCode | null; message: string } {
  const code = extractErrorCode(err)
  switch (code) {
    case 'INVALID_INPUT':
      return { code, message: 'Check that the website URL or brand details are complete and try again.' }
    case 'BRAND_UNREADABLE':
      return { code, message: 'We could not read that website automatically. Switch to manual entry below—takes 5 seconds.' }
    case 'GENERATION_UNAVAILABLE':
      return { code, message: 'The creative engine hit a hiccup. Please try generating again.' }
    case 'RATE_LIMITED':
      return { code, message: 'Too many requests right now. Pause a few seconds and try again.' }
    case 'SHARE_UNAVAILABLE':
      return { code, message: 'Sharing is temporarily unavailable. You can still download the 1080 × 1350 PNG.' }
    case 'SHARE_NOT_FOUND':
      return { code, message: 'This shared link could not be found or has expired.' }
    default:
      return { code: null, message: fallback }
  }
}

export const DEFAULT_JAMMIE_URL = 'https://jammie.ai/'

/** Returns the configured referral URL or falls back to Jammie's main site. */
export function resolveJammieUrl(referralUrl: string | null | undefined): string {
  return referralUrl || DEFAULT_JAMMIE_URL
}

export function buildWhatsappHref(text: string, url: string): string {
  return 'https://wa.me/?text=' + encodeURIComponent(`${text}\n\n${url}`.trim())
}

export function buildLinkedinShareHref(url: string): string {
  return 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url)
}

export function isAdCopyValid(ad: AdCopy): boolean {
  return ad.headline.trim().length > 0 && ad.body.trim().length > 0 && ad.cta.trim().length > 0
}

function makeUuidV4(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0')
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-8${hex().slice(1)}-${hex()}${hex()}${hex()}`
}

function buildMockTraits(name: string, offer: string, fromUrl: boolean): BrandTrait[] {
  const basis = fromUrl ? 'website' : 'user'
  const inferred = 'inferred' as const
  const lowerOffer = offer.toLowerCase()
  const isBeverage = /coffee|tea|drink|decaf|roast|chai/.test(lowerOffer)
  const isDesk = /desk|notebook|planter|office|work/.test(lowerOffer)

  const defaults: Record<TraitKey, { value: string; basis: BrandTrait['basis'] }> = {
    personality: { value: isBeverage ? 'Warm, sharp, slightly nocturnal' : 'Practical with quiet design taste', basis: inferred },
    values: { value: 'Built to be used daily, never disposable', basis },
    positioning: { value: `Everyday utility for ${name} loyalists`, basis },
    usp: { value: offer, basis },
    tone: { value: 'Clear, direct, free of hype', basis: inferred },
    communication: { value: 'Leads with one tangible product moment', basis: inferred },
    visual: { value: 'Tactile close-ups and clean contrast', basis: inferred },
    content: { value: 'Short proof clips and behind-the-scenes detail', basis: inferred },
    audience: { value: isDesk ? 'Builders, designers, and desk-bound makers' : 'Curious buyers tired of generic defaults', basis: inferred },
    needs: { value: 'Something dependable that earns a spot in their routine', basis: inferred },
    connection: { value: 'Quiet pride in picking the thoughtful option', basis: inferred },
    ambition: { value: `Become the word-of-mouth pick in ${name}'s category`, basis: inferred },
  }

  return traitKeys.map((key) => ({ key, value: defaults[key].value, basis: defaults[key].basis }))
}

export function createMockStudioApi(options?: { delayMs?: number; initialShares?: Record<string, SharePayload> }): StudioApi {
  const delayMs = options?.delayMs ?? 380
  const store = new Map<string, SharePayload>(Object.entries(options?.initialShares ?? {}))

  function wait(signal?: AbortSignal): Promise<void> {
    if (delayMs <= 0) return Promise.resolve()
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Aborted', 'AbortError'))
        return
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort)
        resolve()
      }, delayMs)
      function onAbort() {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      }
      signal?.addEventListener('abort', onAbort, { once: true })
    })
  }

  return {
    async readBrand(input: BrandInput, signal?: AbortSignal): Promise<BrandProfile> {
      await wait(signal)
      if ('url' in input) {
        const normalized = normalizeBrandUrl(input.url)
        if (!normalized) throw new StudioApiError('INVALID_INPUT', 'Enter a valid website URL.')
        if (/blocked|unreadable|fail/i.test(normalized)) {
          throw new StudioApiError('BRAND_UNREADABLE', 'Unable to fetch site content.')
        }
        const knownMockBrands: Record<string, { name: string; offer: string; detail: string }> = {
          nike: {
            name: 'Nike',
            offer: 'Performance running shoes, signature sneakers, and athletic footwear engineered for speed and street style.',
            detail: 'Flagship running shoes, Air sneakers, and breathable athletic footwear from nike.com.',
          },
          adidas: {
            name: 'Adidas',
            offer: 'Three-stripe sneakers, running shoes, and everyday sport footwear built for track and street.',
            detail: 'Signature sneakers, Ultraboost running shoes, and Originals footwear from adidas.com.',
          },
          puma: {
            name: 'Puma',
            offer: 'Motorsport sneakers, lightweight running shoes, and bold athletic footwear.',
            detail: 'Classic suede sneakers and fast-paced sport footwear from puma.com.',
          },
          starbucks: {
            name: 'Starbucks',
            offer: 'Handcrafted espresso drinks, cold brew coffee, and seasonal iced beverages.',
            detail: 'Signature roasted coffee beans, iced lattes, and morning cafe drinks from starbucks.com.',
          },
          spotify: {
            name: 'Spotify',
            offer: 'Personalized music streaming, curated audio playlists, and podcasts tailored to every mood.',
            detail: 'On-demand audio streaming and algorithmic mixes from spotify.com.',
          },
          stripe: {
            name: 'Stripe',
            offer: 'Global payments software and checkout infrastructure for internet businesses.',
            detail: 'Online payments, global billing, and checkout APIs from stripe.com.',
          },
          shopify: {
            name: 'Shopify',
            offer: 'All-in-one e-commerce store builder, online checkout, and merchant tools.',
            detail: 'Direct-to-consumer storefront and Shop Pay checkout platform from shopify.com.',
          },
          notion: {
            name: 'Notion',
            offer: 'Connected workspace for team docs, wikis, projects, and AI notes.',
            detail: 'Collaborative workspace for notes and product roadmaps from notion.so.',
          },
          zara: {
            name: 'Zara',
            offer: 'Runway-inspired outerwear, tailored coats, and modern everyday clothing.',
            detail: 'Seasonal tailoring, jackets, and everyday wardrobe staples from zara.com.',
          },
        }
        const host = new URL(normalized).hostname.replace(/^www\./, '').toLowerCase()
        const hostStem = host.split('.')[0] ?? ''
        const known = knownMockBrands[hostStem]
        const matched =
          sampleBrands.find((sample) => normalized.includes(new URL(sample.url).hostname)) ??
          (normalized.includes('pocketorbit.example')
            ? {
                name: 'Pocket Orbit',
                offer: 'Refillable pocket notebooks built for messy sketches on the move.',
              }
            : known)
        const name = matched?.name ?? (inferBrandNameFromUrl(normalized) || 'Studio Brand')
        const offer = matched?.offer ?? `Thoughtfully crafted products and signature experiences from ${host}.`
        const detail = known?.detail ?? `Read hero headline and product summary from ${host}`
        return {
          name,
          offer,
          evidence: {
            detail,
            sourceUrl: normalized,
          },
          traits: buildMockTraits(name, offer, true),
        }
      }
      const name = input.name.trim()
      const offer = input.offer.trim()
      if (!name || !offer) throw new StudioApiError('INVALID_INPUT', 'Brand name and offer are required.')
      return {
        name,
        offer,
        evidence: null,
        traits: buildMockTraits(name, offer, false),
      }
    },

    async createDraft(brand: BrandProfile, direction: StudioDirection, signal?: AbortSignal): Promise<BrandDraft> {
      await wait(signal)
      const mutations: Record<StudioDirection, BrandDraft['mutation'] & { ad: AdCopy }> = {
        premium: {
          before: brand.offer,
          after: `${brand.name}, stripped to the detail that justifies twice the price.`,
          rationale: 'Luxury buyers distrust loud claims. Slowing down the frame and naming one tactile material detail raises perceived value fast.',
          suggestedTest: 'Run a 4:5 macro-detail Instagram post against your current broad product shot.',
          ad: {
            headline: `Made for the five percent who notice ${brand.name}.`,
            body: `${brand.offer} No seasonal gimmicks—just the version you keep on your desk for years.`,
            cta: 'Explore the edition',
          },
        },
        'new-audience': {
          before: brand.offer,
          after: `Sell ${brand.name} to the crowd that never knew they were the buyer.`,
          rationale: 'Your core category is crowded with lookalike ads. Reframing the exact same offer around a fresh daily ritual unlocks cheaper attention.',
          suggestedTest: 'Test this hook in front of an adjacent hobbyist audience for 48 hours.',
          ad: {
            headline: `Not another generic gift. Meet ${brand.name}.`,
            body: `${brand.offer} Built for the late-night planners, commuters, and chronic over-packers.`,
            cta: 'See how it fits',
          },
        },
        playful: {
          before: brand.offer,
          after: `Say the painfully honest thing about ${brand.name} before your customer scrolls.`,
          rationale: 'Polite brand copy sounds invisible in a feed. Naming the real human annoyance first earns the click.',
          suggestedTest: 'Pin this headline as a story card and compare replies against your safest ad.',
          ad: {
            headline: `${brand.name}: finally, less chaos and zero cringe.`,
            body: `${brand.offer} Because your current setup was held together by willpower and three sticky notes.`,
            cta: 'Try it once',
          },
        },
      }
      const chosen = mutations[direction]
      return {
        brand,
        direction,
        mutation: {
          before: chosen.before,
          after: chosen.after,
          rationale: chosen.rationale,
          suggestedTest: chosen.suggestedTest,
        },
        ad: chosen.ad,
      }
    },

    async createShare(payload: SharePayload, signal?: AbortSignal): Promise<{ path: string }> {
      await wait(signal)
      const token = makeUuidV4()
      const path = studioSharePath({ kind: payload.kind, token })
      store.set(`${payload.kind}:${token}`, structuredClone(payload))
      return { path }
    },

    async getShare(route: ShareRoute, signal?: AbortSignal): Promise<SharePayload> {
      await wait(signal)
      const key = `${route.kind}:${route.token}`
      const found = store.get(key)
      if (!found) throw new StudioApiError('SHARE_NOT_FOUND', 'Share payload not found.')
      return structuredClone(found)
    },
  }
}
