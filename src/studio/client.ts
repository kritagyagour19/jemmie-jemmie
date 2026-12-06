import { recordEvent, recordReferral } from '../session.ts'
import {
  parseStudioSharePath,
  studioSharePath,
  type BrandDraft,
  type BrandProfile,
  type SharePayload,
  type ShareRoute,
  type StudioApi,
  type StudioErrorCode,
} from './contract.ts'
import { buildCuratedDraft, curatedBrands, matchCuratedBrand } from './curatedBrands.ts'
import { createMockStudioApi, friendlyErrorMessage } from './ui/studioModel.ts'

export class StudioRequestError extends Error {
  readonly code: StudioErrorCode
  constructor(code: StudioErrorCode, message: string) {
    super(message)
    this.code = code
  }
}

const SHARE_STORAGE_PREFIX = 'jammie-lab:curated-share:'
const isDev = Boolean((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV)
const devFallbackApi = createMockStudioApi({ delayMs: 450 })

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function makeUuidV4(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0')
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-8${hex().slice(1)}-${hex()}${hex()}${hex()}`
}

function saveLocalShare(route: ShareRoute, payload: SharePayload) {
  try {
    localStorage.setItem(`${SHARE_STORAGE_PREFIX}${route.kind}:${route.token}`, JSON.stringify(payload))
  } catch {
    // Ignore storage quota issues in private browsing.
  }
}

function readLocalShare(route: ShareRoute): SharePayload | null {
  try {
    const raw = localStorage.getItem(`${SHARE_STORAGE_PREFIX}${route.kind}:${route.token}`)
    return raw ? (JSON.parse(raw) as SharePayload) : null
  } catch {
    return null
  }
}

function referralSource(): 'share' | 'direct' {
  return new URLSearchParams(location.search).get('from') === 'share' ? 'share' : 'direct'
}

async function postStudioJson<T>(
  endpoint: '/api/brand' | '/api/draft',
  payload: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const reply = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
  const data = await reply.json().catch(() => null)
  if (!reply.ok || !data) {
    const code = (data?.error?.code as StudioErrorCode | undefined) ?? 'GENERATION_UNAVAILABLE'
    const message =
      typeof data?.error?.message === 'string'
        ? data.error.message
        : friendlyErrorMessage({ code }, 'Studio request could not complete. Try again.').message
    throw new StudioRequestError(code, message)
  }
  return data as T
}

export const studioApi: StudioApi = {
  async readBrand(input, signal) {
    const query = 'url' in input ? input.url : input.name
    const matched = 'url' in input ? matchCuratedBrand(query) : null
    if (matched) {
      await wait(950, signal)
      const profile: BrandProfile = structuredClone(matched.profile)
      recordEvent('brand_submitted', { mode: 'url', source: referralSource() })
      return profile
    }

    try {
      const profile = await postStudioJson<BrandProfile>('/api/brand', input, signal)
      recordEvent('brand_submitted', { mode: 'url' in input ? 'url' : 'manual', source: referralSource() })
      return profile
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err
      if (isDev && err instanceof StudioRequestError && err.code === 'GENERATION_UNAVAILABLE') {
        const fallback = await devFallbackApi.readBrand(input, signal)
        recordEvent('brand_submitted', { mode: 'url' in input ? 'url' : 'manual', source: referralSource() })
        return fallback
      }
      throw err
    }
  },

  async createDraft(brand, direction, signal) {
    if (brand.id && brand.id in curatedBrands) {
      await wait(850, signal)
      const draft: BrandDraft = buildCuratedDraft(brand, direction)
      recordEvent('result_made', { direction, source: referralSource() })
      return draft
    }

    try {
      const draft = await postStudioJson<BrandDraft>('/api/draft', { brand, direction }, signal)
      recordEvent('result_made', { direction, source: referralSource() })
      return draft
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err
      if (isDev && err instanceof StudioRequestError && err.code === 'GENERATION_UNAVAILABLE') {
        const fallback = await devFallbackApi.createDraft(brand, direction, signal)
        recordEvent('result_made', { direction, source: referralSource() })
        return fallback
      }
      throw err
    }
  },

  async createShare(share, signal) {
    await wait(240, signal)
    const token = makeUuidV4()
    const route: ShareRoute = { kind: share.kind, token }
    const path = studioSharePath(route)
    saveLocalShare(route, share)

    // Best-effort sync to hosted share storage in production without local dev 503 noise
    if (!isDev) {
      try {
        const reply = await fetch('/api/share', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(share),
          signal,
        })
        if (reply.ok) {
          const remote = (await reply.json().catch(() => null)) as { path?: string } | null
          if (remote?.path) {
            const remoteRoute = parseStudioSharePath(remote.path)
            if (remoteRoute) saveLocalShare(remoteRoute, share)
            recordEvent('share_clicked', { channel: share.kind === 'team' ? 'team' : 'card' })
            return { path: remote.path }
          }
        }
      } catch {
        // Fall back cleanly to local curated share storage.
      }
    }

    recordEvent('share_clicked', { channel: share.kind === 'team' ? 'team' : 'card' })
    return { path }
  },

  async getShare(route, signal) {
    const local = readLocalShare(route)
    if (local) {
      recordReferral(route.token)
      return local
    }
    try {
      const reply = await fetch('/api/share?' + new URLSearchParams({ kind: route.kind, token: route.token }), { signal })
      const data = await reply.json().catch(() => null)
      if (reply.ok && data) {
        recordReferral(route.token)
        return data as SharePayload
      }
      const message = typeof data?.error?.message === 'string'
        ? data.error.message
        : friendlyErrorMessage(null, 'This shared challenge link could not be loaded.').message
      throw new StudioRequestError('SHARE_NOT_FOUND', message)
    } catch (err) {
      if (err instanceof StudioRequestError) throw err
      if (err instanceof Error && err.name === 'AbortError') throw err
      throw new StudioRequestError('SHARE_NOT_FOUND', friendlyErrorMessage(null, 'This shared challenge link could not be loaded.').message)
    }
  },
}
