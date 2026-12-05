import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { parseStudioSharePath, sharedCreative } from '../src/studio/contract.ts'
import {
  createMockStudioApi,
  friendlyErrorMessage,
  inferBrandNameFromUrl,
  isAdCopyValid,
  normalizeBrandUrl,
  StudioApiError,
} from '../src/studio/ui/studioModel.ts'

test('URL normalization and domain inference handle bare and invalid URLs', () => {
  assert.equal(normalizeBrandUrl('pocketorbit.com'), 'https://pocketorbit.com/')
  assert.equal(normalizeBrandUrl('https://night-bell.example/shop'), 'https://night-bell.example/shop')
  assert.equal(normalizeBrandUrl('not a url'), null)
  assert.equal(inferBrandNameFromUrl('https://www.night-bell.example'), 'Night Bell')
})

test('mock StudioApi runs full intake -> mutation -> team invite -> comparison flow', async () => {
  const api = createMockStudioApi({ delayMs: 0 })

  const brand = await api.readBrand({ url: 'https://pocketorbit.example' })
  assert.equal(brand.name, 'Pocket Orbit')
  assert.equal(brand.traits.length, 12)
  assert.ok(brand.evidence?.sourceUrl.includes('pocketorbit.example'))

  const draft = await api.createDraft(brand, 'playful')
  assert.equal(draft.direction, 'playful')
  assert.ok(isAdCopyValid(draft.ad))

  const teamPayload = {
    kind: 'team',
    creative: sharedCreative({
      ...draft,
      ad: { ...draft.ad, headline: 'Custom Founder Headline' },
    }),
  }
  const { path: teamPath } = await api.createShare(teamPayload)
  const teamRoute = parseStudioSharePath(teamPath)
  assert.equal(teamRoute?.kind, 'team')

  const loadedTeam = await api.getShare(teamRoute)
  assert.equal(loadedTeam.kind, 'team')
  assert.equal(loadedTeam.creative.ad.headline, 'Custom Founder Headline')

  const comparePayload = {
    kind: 'comparison',
    creative: loadedTeam.creative,
    edit: { headline: 'Team Counter Hook', why: 'Leads with buyer urgency.' },
  }
  const { path: comparePath } = await api.createShare(comparePayload)
  const compareRoute = parseStudioSharePath(comparePath)
  assert.equal(compareRoute?.kind, 'comparison')

  const loadedCompare = await api.getShare(compareRoute)
  assert.equal(loadedCompare.kind, 'comparison')
  assert.equal(loadedCompare.edit.headline, 'Team Counter Hook')
})

test('error helpers map StudioErrorCode values to actionable messages', async () => {
  const api = createMockStudioApi({ delayMs: 0 })
  await assert.rejects(() => api.readBrand({ url: 'https://blocked.example' }), (err) => {
    const info = friendlyErrorMessage(err, 'fallback')
    assert.equal(info.code, 'BRAND_UNREADABLE')
    assert.match(info.message, /manual entry/i)
    return true
  })

  const notFound = friendlyErrorMessage(new StudioApiError('SHARE_NOT_FOUND'), 'fallback')
  assert.equal(notFound.code, 'SHARE_NOT_FOUND')
  assert.match(notFound.message, /not be found/i)
})

test('intake stage includes tagline between mode toggle and form and unclipped preview GIF dimensions', () => {
  const stageSource = fs.readFileSync(new URL('../src/studio/ui/BrandIntakeStage.tsx', import.meta.url), 'utf8')
  const tabIndex = stageSource.indexOf('role="tablist"')
  const taglineIndex = stageSource.indexOf('You are few steps away...')
  const formIndex = stageSource.indexOf('<form className="st-panel st-form"')
  assert.ok(tabIndex > -1 && taglineIndex > tabIndex && formIndex > taglineIndex)

  const gifHeader = fs.readFileSync(new URL('../public/jammie-preview.gif', import.meta.url)).subarray(0, 10)
  const width = gifHeader.readUInt16LE(6)
  const height = gifHeader.readUInt16LE(8)
  assert.equal(width, 440)
  assert.equal(height, 340)
})
