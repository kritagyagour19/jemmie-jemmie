import { parseStudioSharePath, studioSharePath, type SharePayload, type ShareRoute } from '../../src/studio/contract.ts'
import { parseShare, StudioError } from './validation.ts'

export type StorageConfig = { url?: string; key?: string }

export function hasStorage(config: StorageConfig) {
  return Boolean(config.url && config.key)
}

function unavailable() {
  return new StudioError(503, 'SHARE_UNAVAILABLE', 'Sharing is temporarily unavailable. Keep this page open and try again.')
}

async function database(config: StorageConfig, path: string, options: RequestInit = {}) {
  if (!config.url || !config.key) throw unavailable()
  const url = new URL(path, config.url)
  const headers = new Headers(options.headers)
  headers.set('apikey', config.key)
  if (config.key.startsWith('ey')) headers.set('authorization', 'Bearer ' + config.key)
  if (options.body) headers.set('content-type', 'application/json')
  try {
    const response = await fetch(url, { ...options, headers, signal: AbortSignal.timeout(7500) })
    if (!response.ok) {
      console.error('Studio database request failed', response.status)
      throw unavailable()
    }
    return response
  } catch {
    throw unavailable()
  }
}

export async function reserveStudioQuota(config: StorageConfig, request: Request, action: 'generation' | 'share') {
  if (!config.key) throw unavailable()
  // Vercel supplies the client IP. Keep only a keyed digest in the quota table.
  const rawIp =
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')
  const identity = rawIp?.split(',')[0]?.trim().slice(0, 64) || 'local'
  const encode = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encode.encode(config.key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encode.encode(identity)))
  const digest = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  const response = await database(config, '/rest/v1/rpc/reserve_brand_studio_quota', {
    method: 'POST',
    body: JSON.stringify({ identity_hash: digest, action_name: action }),
  })
  if (await response.json() !== true) {
    throw new StudioError(429, 'RATE_LIMITED', 'This studio limit has been reached. Please try again later.')
  }
}

export async function saveShare(config: StorageConfig, payload: SharePayload, token: string) {
  const path = studioSharePath({ kind: payload.kind, token })
  await database(config, '/rest/v1/brand_studio_shares', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ token, kind: payload.kind, payload }),
  })
  return { path }
}

export async function loadShare(config: StorageConfig, route: ShareRoute): Promise<SharePayload | null> {
  const query = new URLSearchParams({
    select: 'payload',
    token: 'eq.' + route.token,
    kind: 'eq.' + route.kind,
    expires_at: 'gt.' + new Date().toISOString(),
    limit: '1',
  })
  const response = await database(config, '/rest/v1/brand_studio_shares?' + query)
  const rows = await response.json() as { payload?: unknown }[]
  return parseShare(rows[0]?.payload)
}

export function shareRouteFromUrl(url: URL): ShareRoute | null {
  const token = url.searchParams.get('token')
  const kind = url.searchParams.get('kind')
  if (!token || (kind !== 'team' && kind !== 'comparison')) return null
  return parseStudioSharePath((kind === 'team' ? '/team/' : '/compare/') + token)
}
