export const studioDirections = ['premium', 'new-audience', 'playful'] as const
export type StudioDirection = typeof studioDirections[number]

export const traitKeys = [
  'personality', 'values', 'positioning', 'usp', 'tone', 'communication',
  'visual', 'content', 'audience', 'needs', 'connection', 'ambition',
] as const

export type TraitKey = typeof traitKeys[number]
export type TraitBasis = 'website' | 'inferred' | 'user'

export type BrandTrait = {
  key: TraitKey
  value: string
  basis: TraitBasis
}

export type CuratedBrandId = 'jammie' | 'apple' | 'redbull' | 'lenskart'

export type BrandBeforeReality = {
  tagline: string
  positioning: string
  format: string
  tone: string
}

export type BrandProfile = {
  id?: CuratedBrandId
  name: string
  offer: string
  evidence: { detail: string; sourceUrl: string } | null
  traits: BrandTrait[]
  before?: BrandBeforeReality
}

export type BrandInput = { url: string } | { name: string; offer: string }

export type AdCopy = {
  headline: string
  body: string
  cta: string
}

export type BrandDraft = {
  brand: BrandProfile
  direction: StudioDirection
  directionLabel?: string
  mutationShift?: string
  posterUrl?: string
  mutation: { before: string; after: string; rationale: string; suggestedTest: string }
  ad: AdCopy
}

export type SharedCreative = {
  brandId?: CuratedBrandId
  brandName: string
  direction: StudioDirection
  posterUrl?: string
  ad: AdCopy
}
export type TeamEdit = { headline: string; why: string }
export type SharePayload =
  | { kind: 'team'; creative: SharedCreative }
  | { kind: 'comparison'; creative: SharedCreative; edit: TeamEdit }
export type ShareRoute = { kind: SharePayload['kind']; token: string }

export const studioErrorCodes = [
  'INVALID_INPUT', 'BRAND_UNREADABLE', 'GENERATION_UNAVAILABLE', 'RATE_LIMITED',
  'SHARE_UNAVAILABLE', 'SHARE_NOT_FOUND',
] as const
export type StudioErrorCode = typeof studioErrorCodes[number]

export type StudioApi = {
  readBrand: (input: BrandInput, signal?: AbortSignal) => Promise<BrandProfile>
  createDraft: (brand: BrandProfile, direction: StudioDirection, signal?: AbortSignal) => Promise<BrandDraft>
  createShare: (payload: SharePayload, signal?: AbortSignal) => Promise<{ path: string }>
  getShare: (route: ShareRoute, signal?: AbortSignal) => Promise<SharePayload>
}

export type StudioScreenProps = {
  api: StudioApi
  referralUrl: string | null
  shareRoute: ShareRoute | null
  onJammieClick?: () => void
  createBrandHref?: string
}

const tokenPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export function studioSharePath({ kind, token }: ShareRoute): string {
  if (!tokenPattern.test(token)) throw new Error('Invalid share token')
  return (kind === 'team' ? '/team/' : '/compare/') + token
}

export function parseStudioSharePath(pathname: string): ShareRoute | null {
  const match = /^\/(team|compare)\/([0-9a-f-]+)\/?$/.exec(pathname)
  if (!match || !tokenPattern.test(match[2])) return null
  return { kind: match[1] === 'team' ? 'team' : 'comparison', token: match[2] }
}

export function sharedCreative({ brand, direction, ad, posterUrl }: BrandDraft): SharedCreative {
  return { brandId: brand.id, brandName: brand.name, direction, posterUrl, ad }
}
