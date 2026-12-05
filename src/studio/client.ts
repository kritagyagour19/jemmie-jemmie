import { recordEvent, recordReferral } from '../session.ts'
import { studioErrorCodes, type BrandDraft, type SharePayload, type StudioApi, type StudioErrorCode } from './contract.ts'

export class StudioRequestError extends Error {
  readonly code: StudioErrorCode
  constructor(code: StudioErrorCode, message: string) {
    super(message)
    this.code = code
  }
}

async function request<T>(path: string, signal?: AbortSignal, body?: unknown): Promise<T> {
  const reply = await fetch('/api/' + path, body === undefined
    ? { signal }
    : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal })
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
  readBrand: (input, signal) => request('brand', signal, input),
  async createDraft(brand, direction, signal) {
    const draft = await request<BrandDraft>('draft', signal, { brand, direction })
    recordEvent('result_made', { source: new URLSearchParams(location.search).get('from') === 'share' ? 'share' : 'direct' })
    return draft
  },
  async createShare(share, signal) {
    const result = await request<{ path: string }>('share', signal, share)
    recordEvent('share_clicked', { channel: share.kind === 'team' ? 'team' : 'card' })
    return result
  },
  async getShare({ kind, token }, signal) {
    const share = await request<SharePayload>('share?' + new URLSearchParams({ kind, token }), signal)
    recordReferral(token)
    return share
  },
}
