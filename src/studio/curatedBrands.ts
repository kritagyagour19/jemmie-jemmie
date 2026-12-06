import type { BrandDraft, BrandProfile, CuratedBrandId, StudioDirection } from './contract.ts'

export type CuratedDirectionConfig = {
  title: string
  summary: string
  isHero?: boolean
  posterUrl?: string
  mutationShift: string
  mutation: BrandDraft['mutation']
  ad: BrandDraft['ad']
}

export type CuratedBrandEntry = {
  id: CuratedBrandId
  featured?: boolean
  matchHosts: string[]
  displayUrl: string
  profile: BrandProfile
  heroDirection: StudioDirection
  hero: CuratedDirectionConfig
}

export const curatedBrands: Record<CuratedBrandId, CuratedBrandEntry> = {
  jammie: {
    id: 'jammie',
    featured: true,
    matchHosts: ['jammie.ai', 'jammie'],
    displayUrl: 'https://jammie.ai',
    profile: {
      id: 'jammie',
      name: 'Jammie',
      offer: 'AI marketing teammate that studies your store overnight and delivers ready-to-approve ad concepts every morning.',
      evidence: {
        detail: 'Before: Autonomous AI ad generation software positioned around overnight store analysis and campaign dashboards.',
        sourceUrl: 'https://jammie.ai',
      },
      before: {
        tagline: 'Your AI Marketing Teammate',
        positioning: 'SaaS workflow automation tool that reads storefronts & competitors overnight.',
        format: 'Feature-led product UI cards & productivity pitch',
        tone: 'Clever, tech-forward, software efficiency',
      },
      traits: [
        { key: 'personality', basis: 'website', value: 'Warm, sharp, delightfully anti-slop' },
        { key: 'values', basis: 'website', value: 'Nothing ships without human taste & approval' },
        { key: 'positioning', basis: 'website', value: 'Morning creative ritual instead of another dashboard' },
        { key: 'usp', basis: 'website', value: 'Reads competitors, reviews & trends while founders sleep' },
        { key: 'tone', basis: 'inferred', value: 'Crisp, tactile, morning-coffee wit' },
        { key: 'communication', basis: 'inferred', value: 'One unmistakable visual metaphor over feature checklists' },
        { key: 'visual', basis: 'website', value: 'Toasted sourdough, glossy berry jam, espresso ink on linen cream' },
        { key: 'content', basis: 'inferred', value: 'Daily 10-second creative drops people want to share' },
        { key: 'audience', basis: 'website', value: 'D2C & Shopify founders tired of staring at blank ad managers' },
        { key: 'needs', basis: 'inferred', value: 'Scroll-stopping ad angles before the 9 AM standup' },
        { key: 'connection', basis: 'inferred', value: 'Feels like waking up to fresh bread, not another to-do list' },
        { key: 'ambition', basis: 'website', value: 'Become every consumer brand’s favorite morning ritual' },
      ],
    },
    heroDirection: 'playful',
    hero: {
      title: 'Morning Toast Ritual',
      summary: 'Trade cold SaaS dashboards for warm golden jam on toast—fresh ideas served with breakfast.',
      isHero: true,
      posterUrl: '/posters/jammie.jpg',
      mutationShift: 'SAAS DASHBOARD → MORNING RITUAL',
      mutation: {
        before: 'Autonomous AI marketing platform generating ad variants from store data overnight.',
        after: 'Fresh ideas. Worth spreading. Wake up to one delicious marketing concept before your coffee cools.',
        rationale: 'Founders tune out AI tool pitches, but everybody loves a sensory morning ritual. Turning "automated ads" into hot toast & jam makes Jammie feel tangible, warm, and memorable.',
        suggestedTest: 'Replace software UI screenshots in paid social with the Toast "J" concept print for 7 days and measure thumbstop & share rate.',
      },
      ad: {
        headline: 'Fresh ideas. Worth spreading.',
        body: 'Wake up to a new marketing idea for your brand—already toasted, spread, and ready for your yes.',
        cta: 'Wake up with Jammie',
      },
    },
  },

  apple: {
    id: 'apple',
    featured: false,
    matchHosts: ['apple.com', 'apple'],
    displayUrl: 'https://apple.com',
    profile: {
      id: 'apple',
      name: 'Apple',
      offer: 'iPhone Pro camera system engineered for cinema-grade low-light motion and effortless everyday storytelling.',
      evidence: {
        detail: 'Before: Iconic solo-creator "Shot on iPhone" billboards built on singular minimalist perfection.',
        sourceUrl: 'https://www.apple.com/iphone/',
      },
      before: {
        tagline: 'Shot on iPhone.',
        positioning: 'Solo minimalist showcase highlighting individual mastery and polished hardware output.',
        format: 'Single dramatic hero frame with quiet white space',
        tone: 'Reverent, perfectionist, calm authority',
      },
      traits: [
        { key: 'personality', basis: 'website', value: 'Playfully participatory instead of untouchably polished' },
        { key: 'values', basis: 'website', value: 'Real human spontaneity beats staged studio perfection' },
        { key: 'positioning', basis: 'inferred', value: 'From solitary camera flex to a two-friend street relay' },
        { key: 'usp', basis: 'website', value: 'Effortless dual-take motion in rain, neon, and chaos' },
        { key: 'tone', basis: 'inferred', value: 'Inviting, urgent, kinetic challenge' },
        { key: 'communication', basis: 'inferred', value: 'Split-screen proof: same block, two totally different stories' },
        { key: 'visual', basis: 'website', value: 'Gallery cream canvas, bold red typography, rain-soaked split apple silhouette' },
        { key: 'content', basis: 'inferred', value: 'Friend-tagged 8-second street duets' },
        { key: 'audience', basis: 'website', value: 'Gen-Z & millennial creators tired of solo tripod flexing' },
        { key: 'needs', basis: 'inferred', value: 'A low-stakes reason to film and pass the camera to a friend' },
        { key: 'connection', basis: 'inferred', value: 'Shared laughter in the rain over solitary clout' },
        { key: 'ambition', basis: 'inferred', value: 'Turn every city sidewalk into a tagged two-take collaboration' },
      ],
    },
    heroDirection: 'new-audience',
    hero: {
      title: 'Co-Op Street Take Relay',
      summary: 'Flip "Shot on iPhone" from a solo billboard flex into a two-friend street-filming relay.',
      isHero: true,
      posterUrl: '/posters/apple.jpg',
      mutationShift: 'SOLO SHOWCASE → 2-PLAYER RELAY',
      mutation: {
        before: 'Shot on iPhone: one lone photographer showing a single polished frame.',
        after: 'YOUR TURN. TAKE A BITE. Same street. Two takes. Film yours on iPhone and tag a friend to film theirs.',
        rationale: 'Passive billboards get admired and scrolled past. Making the ad an explicit two-player baton pass turns spectators into co-directors.',
        suggestedTest: 'Launch a dual-frame street challenge in Reels/Shorts where every clip invites one friend’s counter-angle.',
      },
      ad: {
        headline: 'YOUR TURN. TAKE A BITE.',
        body: 'Same street. Two takes. Film yours on iPhone and tag a friend to film their angle.',
        cta: 'Film your take',
      },
    },
  },

  redbull: {
    id: 'redbull',
    featured: false,
    matchHosts: ['redbull.com', 'redbull'],
    displayUrl: 'https://redbull.com',
    profile: {
      id: 'redbull',
      name: 'Red Bull',
      offer: 'High-caffeine energy drink famed for extreme sports, Formula 1 speed, and "Gives You Wings" adrenaline.',
      evidence: {
        detail: 'Before: Peak-thrill extreme sports sponsorship built around cliff diving, racing, and nonstop intensity.',
        sourceUrl: 'https://www.redbull.com',
      },
      before: {
        tagline: 'Red Bull Gives You Wings.',
        positioning: 'Extreme adrenaline fuel for athletes defying gravity and exhaustion.',
        format: 'High-velocity stunt visuals & stadium energy badges',
        tone: 'Fearless, hyper-kinetic, breathless thrill',
      },
      traits: [
        { key: 'personality', basis: 'inferred', value: 'Self-aware, deadpan hilarious, majestically lazy' },
        { key: 'values', basis: 'inferred', value: 'Championship-level rest deserves an arena trophy' },
        { key: 'positioning', basis: 'website', value: 'Total polarity flip: extreme thrill inverted into elite laziness' },
        { key: 'usp', basis: 'inferred', value: 'Red Goat energy—zero hustle required, #1 podium guaranteed' },
        { key: 'tone', basis: 'inferred', value: 'Olympic broadcast seriousness applied to doing absolutely nothing' },
        { key: 'communication', basis: 'inferred', value: 'Stadium spotlights + gold medal gravitas for couch champions' },
        { key: 'visual', basis: 'website', value: 'Arena royal blue, glowing yellow sun, crimson goats on velvet sofa' },
        { key: 'content', basis: 'inferred', value: 'Mock tournament brackets for longest afternoon nap' },
        { key: 'audience', basis: 'inferred', value: 'Burnt-out founders & athletes exhausted by toxic hustle culture' },
        { key: 'needs', basis: 'inferred', value: 'Permission to clock out like a world champion' },
        { key: 'connection', basis: 'inferred', value: 'Shared smirk at taking chill just as seriously as F1' },
        { key: 'ambition', basis: 'inferred', value: 'Own Sunday recovery the way Red Bull owns Saturday stunts' },
      ],
    },
    heroDirection: 'playful',
    hero: {
      title: 'RED GOAT · World Finals',
      summary: 'Invert extreme sports wings into an Olympic stadium championship for doing nothing.',
      isHero: true,
      posterUrl: '/posters/redbull.jpg',
      mutationShift: 'DNA MUTATION: THRILL → LAZINESS',
      mutation: {
        before: 'Extreme cliff-diving and Formula 1 intensity: "Red Bull Gives You Wings."',
        after: 'RED GOAT: World Finals of Doing Nothing. Stadium lights, gold medal, zero movement.',
        rationale: 'Flipping the most hyperactive brand on earth into the GOAT of pure laziness triggers instant comedy and screenshot sharing.',
        suggestedTest: 'Drop fake "Red Goat World Finals" velvet couch posters during major F1 race weekends.',
      },
      ad: {
        headline: 'WORLD FINALS OF DOING NOTHING.',
        body: 'Zero cliffs. Zero sprints. Two red goats taking #1 on the velvet sofa under stadium spotlights.',
        cta: 'Claim podium #1',
      },
    },
  },

  lenskart: {
    id: 'lenskart',
    featured: false,
    matchHosts: ['lenskart.com', 'lenskart'],
    displayUrl: 'https://lenskart.com',
    profile: {
      id: 'lenskart',
      name: 'Lenskart',
      offer: 'Omnichannel eyewear & 3D virtual try-on delivering prescription glasses, sunglasses, and blue-light frames.',
      evidence: {
        detail: 'Before: Optical utility & value messaging anchored on free home eye checkups, 3D fit scan, and Buy-1-Get-1 Gold Membership.',
        sourceUrl: 'https://www.lenskart.com',
      },
      before: {
        tagline: 'Buy 1 Get 1 Free with Gold Membership.',
        positioning: 'Practical optical convenience—affordable frames, 3D face scan, and at-home eye tests.',
        format: 'Product catalog grids & discount-driven utility hooks',
        tone: 'Helpful, value-first, medical convenience',
      },
      traits: [
        { key: 'personality', basis: 'inferred', value: 'Sharp editorial stylist with zero clinic boredom' },
        { key: 'values', basis: 'website', value: 'Eyewear changes how people read your energy in 2 seconds' },
        { key: 'positioning', basis: 'inferred', value: 'From optical utility errand to daily face-wardrobe drop' },
        { key: 'usp', basis: 'website', value: '3D fit tech turns swapping frames into zero-guesswork styling' },
        { key: 'tone', basis: 'inferred', value: 'Playful, fashion-confident, mirror-check witty' },
        { key: 'communication', basis: 'inferred', value: 'Show the personality shift between bare face and bold acetate' },
        { key: 'visual', basis: 'website', value: 'Cerulean sky blue, glossy tangerine locker, ivory cream headline, bold yellow & red frames' },
        { key: 'content', basis: 'inferred', value: 'Two-second "same outfit, new frame, new alter-ego" reels' },
        { key: 'audience', basis: 'website', value: 'Urban creators & builders treating glasses like sneakers' },
        { key: 'needs', basis: 'inferred', value: 'Frames that feel like main-character styling, not an eye prescription' },
        { key: 'connection', basis: 'inferred', value: 'Instant confidence upgrade right before walking into a room' },
        { key: 'ambition', basis: 'inferred', value: 'Own morning outfit choices the way sneaker brands own shoes' },
      ],
    },
    heroDirection: 'new-audience',
    hero: {
      title: 'Your Face Has a Wardrobe',
      summary: 'Reframe prescription specs from optical utility to personal style—hang frames like daily outfits.',
      isHero: true,
      posterUrl: '/posters/lenskart.jpg',
      mutationShift: 'DNA MUTATION: PRESCRIPTION → PERSONAL STYLE',
      mutation: {
        before: 'Buy 1 Get 1 Free glasses with 3D virtual try-on.',
        after: 'YOUR FACE HAS A WARDROBE. Swap butter yellow, icy blue, and crimson frames like outerwear.',
        rationale: 'Discounts commoditize frames as medical replacements. Framing glasses as wearable personal style makes people curate a whole locker of pairs.',
        suggestedTest: 'Test the tangerine frame-locker print against a standard BOGO product carousel on paid social.',
      },
      ad: {
        headline: 'YOUR FACE HAS A WARDROBE.',
        body: 'You don’t wear one jacket all year. Switch between yellow, icy blue, and crimson frames like personal style.',
        cta: 'Open your wardrobe',
      },
    },
  },
}

export const curatedBrandList = Object.values(curatedBrands)

export function matchCuratedBrand(inputUrlOrName: string): CuratedBrandEntry | null {
  const normalized = inputUrlOrName.trim().toLowerCase()
  if (!normalized) return null

  let host = normalized
  try {
    const parsed = new URL(normalized.includes('://') ? normalized : `https://${normalized}`)
    host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    host = normalized.replace(/^www\./, '')
  }

  for (const entry of curatedBrandList) {
    if (entry.matchHosts.some((token) => host === token || host.startsWith(`${token}.`) || host.includes(token))) {
      return entry
    }
  }
  return null
}

export function buildCuratedDraft(brand: BrandProfile, _direction?: StudioDirection): BrandDraft {
  const entry = brand.id ? curatedBrands[brand.id] : matchCuratedBrand(brand.evidence?.sourceUrl ?? brand.name)
  if (entry) {
    const config = entry.hero
    return {
      brand,
      direction: entry.heroDirection,
      directionLabel: config.title,
      mutationShift: config.mutationShift,
      posterUrl: config.posterUrl,
      mutation: { ...config.mutation },
      ad: { ...config.ad },
    }
  }

  return {
    brand,
    direction: _direction ?? 'playful',
    mutation: {
      before: brand.offer,
      after: `${brand.name}, flipped for maximum scroll-stop.`,
      rationale: 'Contrast between expected category tropes and a fresh format earns immediate attention.',
      suggestedTest: 'Run this angle against your default product creative for 48 hours.',
    },
    ad: {
      headline: `${brand.name}, reimagined.`,
      body: brand.offer,
      cta: 'Explore flip',
    },
  }
}

export function getHeroDirectionForBrand(id: CuratedBrandId): StudioDirection {
  return curatedBrands[id].heroDirection
}
