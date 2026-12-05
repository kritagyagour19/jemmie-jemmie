import assert from 'node:assert/strict'
import test from 'node:test'
import {
  blankProfile, directionKeys, generateMutation, goals, incomingReferral, inviteUrl,
  officialReferralUrl, rounds, sampleProfile, scoreAnswers, suggestTrait, takeSnapshot, teamInvitation, traits,
} from '../src/domain.ts'

test('the three rounds have distinct, explained answers and score from zero to three', () => {
  assert.deepEqual(rounds.map((round) => round.answer), [1, 2, 0])
  assert.equal(scoreAnswers([0, 0, 2]), 0)
  assert.equal(scoreAnswers([1, 0, 2]), 1)
  assert.equal(scoreAnswers([1, 2, 2]), 2)
  assert.equal(scoreAnswers([1, 2, 0]), 3)
  assert.match(rounds[0].explanation, /36 orders ÷ 1,200 visits × 100 = 3%/)
  assert.ok(rounds.every((round) => round.explanation.length > 30))
})

test('custom profile suggestions remain separate from the saved original', () => {
  const profile = { ...blankProfile, name: ' First Draft ', offer: ' Chalk bags for climbers. ', confirmed: { audience: ' climbers ', values: 'Repair first' } }
  const original = takeSnapshot(profile)
  assert.equal(Object.keys(traits).length, 12)
  assert.equal(original.name, 'First Draft')
  assert.equal(original.offer, 'Chalk bags for climbers.')
  assert.equal(original.confirmed.audience, 'climbers')
  assert.ok(suggestTrait('tone', profile))
  assert.equal(original.confirmed.tone, undefined)
  profile.confirmed.values = 'Changed'
  assert.equal(original.confirmed.values, 'Repair first')
})

test('all four remixes are distinct and retain the offer, audience, and goal', () => {
  for (const goal of goals) {
    const profile = takeSnapshot({ ...sampleProfile, goal })
    const before = structuredClone(profile)
    const mutations = directionKeys.map((direction) => generateMutation(profile, direction))
    for (const field of ['headline', 'tagline', 'campaign', 'tradeoff']) {
      assert.equal(new Set(mutations.map((mutation) => mutation[field])).size, 4)
    }
    for (const mutation of mutations) {
      assert.ok(mutation.headline.includes(profile.name))
      assert.ok(mutation.campaign.includes(profile.offer))
      assert.ok(mutation.campaign.includes(profile.confirmed.audience))
      assert.ok(mutation.campaign.includes(mutation.cta))
    }
    assert.deepEqual(profile, before)
  }
  assert.notEqual(generateMutation(sampleProfile, 'cult').headline, generateMutation({ ...sampleProfile, goal: 'Sales' }, 'cult').headline)
})

test('challenge links carry only an opaque code; Jammie links preserve exact tracking', () => {
  const code = '2b0ff32b9dbb410c9499bb23'
  const input = 'https://lab.example/game?campaign=old&name=Secret#result'
  const invitation = new URL(inviteUrl(new URL(input), code))
  assert.equal(invitation.href, 'https://lab.example/game?ref=' + code)
  assert.equal(incomingReferral(invitation), code)
  assert.equal(incomingReferral(new URL('https://lab.example/?ref=Secret')), null)
  assert.equal(incomingReferral(new URL(invitation.href + '&ref=' + code)), null)
  const official = 'https://jammie.ai/?utm_source=viralhack&utm_campaign=lab&invite=A%2Bb#endc'
  assert.equal(officialReferralUrl(official), official)
  assert.equal(officialReferralUrl('https://jammie.ai.example/?ref=lab'), null)
  assert.equal(officialReferralUrl('https://user@jammie.ai/'), null)
  assert.equal(officialReferralUrl(undefined), null)
})

test('WhatsApp and device sharing use the same private, opaque invitation link', () => {
  const page = new URL('https://lab.example/play?name=Secret&offer=Private#result')
  const code = '2b0ff32b9dbb410c9499bb23'
  const invitation = teamInvitation(page, code)
  const whatsapp = new URL(invitation.whatsapp)
  assert.equal(invitation.link, 'https://lab.example/play?ref=' + code)
  assert.equal(invitation.shareData.url, invitation.link)
  assert.equal(whatsapp.origin, 'https://wa.me')
  assert.equal(whatsapp.searchParams.get('text'), invitation.shareData.text + ' ' + invitation.link)
  assert.doesNotMatch(JSON.stringify(invitation), /Secret|Private/)
})
