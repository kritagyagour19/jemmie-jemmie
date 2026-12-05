import { recordEvent, recordReferral } from '../session.ts'
import { studioErrorCodes, type BrandDraft, type BrandProfile, type SharePayload, type StudioApi, type StudioErrorCode } from './contract.ts'
import { createMockStudioApi } from './ui/studioModel.ts'

export class StudioRequestError extends Error {
  readonly code: StudioErrorCode
  constructor(code: StudioErrorCode, message: string) {
    super(message)
    this.code = code
  }
}

let devMockApi: StudioApi | null = null
function getDevMockApi(): StudioApi {
  if (!devMockApi) devMockApi = createMockStudioApi()
  return devMockApi
}

function isDevMode(): boolean {
  return Boolean((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV)
}

class DevBackendUnavailableError extends Error {}

async function request<T>(path: string, signal?: AbortSignal, body?: unknown): Promise<T> {
  const reply = await fetch('/api/' + path, body === undefined
    ? { signal }
    : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal })
  if (isDevMode() && reply.status === 503) {
    throw new DevBackendUnavailableError()
  }
  const data = await reply.json().catch(() => null)
  if (!reply.ok || data === null) {
    const code = data?.error?.code
    throw new StudioRequestError(
      studioErrorCodes.includes(code) ? code : 'GENERATION_UNAVAILABLE',
      typeof data?.error?.message === 'string' ? data.error.message : 'The studio couldn’t complete that request.',
    )
  }
  return data as T
}

export const studioApi: StudioApi = {
  async readBrand(input, signal) {
    let profile: BrandProfile
    try {
      profile = await request<BrandProfile>('brand', signal, input)
    } catch (err) {
      if (err instanceof DevBackendUnavailableError) {
        profile = await getDevMockApi().readBrand(input, signal)
      } else {
        throw err
      }
    }
    recordEvent('brand_submitted', {
      mode: 'url' in input ? 'url' : 'manual',
      source: new URLSearchParams(location.search).get('from') === 'share' ? 'share' : 'direct',
    })
    return profile
  },
  async createDraft(brand, direction, signal) {
    let draft: BrandDraft
    try {
      draft = await request<BrandDraft>('draft', signal, { brand, direction })
    } catch (err) {
      if (err instanceof DevBackendUnavailableError) {
        draft = await getDevMockApi().createDraft(brand, direction, signal)
      } else {
        throw err
      }
    }
    recordEvent('result_made', {
      direction,
      source: new URLSearchParams(location.search).get('from') === 'share' ? 'share' : 'direct',
    })
    return draft
  },
  async createShare(share, signal) {
    let result: { path: string }
    try {
      result = await request<{ path: string }>('share', signal, share)
    } catch (err) {
      if (err instanceof DevBackendUnavailableError) {
        result = await getDevMockApi().createShare(share, signal)
      } else {
        throw err
      }
    }
    recordEvent('share_clicked', { channel: share.kind === 'team' ? 'team' : 'card' })
    return result
  },
  async getShare({ kind, token }, signal) {
    let share: SharePayload
    try {
      share = await request<SharePayload>('share?' + new URLSearchParams({ kind, token }), signal)
    } catch (err) {
      if (err instanceof DevBackendUnavailableError) {
        share = await getDevMockApi().getShare({ kind, token }, signal)
      } else {
        throw err
      }
    }
    recordReferral(token)
    return share
  },
}
