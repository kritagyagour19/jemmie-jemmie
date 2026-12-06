import { type BrandInput, type BrandProfile, type StudioErrorCode } from '../../src/studio/contract.ts'
import { draftAd, readWebsite, type GeminiConfig } from './gemini.ts'
import { hasStorage, loadShare, reserveStudioQuota, saveShare, shareRouteFromUrl, type StorageConfig } from './storage.ts'
import { cleanText, directionOf, object, parseProfile, parseShare, publicBrandUrl, StudioError } from './validation.ts'

export type StudioConfig = { gemini: GeminiConfig; storage: StorageConfig; hosted: boolean }
export type StudioResource = 'brand' | 'draft' | 'share' | 'studio-health'

export function studioConfig(env: Record<string, string | undefined>, hosted = env.VERCEL === '1'): StudioConfig {
  return {
    gemini: {
      key: env.GEMINI_API_KEY?.trim(),
      model: env.GEMINI_MODEL?.trim(),
      imageModel: env.GEMINI_IMAGE_MODEL?.trim(),
    },
    storage: { url: env.SUPABASE_URL?.trim(), key: env.SUPABASE_SECRET_KEY?.trim() },
    hosted,
  }
}

function response(data: unknown, status = 200, extraHeaders?: HeadersInit) {
  const headers = new Headers(extraHeaders)
  headers.set('cache-control', 'no-store')
  headers.set('x-content-type-options', 'nosniff')
  return Response.json(data, { status, headers })
}

function error(status: number, code: StudioErrorCode, message: string, headers?: HeadersInit) {
  return response({ error: { code, message } }, status, headers)
}

async function bodyOf(request: Request) {
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (request.headers.get('sec-fetch-site') === 'cross-site' || contentType !== 'application/json' || !request.body) throw new StudioError(400, 'INVALID_INPUT', 'Submit the request from the studio.')
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > 12000) {
        await reader.cancel()
        throw new StudioError(413, 'INVALID_INPUT', 'The submitted data is too large.')
      }
      text += decoder.decode(value, { stream: true })
    }
    const result = object(JSON.parse(text + decoder.decode()))
    if (result) return result
  } catch (cause) {
    if (cause instanceof StudioError) throw cause
  } finally {
    reader.releaseLock()
  }
  throw new StudioError(400, 'INVALID_INPUT', 'The submitted data could not be read.')
}

function manualBrand(value: Partial<BrandInput> & Record<string, unknown>): BrandProfile | null {
  const name = cleanText(value.name, 64)
  const offer = cleanText(value.offer, 240)
  return name && offer ? { name, offer, evidence: null, traits: [] } : null
}

async function guardGeneration(config: StudioConfig, request: Request) {
  if (!config.gemini.key || (config.hosted && !hasStorage(config.storage))) {
    throw new StudioError(503, 'GENERATION_UNAVAILABLE', 'Ad generation is being set up. Try again later.')
  }
  if (hasStorage(config.storage)) {
    try {
      await reserveStudioQuota(config.storage, request, 'generation')
    } catch (cause) {
      if (cause instanceof StudioError && cause.code === 'SHARE_UNAVAILABLE') {
        throw new StudioError(503, 'GENERATION_UNAVAILABLE', 'Ad generation is temporarily unavailable. Try again.')
      }
      throw cause
    }
  }
}

export async function handleStudio(resource: StudioResource, request: Request, config: StudioConfig): Promise<Response> {
  const methods = resource === 'share' ? ['GET', 'POST'] :
    resource === 'studio-health' ? ['GET'] : ['POST']
  if (!methods.includes(request.method)) {
    return error(405, 'INVALID_INPUT', 'This action uses a different method.', { Allow: methods.join(', ') })
  }

  try {
    if (resource === 'studio-health') {
      const generation = Boolean(config.gemini.key)
      const sharing = hasStorage(config.storage)
      return response({ generation, sharing }, generation && sharing ? 200 : 503)
    }

    if (resource === 'share' && request.method === 'GET') {
      const route = shareRouteFromUrl(new URL(request.url))
      if (!route) throw new StudioError(404, 'SHARE_NOT_FOUND', 'This share link is unavailable.')
      const share = await loadShare(config.storage, route)
      if (!share) throw new StudioError(404, 'SHARE_NOT_FOUND', 'This share link is unavailable or has expired.')
      return response(share)
    }

    const value = await bodyOf(request)
    if (resource === 'brand') {
      if ('url' in value) {
        const url = publicBrandUrl(value.url)
        if (!url) throw new StudioError(400, 'INVALID_INPUT', 'Enter a public HTTPS brand or product URL.')
        await guardGeneration(config, request)
        return response(await readWebsite(config.gemini, url, request.signal))
      }
      const profile = manualBrand(value)
      if (!profile) throw new StudioError(400, 'INVALID_INPUT', 'Add your brand name and a short description of its offer.')
      return response(profile)
    }

    if (resource === 'draft') {
      const direction = directionOf(value.direction)
      const brand = parseProfile(value.brand)
      if (!brand || !direction) throw new StudioError(400, 'INVALID_INPUT', 'Add a brand and select a mutation.')
      await guardGeneration(config, request)
      return response(await draftAd(config.gemini, brand, direction, request.signal))
    }

    const payload = parseShare(value)
    if (!payload) throw new StudioError(400, 'INVALID_INPUT', 'Add a complete ad before creating a share link.')
    await reserveStudioQuota(config.storage, request, 'share')
    return response(await saveShare(config.storage, payload, crypto.randomUUID()), 201)
  } catch (cause) {
    if (cause instanceof StudioError) return error(cause.status, cause.code, cause.message)
    console.error('Studio request could not complete', resource, cause instanceof Error ? cause.name : 'unknown')
    return error(500, 'GENERATION_UNAVAILABLE', 'We couldn’t complete that action. Try again.')
  }
}
