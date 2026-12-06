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
  resolveJammieUrl,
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

test('intake stage includes tagline, revolving helix, clickable curated brands, and unclipped preview GIF dimensions', () => {
  const stageSource = fs.readFileSync(new URL('../src/studio/ui/BrandIntakeStage.tsx', import.meta.url), 'utf8')
  const taglineIndex = stageSource.indexOf('You are few steps away...')
  const formIndex = stageSource.indexOf('<form className="st-panel st-form"')
  assert.ok(taglineIndex > -1 && formIndex > taglineIndex)
  assert.ok(stageSource.includes('<ConceptDna />'))

  const gifHeader = fs.readFileSync(new URL('../public/jammie-preview.gif', import.meta.url)).subarray(0, 10)
  const width = gifHeader.readUInt16LE(6)
  const height = gifHeader.readUInt16LE(8)
  assert.equal(width, 440)
  assert.equal(height, 340)
})

test('ad editor stage omits why this works and first test to run sections', () => {
  const editorSource = fs.readFileSync(new URL('../src/studio/ui/AdEditorStage.tsx', import.meta.url), 'utf8')
  assert.equal(editorSource.includes('why this works'), false)
  assert.equal(editorSource.includes('first test to run'), false)
})

test('studio screen mounts sticky WaitlistBar below header', () => {
  const screenSource = fs.readFileSync(new URL('../src/studio/ui/StudioScreen.tsx', import.meta.url), 'utf8')
  const headerSource = fs.readFileSync(new URL('../src/studio/ui/StudioHeader.tsx', import.meta.url), 'utf8')
  const cssSource = fs.readFileSync(new URL('../src/studio/ui/studio.css', import.meta.url), 'utf8')

  assert.ok(screenSource.includes('<WaitlistBar referralUrl={referralUrl} onJammieClick={onJammieClick} />'))
  assert.ok(headerSource.includes('export function WaitlistBar'))
  assert.ok(headerSource.includes('resolveJammieUrl(referralUrl)'))
  assert.match(cssSource, /\.st-waitlist-bar\s*\{[^}]*position:\s*sticky;/)
})

test('resolveJammieUrl falls back to https://jammie.ai/ and keeps configured referral URLs', () => {
  assert.equal(resolveJammieUrl(null), 'https://jammie.ai/')
  assert.equal(resolveJammieUrl(''), 'https://jammie.ai/')
  const tracked = 'https://jammie.ai/?utm_source=viralhack&utm_campaign=studio'
  assert.equal(resolveJammieUrl(tracked), tracked)

  const editorSource = fs.readFileSync(new URL('../src/studio/ui/AdEditorStage.tsx', import.meta.url), 'utf8')
  const shareSource = fs.readFileSync(new URL('../src/studio/ui/ShareFlowViews.tsx', import.meta.url), 'utf8')
  assert.ok(editorSource.includes('resolveJammieUrl(referralUrl)'))
  assert.ok(shareSource.includes('resolveJammieUrl(referralUrl)'))
})

test('intake renders clickable brand links for Red Bull, Lenskart, and Apple', () => {
  const stageSource = fs.readFileSync(new URL('../src/studio/ui/BrandIntakeStage.tsx', import.meta.url), 'utf8')
  const cssSource = fs.readFileSync(new URL('../src/studio/ui/studio.css', import.meta.url), 'utf8')
  assert.ok(stageSource.includes("const step1Brands: CuratedBrandId[] = ['redbull', 'lenskart', 'apple']"))
  assert.ok(stageSource.includes('className="st-brand-link"'))
  assert.match(cssSource, /\.st-chip\.is-selected[\s\S]*color:\s*#ffffff;[\s\S]*background:\s*var\(--st-jam\);/)
})

test('intake preview renders animated POWERED BY label to the left of Jammie', () => {
  const stageSource = fs.readFileSync(new URL('../src/studio/ui/BrandIntakeStage.tsx', import.meta.url), 'utf8')
  const cssSource = fs.readFileSync(new URL('../src/studio/ui/studio.css', import.meta.url), 'utf8')
  const poweredIndex = stageSource.indexOf('<span className="st-powered-by">POWERED BY</span>')
  const imgIndex = stageSource.indexOf('src="/jammie-preview.gif"')
  assert.ok(poweredIndex > -1 && imgIndex > poweredIndex)
  assert.match(cssSource, /@keyframes st-powered-pop/)
  assert.match(cssSource, /\.st-intake-preview\.is-playing \.st-powered-by/)
})

test('intake stage fine-tune details uses sequential one-by-one queue right after URL input', () => {
  const intakeSource = fs.readFileSync(new URL('../src/studio/ui/BrandIntakeStage.tsx', import.meta.url), 'utf8')
  const mutationSource = fs.readFileSync(new URL('../src/studio/ui/MutationStage.tsx', import.meta.url), 'utf8')
  const cssSource = fs.readFileSync(new URL('../src/studio/ui/studio.css', import.meta.url), 'utf8')
  assert.ok(intakeSource.includes('st-trait-queue'))
  assert.ok(intakeSource.includes('Save & next'))
  assert.ok(intakeSource.includes('src="/jammie-loader.png"'))
  assert.ok(intakeSource.includes('st-hot-logo'))
  assert.ok(!intakeSource.includes('st-hot-embers'))
  assert.ok(!mutationSource.includes('st-trait-queue'))
  assert.match(cssSource, /@keyframes st-queue-pop/)
  assert.match(cssSource, /@keyframes st-logo-boil/)
  assert.match(cssSource, /@keyframes st-statement-blink/)
  assert.match(cssSource, /\.st-queue-loader/)
})

test('studio client calls backend /api/brand and /api/draft for non-curated URLs and supports manual fallback', () => {
  const clientSource = fs.readFileSync(new URL('../src/studio/client.ts', import.meta.url), 'utf8')
  const intakeSource = fs.readFileSync(new URL('../src/studio/ui/BrandIntakeStage.tsx', import.meta.url), 'utf8')
  assert.ok(clientSource.includes("'/api/brand'"))
  assert.ok(clientSource.includes("'/api/draft'"))
  assert.ok(intakeSource.includes("onModeChange('manual')"))
  assert.ok(intakeSource.includes('enter manually'))
})
