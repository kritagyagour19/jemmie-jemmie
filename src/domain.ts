export const rounds = [
  {
    name: 'Market Pulse',
    question: 'What share of visits ended in an order?',
    context: 'A fictional weekend campaign for Lime Ladder.',
    figures: [['Store visits', '1,200'], ['Orders', '36']],
    options: ['0.3%', '3%', '30%'],
    answer: 1,
    explanation: '36 orders ÷ 1,200 visits × 100 = 3%. Use visits as the denominator for this campaign.',
  },
  {
    name: 'Hook Duel',
    question: 'Which hook fits the campaign goal?',
    context: 'Goal: get people who work late to request a sample of Night Bell’s decaf.',
    options: [
      'Night Bell. Meet our new look.',
      'Coffee worth talking about.',
      'Coffee for your late shift. Request a decaf sample.',
    ],
    answer: 2,
    explanation: 'The third hook names the audience, says what the sample is, and asks for the action the campaign needs.',
  },
  {
    name: 'Blindspot',
    question: 'What’s missing from this ad?',
    context: 'Goal: sell a refillable desk notebook.',
    ad: '“A refillable notebook for crowded desks. More room for the good stuff.”',
    options: ['A clear action to take next', 'The type of product', 'The people it could help'],
    answer: 0,
    explanation: 'The ad names the product and its setting. A line like “shop the notebook” gives readers a next step.',
  },
] as const

export function scoreAnswers(answers: readonly number[]) {
  return rounds.reduce((score, round, index) => score + Number(answers[index] === round.answer), 0)
}

export const scoreTitles = ['The Curious Rookie', 'The Clever Improviser', 'The Sharp Strategist', 'The Triple Threat']
export const goals = ['Awareness', 'Leads', 'Sales'] as const
export type Goal = typeof goals[number]
export const brandTypes = ['D2C', 'SaaS', 'Solo'] as const
export type BrandType = typeof brandTypes[number]

export const traits = {
  personality: 'Personality',
  values: 'Values',
  positioning: 'Positioning',
  usp: 'USP',
  tone: 'Tone of voice',
  communication: 'Communication style',
  visual: 'Visual identity',
  content: 'Content personality',
  audience: 'Target audience',
  needs: 'Customer needs',
  connection: 'Emotional connection',
  ambition: 'Ambition',
} as const

export type Trait = keyof typeof traits
export const compactTraits: Trait[] = ['audience', 'positioning', 'tone', 'usp']
export const extraTraits = (Object.keys(traits) as Trait[]).filter((trait) => !compactTraits.includes(trait))

export type Profile = {
  name: string
  offer: string
  goal: Goal
  type: BrandType | ''
  sample: boolean
  confirmed: Partial<Record<Trait, string>>
}
export const blankProfile: Profile = { name: '', offer: '', goal: 'Awareness', type: '', sample: false, confirmed: {} }

export const sampleProfile: Profile = {
  name: 'Pocket Orbit',
  offer: 'Refillable pocket notebooks for sketches on the go.',
  goal: 'Awareness',
  type: 'D2C',
  sample: true,
  confirmed: {
    audience: 'people who sketch on the go',
    positioning: 'a pocket-sized place for ideas',
    tone: 'curious and informal',
    usp: 'refillable pocket format',
    values: 'keep usable things in circulation',
  },
}

export function suggestTrait(trait: Trait, profile: Profile): string {
  const tone: Record<Goal, string> = {
    Awareness: 'curious and easy to understand',
    Leads: 'helpful and conversational',
    Sales: 'clear and direct',
  }
  switch (trait) {
    case 'tone': return tone[profile.goal]
    case 'positioning': return profile.offer.trim() ? 'Lead with the moment someone needs the offer' : ''
    case 'communication': return 'One clear idea at a time'
    default: return ''
  }
}

export function takeSnapshot(profile: Profile): Profile {
  const confirmed: Profile['confirmed'] = {}
  for (const key of Object.keys(traits) as Trait[]) {
    const value = profile.confirmed[key]?.trim()
    if (value) confirmed[key] = value
  }
  return { ...profile, name: profile.name.trim(), offer: profile.offer.trim(), confirmed }
}

export const directions = {
  cult: { name: 'Cult', summary: 'Make it a ritual people share.', tone: 'community-first', ink: '#d7fff1', background: '#143530', accent: '#83f2c6' },
  luxury: { name: '2× Luxury', summary: 'Frame it as something worth choosing.', tone: 'quiet and considered', ink: '#fff4e2', background: '#39253c', accent: '#f0ba90' },
  chaos: { name: 'Chaos', summary: 'Put it where nobody expects it.', tone: 'absurdist', ink: '#f8f3ff', background: '#322057', accent: '#e5ff78' },
  unfiltered: { name: 'Unfiltered', summary: 'Say the useful thing out loud.', tone: 'candid and direct', ink: '#fff1eb', background: '#482029', accent: '#ff8398' },
} as const

export type Direction = keyof typeof directions
export const directionKeys = Object.keys(directions) as Direction[]

const goalDetails: Record<Goal, { cta: string; tactic: string }> = {
  Awareness: { cta: 'Meet the brand', tactic: 'End with “Meet the brand” so people can explore it.' },
  Leads: { cta: 'Get in touch', tactic: 'End with “Get in touch” and point people to your interest form.' },
  Sales: { cta: 'Shop the offer', tactic: 'End with “Shop the offer” and point people to the offer page.' },
}

export type Mutation = { headline: string; tagline: string; campaign: string; tradeoff: string; cta: string }

export function generateMutation(profile: Profile, direction: Direction): Mutation {
  const name = profile.name
  const audience = profile.confirmed.audience?.trim()
  const audienceLine = audience ? 'Show how it could fit a real moment for ' + audience + '.' : 'Show one realistic occasion for the offer.'
  const { cta, tactic } = goalDetails[profile.goal]
  const headline: Record<Direction, Record<Goal, string>> = {
    cult: { Awareness: 'The ' + name + ' ritual.', Leads: 'Find your ' + name + ' people.', Sales: 'Make ' + name + ' your ritual.' },
    luxury: { Awareness: name + ', in close-up.', Leads: 'A closer look at ' + name + '.', Sales: 'Make room for ' + name + '.' },
    chaos: { Awareness: 'Breaking news: ' + name + '.', Leads: 'Can we talk about ' + name + '?', Sales: name + '. It’s very serious business.' },
    unfiltered: { Awareness: 'Here’s the point of ' + name + '.', Leads: 'Ask us about ' + name + '.', Sales: 'What you get with ' + name + '.' },
  }
  const concepts: Record<Direction, Pick<Mutation, 'tagline' | 'campaign' | 'tradeoff'>> = {
    cult: {
      tagline: 'Good things become rituals when you share them.',
      campaign: 'Start a “show us your ritual” series. Film one everyday way to use the offer, then invite people to share their version.',
      tradeoff: 'This works best with a routine people already enjoy. It takes participation to keep the series going.',
    },
    luxury: {
      tagline: 'A moment for the details.',
      campaign: 'Make a three-frame detail study. Show the offer in full, zoom in on one real detail, then show it in use. Give each frame room to breathe.',
      tradeoff: 'The quieter pacing leaves less room for explanation. The details have to carry the story.',
    },
    chaos: {
      tagline: 'An unnecessarily dramatic introduction.',
      campaign: 'Stage a mock breaking-news bulletin about an ordinary problem the offer addresses. Use a straight-faced presenter, then cut to a plain demonstration.',
      tradeoff: 'The joke can steal the attention. Put the actual offer on screen before the punchline.',
    },
    unfiltered: {
      tagline: 'Here’s what we make, in plain words.',
      campaign: 'Film a one-take explanation. Open with the offer in your own words and follow it with one real example of using it.',
      tradeoff: 'There’s less room for mystery. Choose an example that shows the value without a sales pitch.',
    },
  }
  const concept = concepts[direction]
  return {
    ...concept,
    headline: headline[direction][profile.goal],
    campaign: [concept.campaign, 'Offer on screen: “' + profile.offer + '”', audienceLine, tactic].join(' '),
    cta,
  }
}

export function officialReferralUrl(value?: string) {
  if (!value?.trim()) return null
  try {
    const url = new URL(value.trim())
    const official = url.hostname === 'jammie.ai' || url.hostname.endsWith('.jammie.ai')
    return url.protocol === 'https:' && official && !url.username && !url.password && !url.port ? url.href : null
  } catch {
    return null
  }
}

export function incomingReferral(url: URL) {
  const codes = url.searchParams.getAll('ref')
  return codes.length === 1 && /^[0-9a-f]{24}$/.test(codes[0]) ? codes[0] : null
}

export function inviteUrl(page: URL, code: string) {
  const url = new URL(page.pathname, page.origin)
  url.searchParams.set('ref', code)
  return url.href
}

export function teamInvitation(page: URL, code: string) {
  const link = inviteUrl(page, code)
  const title = 'Jammie Brand Mutation Lab'
  const message = 'Can you beat my three rounds in the ' + title + '?'
  const whatsapp = new URL('https://wa.me/')
  whatsapp.searchParams.set('text', message + ' ' + link)
  return { link, whatsapp: whatsapp.href, shareData: { title, text: message, url: link } }
}
