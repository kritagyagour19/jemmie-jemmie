import assert from 'node:assert/strict'
import test from 'node:test'
import { handleStudio, studioConfig } from '../server/studio/handler.ts'
import { publicBrandUrl } from '../server/studio/validation.ts'

const local = studioConfig({})
const configured = studioConfig({
  GEMINI_API_KEY: 'gemini-test-key',
  SUPABASE_URL: 'https://database.example',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
  VERCEL: '1',
})
const post = (resource, body, config = local) => handleStudio(resource, new Request('https://studio.example/api/' + resource, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
}), config)
const answer = (value, ...steps) => Response.json({
  steps: [...steps, { type: 'model_output', content: [{ type: 'text', text: JSON.stringify(value) }] }],
})

test('accepted public product URLs stay HTTPS and avoid sending private hostnames to Gemini', () => {
  assert.equal(publicBrandUrl('pocket.example.com/products/notebook#details'), 'https://pocket.example.com/products/notebook')
  for (const url of ['http://example.com', 'https://127.0.0.1', 'https://foo.local', 'https://name:secret@example.com', 'https://example.com:444']) {
    assert.equal(publicBrandUrl(url), null)
  }
})

test('manual brand input remains available without provider access', async () => {
  const reply = await post('brand', { name: ' Pocket Orbit ', offer: ' Refills for pocket notebooks. ' })
  assert.equal(reply.status, 200)
  assert.deepEqual(await reply.json(), { name: 'Pocket Orbit', offer: 'Refills for pocket notebooks.', evidence: null, traits: [] })
  assert.equal((await post('draft', { brand: {}, direction: 'unrecognized' })).status, 400)
  assert.equal((await post('brand', { name: 'A', offer: 'z'.repeat(13000) })).status, 413)
})

test('site analysis keeps a source URL and routes unreadable pages to the manual fallback', async (t) => {
  let readable = true
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).includes('/rpc/')) return Response.json(true)
    const body = JSON.parse(options.body)
    assert.equal(options.headers['x-goog-api-key'], 'gemini-test-key')
    assert.deepEqual(body.tools, [{ type: 'url_context' }])
    assert.equal(body.store, false)
    const result = { readable: true, name: 'Pocket Orbit', offer: 'Refills for pocket notebooks.', detail: 'Keep the cover and refill your pages.', traits: [] }
    return answer(result, { type: 'url_context_result', results: [{ status: readable ? 'success' : 'unsafe' }] })
  })

  const input = { url: 'https://pocket.example.com/notebooks' }
  const result = await post('brand', input, configured)
  assert.equal(result.status, 200)
  assert.equal((await result.json()).evidence.sourceUrl, input.url)
  readable = false
  const blocked = await post('brand', input, configured)
  assert.equal(blocked.status, 422)
  assert.equal((await blocked.json()).error.code, 'BRAND_UNREADABLE')
})

test('ad generation uses the selected direction and rejects incomplete drafts', async (t) => {
  const brand = { name: 'Pocket Orbit', offer: 'Pocket notebook refills.', evidence: null, traits: [] }
  let complete = true
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).includes('/rpc/')) return Response.json(true)
    const body = JSON.parse(options.body)
    assert.match(body.input, /Pocket Orbit/)
    assert.match(body.input, /surprising, playful/)
    assert.equal(body.tools, undefined)
    return answer(complete ? {
      mutation: { before: 'Everyday notes', after: 'Never forget the side quest', rationale: 'Could appeal to people collecting small ideas.', suggestedTest: 'Test it against the current headline.' },
      ad: { headline: 'Pages for side quests.', body: 'Keep the cover. Refill the pages.', cta: 'See the refills' },
    } : { ad: {} })
  })
  const result = await post('draft', { brand, direction: 'playful' }, configured)
  assert.equal(result.status, 200)
  assert.equal((await result.json()).ad.headline, 'Pages for side quests.')
  complete = false
  assert.equal((await post('draft', { brand, direction: 'playful' }, configured)).status, 502)
})

test('public shares persist the approved edit and never include the full research data', async (t) => {
  const content = {
    kind: 'comparison',
    creative: { brandName: 'Pocket Orbit', direction: 'playful', ad: { headline: 'Pages for side quests.', body: 'Refill the pages.', cta: 'See refills' } },
    edit: { headline: 'A pocket for ideas.', why: 'Make the size tangible.' },
  }
  let stored
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const address = new URL(url)
    if (address.pathname.includes('/rpc/')) return Response.json(true)
    assert.equal(options.headers.get('apikey'), 'sb_secret_test')
    if (options.method === 'POST') {
      stored = JSON.parse(options.body)
      return new Response(null, { status: 201 })
    }
    assert.equal(address.searchParams.get('token'), 'eq.' + stored.token)
    assert.equal(address.searchParams.get('kind'), 'eq.comparison')
    return Response.json([{ payload: stored.payload }])
  })
  const result = await post('share', { ...content, research: 'private notes' }, configured)
  assert.equal(result.status, 201)
  const { path } = await result.json()
  assert.equal(path, '/compare/' + stored.token)
  const read = await handleStudio('share', new Request('https://studio.example/api/share?kind=comparison&token=' + stored.token), configured)
  assert.deepEqual(await read.json(), content)
  assert.doesNotMatch(JSON.stringify(stored), /private notes/)
})

test('hosted AI calls are blocked when persistent quota storage is missing', async (t) => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('generation should be stopped before network access'))
  const env = studioConfig({ VERCEL: '1', GEMINI_API_KEY: 'present-in-server' })
  const result = await post('brand', { url: 'https://pocket.example.com' }, env)
  assert.equal(result.status, 503)
})

test('share validation preserves curated brandId and local poster paths while rejecting external poster URLs', async () => {
  const { parseShare } = await import('../server/studio/validation.ts')
  const valid = parseShare({
    kind: 'team',
    creative: {
      brandId: 'redbull',
      brandName: 'Red Bull',
      direction: 'playful',
      posterUrl: '/posters/redbull.jpg',
      ad: { headline: 'WORLD FINALS OF DOING NOTHING.', body: 'Zero cliffs.', cta: 'Claim podium #1' },
    },
  })
  assert.equal(valid?.creative.brandId, 'redbull')
  assert.equal(valid?.creative.posterUrl, '/posters/redbull.jpg')

  const stripped = parseShare({
    kind: 'team',
    creative: {
      brandId: 'unknown-brand',
      brandName: 'Red Bull',
      direction: 'playful',
      posterUrl: 'https://evil.example/payload.png',
      ad: { headline: 'WORLD FINALS OF DOING NOTHING.', body: 'Zero cliffs.', cta: 'Claim podium #1' },
    },
  })
  assert.equal(stripped?.creative.brandId, undefined)
  assert.equal(stripped?.creative.posterUrl, undefined)
})

test('verbose Gemini site responses clamp cleanly instead of failing with BRAND_UNREADABLE', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).includes('/rpc/')) return Response.json(true)
    return answer({
      readable: true,
      name: 'Verbose Brand Studio',
      offer: 'A'.repeat(275),
      detail: 'B'.repeat(230),
      traits: [{ key: 'positioning', basis: 'website', value: 'C'.repeat(210) }],
    }, { type: 'url_context_result', results: [{ status: 'success' }] })
  })

  const result = await post('brand', { url: 'https://verbose.example.com' }, configured)
  assert.equal(result.status, 200)
  const profile = await result.json()
  assert.equal(profile.name, 'Verbose Brand Studio')
  assert.ok(profile.offer.length <= 240)
  assert.ok(profile.evidence.detail.length <= 200)
  assert.ok(profile.traits[0].value.length <= 180)
})

test('draft generation includes Nano Banana studio poster data URI when image generation returns an image block', async (t) => {
  const brand = { name: 'Pocket Orbit', offer: 'Pocket notebook refills.', evidence: null, traits: [] }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).includes('/rpc/')) return Response.json(true)
    const body = JSON.parse(options.body)
    if (body.model === 'gemini-nano-banana-2.1') {
      assert.equal(body.response_format?.aspect_ratio, '4:5')
      return Response.json({
        steps: [{
          type: 'model_output',
          content: [{ type: 'image', mime_type: 'image/jpeg', data: 'QUJDREVGRw==' }],
        }],
      })
    }
    return answer({
      mutation: { before: 'Everyday notes', after: 'Never forget the side quest', rationale: 'Sharp angle.', suggestedTest: 'Run A/B test.' },
      ad: { headline: 'Pages for side quests.', body: 'Keep the cover. Refill the pages.', cta: 'See refills' },
    })
  })

  const result = await post('draft', { brand, direction: 'playful' }, configured)
  assert.equal(result.status, 200)
  const draft = await result.json()
  assert.equal(draft.posterUrl, 'data:image/jpeg;base64,QUJDREVGRw==')
  assert.equal(draft.ad.headline, 'Pages for side quests.')
})
