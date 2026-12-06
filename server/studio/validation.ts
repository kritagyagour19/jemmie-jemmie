import { studioDirections, traitKeys, type AdCopy, type BrandProfile, type BrandTrait, type CuratedBrandId, type SharePayload, type StudioDirection, type StudioErrorCode, type TraitBasis, type TraitKey } from '../../src/studio/contract.ts'

export class StudioError extends Error {
  readonly status: number
  readonly code: StudioErrorCode
  constructor(status: number, code: StudioErrorCode, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

export function cleanText(value: unknown, limit: number): string | null {
  if (typeof value !== 'string') return null
  const text = value.replace(/\s+/g, ' ').trim()
  return text && text.length <= limit ? text : null
}

export function publicBrandUrl(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 1200 || /[\x00-\x20\x7f\\]/.test(input.trim())) return null
  const text = input.trim()
  if (!text) return null
  try {
    const url = new URL(text.includes('://') ? text : 'https://' + text)
    const domain = url.hostname.toLowerCase()
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(domain)) return null
    if (/\.(?:local|localhost|localdomain|internal|invalid|test|onion|lan|arpa|nip\.io|sslip\.io|xip\.io|localtest\.me|lvh\.me)$/.test(domain)) return null
    url.hash = ''
    return url.href
  } catch {
    return null
  }
}

export function directionOf(value: unknown): StudioDirection | null {
  return typeof value === 'string' && studioDirections.includes(value as StudioDirection) ? value as StudioDirection : null
}

export function parseTraits(value: unknown): BrandTrait[] {
  if (!Array.isArray(value)) return []
  const traits: BrandTrait[] = []
  for (const row of value.slice(0, 12)) {
    const trait = object(row)
    const key = trait?.key as TraitKey
    const basis = trait?.basis as TraitBasis
    const description = cleanText(trait?.value, 180)
    if (description && traitKeys.includes(key) && ['website', 'inferred', 'user'].includes(basis) && !traits.some((entry) => entry.key === key)) {
      traits.push({ key, basis, value: description })
    }
  }
  return traits
}

export function parseProfile(value: unknown): BrandProfile | null {
  const profile = object(value)
  const name = cleanText(profile?.name, 64)
  const offer = cleanText(profile?.offer, 240)
  if (!name || !offer) return null
  const evidence = object(profile?.evidence)
  const detail = cleanText(evidence?.detail, 240)
  const sourceUrl = publicBrandUrl(evidence?.sourceUrl)
  return {
    name, offer,
    evidence: detail && sourceUrl ? { detail, sourceUrl } : null,
    traits: parseTraits(profile?.traits).map(trait => detail && sourceUrl || trait.basis !== 'website' ? trait : { ...trait, basis: 'inferred' }),
  }
}

export function parseAd(value: unknown): AdCopy | null {
  const ad = object(value)
  const headline = cleanText(ad?.headline, 100)
  const body = cleanText(ad?.body, 170)
  const cta = cleanText(ad?.cta, 32)
  return headline && body && cta ? { headline, body, cta } : null
}

const curatedBrandIds: readonly CuratedBrandId[] = ['jammie', 'apple', 'redbull', 'lenskart']

function brandIdOf(value: unknown): CuratedBrandId | undefined {
  return typeof value === 'string' && curatedBrandIds.includes(value as CuratedBrandId)
    ? value as CuratedBrandId
    : undefined
}

function posterPathOf(value: unknown): string | undefined {
  return typeof value === 'string' && /^\/posters\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/.test(value.trim())
    ? value.trim()
    : undefined
}

export function parseShare(value: unknown): SharePayload | null {
  const payload = object(value)
  const creative = object(payload?.creative)
  const brandName = cleanText(creative?.brandName, 64)
  const direction = directionOf(creative?.direction)
  const ad = parseAd(creative?.ad)
  if (!brandName || !direction || !ad) return null
  const brandId = brandIdOf(creative?.brandId)
  const posterUrl = posterPathOf(creative?.posterUrl)
  const summary = {
    ...(brandId ? { brandId } : {}),
    brandName,
    direction,
    ...(posterUrl ? { posterUrl } : {}),
    ad,
  }

  if (payload?.kind === 'team') return { kind: 'team', creative: summary }
  if (payload?.kind !== 'comparison') return null
  const edit = object(payload.edit)
  const headline = cleanText(edit?.headline, 100)
  const rawWhy = typeof edit?.why === 'string' ? edit.why.replace(/\s+/g, ' ').trim() : ''
  const why = rawWhy.length > 200 ? rawWhy.slice(0, 199).trimEnd() + '…' : rawWhy
  return headline ? { kind: 'comparison', creative: summary, edit: { headline, why } } : null
}
