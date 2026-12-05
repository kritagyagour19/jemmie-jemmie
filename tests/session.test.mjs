import assert from 'node:assert/strict'
import test from 'node:test'
import { inviteUrl } from '../src/domain.ts'
import { loadGame, recordEvent, recordReferral, saveGame } from '../src/session.ts'

function storage() {
  const data = new Map()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }
}

Object.defineProperties(globalThis, {
  localStorage: { value: storage(), configurable: true },
  sessionStorage: { value: storage(), configurable: true },
})

test('a team invitation opens round one and preserves direct and referred progress independently', () => {
  const homepage = new URL('https://lab.example/')
  const direct = loadGame(homepage)
  const savedDirect = { ...direct, stage: 'quiz', answers: [1] }
  saveGame(savedDirect)

  const invitation = new URL(inviteUrl(homepage, direct.invitation))
  const referred = loadGame(invitation)
  assert.equal(referred.stage, 'quiz')
  assert.equal(referred.referral, direct.invitation)
  assert.deepEqual(referred.answers, [])
  assert.notEqual(referred.invitation, direct.invitation)
  const savedReferred = { ...referred, answers: [0, 2] }
  saveGame(savedReferred)

  assert.deepEqual(loadGame(invitation), savedReferred)
  assert.deepEqual(loadGame(homepage), savedDirect)
})

test('a referral visit is counted once and a waitlist click stays an outbound event', () => {
  const referral = '862ea6329dcc421fb9100ac2'
  recordReferral(referral)
  recordReferral(referral)
  recordEvent('waitlist_clicked')

  const events = JSON.parse(localStorage.getItem('jammie-lab:events:v1'))
  assert.deepEqual(events.map(({ name }) => name), ['referral_visit', 'waitlist_clicked'])
  assert.deepEqual(events[0].params, { source: 'share' })
  assert.deepEqual(events[1].params, {})
})
