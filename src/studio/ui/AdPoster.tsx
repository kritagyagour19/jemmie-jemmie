import { useEffect, useRef, type RefObject } from 'react'
import type { AdCopy, StudioDirection } from '../contract.ts'
import { directionMeta } from './studioModel.ts'

const POSTER_W = 1080
const POSTER_H = 1350
const DISPLAY_FONT = "'Sofia Sans Extra Condensed', 'Arial Narrow', Arial, sans-serif"
const BODY_FONT = "'Hanken Grotesk', Arial, sans-serif"
const MONO_FONT = "'JetBrains Mono', monospace"

type ProductCategory =
  | 'footwear'
  | 'eyewear'
  | 'beverage'
  | 'audio'
  | 'apparel'
  | 'beauty'
  | 'watch'
  | 'tech'
  | 'general'

const categoryLabels: Record<ProductCategory, string> = {
  footwear: 'SNEAKERS · FOOTWEAR',
  eyewear: 'OPTICAL · EYEWEAR',
  beverage: 'CRAFT · BEVERAGE',
  audio: 'STUDIO · AUDIO',
  apparel: 'WARDROBE · APPAREL',
  beauty: 'BOTTLE · SKINCARE',
  watch: 'PRECISION · TIMEPIECE',
  tech: 'DIGITAL · PLATFORM',
  general: 'CONCEPT · EDITION',
}

function detectProductCategory(brandName: string, productHint: string | undefined, ad: AdCopy): ProductCategory {
  const haystack = `${brandName} ${productHint ?? ''} ${ad.headline} ${ad.body}`.toLowerCase()
  if (/\b(shoe|shoes|sneaker|sneakers|footwear|boot|boots|runner|running|trainer|trainers|kick|kicks|sole|nike|jordan|adidas|puma|reebok|asics)\b/.test(haystack)) {
    return 'footwear'
  }
  if (/\b(glass|glasses|eyewear|sunglass|sunglasses|frame|frames|lens|lenses|optic|optical|lenskart|rayban)\b/.test(haystack)) {
    return 'eyewear'
  }
  if (/\b(coffee|espresso|latte|tea|matcha|drink|drinks|beverage|energy|soda|can|cans|bottle|brew|starbucks|coca|pepsi|redbull|monster)\b/.test(haystack)) {
    return 'beverage'
  }
  if (/\b(audio|music|headphone|headphones|earbud|earbuds|speaker|sound|podcast|spotify|beats|bose|sonos|vinyl)\b/.test(haystack)) {
    return 'audio'
  }
  if (/\b(shirt|hoodie|jacket|coat|dress|denim|fashion|apparel|clothing|wear|zara|uniqlo)\b/.test(haystack)) {
    return 'apparel'
  }
  if (/\b(skin|skincare|serum|cream|perfume|fragrance|makeup|beauty|cosmetic|cleanser|sephora|glossier)\b/.test(haystack)) {
    return 'beauty'
  }
  if (/\b(watch|watches|timepiece|chronograph|rolex|omega|casio)\b/.test(haystack)) {
    return 'watch'
  }
  if (/\b(software|saas|platform|payment|payments|finance|fintech|cloud|api|code|app|workspace|checkout|stripe|notion|shopify|figma)\b/.test(haystack)) {
    return 'tech'
  }
  return 'general'
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  for (const word of tokens) {
    const combined = line ? `${line} ${word}` : word
    if (ctx.measureText(combined).width <= width) {
      line = combined
      continue
    }
    if (line) lines.push(line)
    line = ''
    if (ctx.measureText(word).width <= width) {
      line = word
      continue
    }
    for (const ch of word) {
      if (ctx.measureText(line + ch).width > width && line) {
        lines.push(line)
        line = ''
      }
      line += ch
    }
  }
  if (line) lines.push(line)
  return lines
}

function clampLines(ctx: CanvasRenderingContext2D, lines: string[], width: number, limit: number): string[] {
  if (lines.length <= limit) return lines
  const clipped = lines.slice(0, limit)
  let tail = clipped[limit - 1]
  while (tail.length > 1 && ctx.measureText(tail + '…').width > width) {
    tail = tail.slice(0, -1).trimEnd()
  }
  clipped[limit - 1] = `${tail}…`
  return clipped
}

function layoutBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  maxSize: number,
  minSize: number,
  limit: number,
  weight: number,
  family: string,
  lineHeightRatio: number,
) {
  let size = maxSize
  ctx.font = `${weight} ${size}px ${family}`
  let lines = wrapText(ctx, text, width)
  while (lines.length > limit && size > minSize) {
    size -= 2
    ctx.font = `${weight} ${size}px ${family}`
    lines = wrapText(ctx, text, width)
  }
  const finalLines = clampLines(ctx, lines, width, limit)
  const lineHeight = size * lineHeightRatio
  return {
    font: `${weight} ${size}px ${family}`,
    size,
    lineHeight,
    lines: finalLines,
    totalHeight: finalLines.length > 0 ? (finalLines.length - 1) * lineHeight + size : 0,
  }
}

function paintCenteredBlock(ctx: CanvasRenderingContext2D, block: ReturnType<typeof layoutBlock>, cx: number, y: number) {
  ctx.font = block.font
  ctx.textAlign = 'center'
  block.lines.forEach((line, index) => {
    ctx.fillText(line, cx, y + index * block.lineHeight)
  })
  ctx.textAlign = 'left'
}

function drawStudioStage(ctx: CanvasRenderingContext2D, direction: StudioDirection) {
  const { background, surface, ink, accent } = directionMeta[direction]
  const cx = POSTER_W / 2
  const stageCenterY = 716

  const beam = ctx.createRadialGradient(cx, 120, 40, cx, 620, 740)
  beam.addColorStop(0, `${ink}1c`)
  beam.addColorStop(0.55, `${accent}16`)
  beam.addColorStop(1, `${background}00`)
  ctx.fillStyle = beam
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  const discGlow = ctx.createRadialGradient(cx, stageCenterY - 24, 18, cx, stageCenterY - 24, 240)
  discGlow.addColorStop(0, `${accent}ee`)
  discGlow.addColorStop(0.48, `${accent}55`)
  discGlow.addColorStop(1, `${background}00`)
  ctx.fillStyle = discGlow
  ring(ctx, cx, stageCenterY - 24, 240)
  ctx.fill()

  ctx.save()
  const sunGrad = ctx.createLinearGradient(cx, stageCenterY - 175, cx, stageCenterY + 125)
  sunGrad.addColorStop(0, `${ink}38`)
  sunGrad.addColorStop(0.45, `${accent}48`)
  sunGrad.addColorStop(1, `${surface}00`)
  ctx.fillStyle = sunGrad
  ring(ctx, cx, stageCenterY - 24, 154)
  ctx.fill()
  ctx.restore()

  const floorGrad = ctx.createLinearGradient(0, 818, 0, POSTER_H)
  floorGrad.addColorStop(0, `${surface}55`)
  floorGrad.addColorStop(0.35, `${background}cc`)
  floorGrad.addColorStop(1, background)
  ctx.fillStyle = floorGrad
  ctx.fillRect(0, 818, POSTER_W, POSTER_H - 818)

  ctx.strokeStyle = `${ink}24`
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(64, 818)
  ctx.lineTo(POSTER_W - 64, 818)
  ctx.stroke()

  const shadow = ctx.createRadialGradient(cx, 838, 10, cx, 838, 225)
  shadow.addColorStop(0, 'rgba(0, 0, 0, .64)')
  shadow.addColorStop(0.65, 'rgba(0, 0, 0, .24)')
  shadow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = shadow
  ctx.beginPath()
  ctx.ellipse(cx, 838, 225, 36, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  const plinthGrad = ctx.createLinearGradient(cx - 210, 834, cx + 210, 880)
  plinthGrad.addColorStop(0, surface)
  plinthGrad.addColorStop(0.5, `${ink}34`)
  plinthGrad.addColorStop(1, background)
  ctx.fillStyle = plinthGrad
  ctx.strokeStyle = `${accent}88`
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(cx, 836, 198, 28, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawSneakerObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.rotate(-0.11)
  ctx.shadowColor = 'rgba(0, 0, 0, .58)'
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 22

  // Upper athletic silhouette
  const upperGrad = ctx.createLinearGradient(-190, -110, 190, 90)
  upperGrad.addColorStop(0, '#ffffff')
  upperGrad.addColorStop(0.35, accent)
  upperGrad.addColorStop(0.78, '#d7192f')
  upperGrad.addColorStop(1, surface)

  ctx.fillStyle = upperGrad
  ctx.beginPath()
  ctx.moveTo(-175, 42)
  ctx.bezierCurveTo(-188, -10, -168, -94, -120, -106)
  ctx.bezierCurveTo(-82, -116, -68, -68, -22, -62)
  ctx.lineTo(44, -92)
  ctx.bezierCurveTo(64, -100, 86, -86, 86, -54)
  ctx.bezierCurveTo(132, -32, 188, 6, 192, 46)
  ctx.closePath()
  ctx.fill()

  // Collar + heel sheen overlay
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = 'rgba(255, 255, 255, .28)'
  ctx.beginPath()
  ctx.ellipse(-62, -68, 42, 18, -0.35, 0, Math.PI * 2)
  ctx.fill()

  // Crisp lace bars
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const lx = 26 + i * 24
    const ly = -54 + i * 13
    ctx.beginPath()
    ctx.moveTo(lx - 14, ly - 10)
    ctx.lineTo(lx + 10, ly + 8)
    ctx.stroke()
  }

  // Sculpted dynamic side speed stripe / crest
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(-124, -14)
  ctx.quadraticCurveTo(-22, 32, 148, -4)
  ctx.quadraticCurveTo(-18, 56, -138, 12)
  ctx.closePath()
  ctx.fill()

  // Thick cushioned white midsole wedge + Air window
  const soleGrad = ctx.createLinearGradient(-185, 38, 195, 92)
  soleGrad.addColorStop(0, '#f8fafc')
  soleGrad.addColorStop(0.6, '#ffffff')
  soleGrad.addColorStop(1, '#cbd5e1')

  ctx.fillStyle = soleGrad
  ctx.beginPath()
  ctx.moveTo(-182, 40)
  ctx.lineTo(195, 44)
  ctx.bezierCurveTo(202, 74, 178, 88, 134, 88)
  ctx.lineTo(-148, 86)
  ctx.bezierCurveTo(-186, 84, -192, 62, -182, 40)
  ctx.closePath()
  ctx.fill()

  // Air cushion capsule inside heel midsole
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(-132, 56, 74, 18, 9)
  ctx.fill()

  // Outsole rim strip
  ctx.strokeStyle = 'rgba(15, 23, 42, .4)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-162, 85)
  ctx.lineTo(164, 87)
  ctx.stroke()

  ctx.restore()
}

function drawBeverageObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.rotate(-0.08)
  ctx.shadowColor = 'rgba(0, 0, 0, .55)'
  ctx.shadowBlur = 28
  ctx.shadowOffsetY = 18

  const canGrad = ctx.createLinearGradient(-72, -140, 78, 140)
  canGrad.addColorStop(0, '#e2e8f0')
  canGrad.addColorStop(0.28, '#ffffff')
  canGrad.addColorStop(0.55, accent)
  canGrad.addColorStop(1, surface)

  ctx.fillStyle = canGrad
  ctx.beginPath()
  ctx.roundRect(-72, -138, 144, 276, 26)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.roundRect(-72, -32, 144, 72, 4)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(0, -124, 58, 12, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(255, 255, 255, .7)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(-72, -138, 144, 276, 26)
  ctx.stroke()
  ctx.restore()
}

function drawEyewearObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.rotate(-0.06)
  ctx.shadowColor = 'rgba(0, 0, 0, .5)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 16

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.moveTo(-26, -10)
  ctx.quadraticCurveTo(0, -28, 26, -10)
  ctx.stroke()

  for (const dir of [-1, 1] as const) {
    const lx = dir * 92
    const lensGrad = ctx.createRadialGradient(lx - 20, -24, 8, lx, 0, 78)
    lensGrad.addColorStop(0, '#ffffff')
    lensGrad.addColorStop(0.25, accent)
    lensGrad.addColorStop(0.85, surface)
    lensGrad.addColorStop(1, '#09090b')
    ctx.fillStyle = lensGrad
    ctx.beginPath()
    ctx.roundRect(lx - 72, -52, 144, 108, [26, 26, 56, 56])
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 9
    ctx.stroke()
  }
  ctx.restore()
}

function drawAudioObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, .55)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 16

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 16
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 8, 114, Math.PI * 0.92, Math.PI * 2.08)
  ctx.stroke()

  for (const dir of [-1, 1] as const) {
    const cx = dir * 112
    const cupGrad = ctx.createRadialGradient(cx - 12, 12, 8, cx, 26, 56)
    cupGrad.addColorStop(0, '#ffffff')
    cupGrad.addColorStop(0.4, accent)
    cupGrad.addColorStop(1, surface)
    ctx.fillStyle = cupGrad
    ctx.beginPath()
    ctx.roundRect(cx - 32, -24, 64, 104, 28)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, .75)'
    ctx.lineWidth = 4
    ctx.stroke()
  }
  ctx.restore()
}

function drawTechObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.rotate(-0.09)
  ctx.shadowColor = 'rgba(0, 0, 0, .55)'
  ctx.shadowBlur = 28
  ctx.shadowOffsetY = 18

  const cardBack = ctx.createLinearGradient(-150, -95, 160, 100)
  cardBack.addColorStop(0, surface)
  cardBack.addColorStop(1, '#090d1e')
  ctx.fillStyle = cardBack
  ctx.beginPath()
  ctx.roundRect(-146, -86, 292, 182, 24)
  ctx.fill()

  ctx.rotate(0.11)
  const cardFront = ctx.createLinearGradient(-145, -90, 150, 95)
  cardFront.addColorStop(0, '#ffffff')
  cardFront.addColorStop(0.45, accent)
  cardFront.addColorStop(1, '#d7192f')
  ctx.fillStyle = cardFront
  ctx.beginPath()
  ctx.roundRect(-136, -80, 272, 170, 22)
  ctx.fill()

  ctx.shadowColor = 'transparent'
  ctx.fillStyle = 'rgba(255, 255, 255, .85)'
  ctx.beginPath()
  ctx.roundRect(-102, -38, 52, 38, 8)
  ctx.fill()
  ctx.fillStyle = 'rgba(15, 23, 42, .4)'
  ctx.beginPath()
  ctx.roundRect(-102, 24, 148, 14, 7)
  ctx.fill()
  ctx.restore()
}

function drawApparelObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, .55)'
  ctx.shadowBlur = 28
  ctx.shadowOffsetY = 18

  const coat = ctx.createLinearGradient(-130, -110, 140, 120)
  coat.addColorStop(0, '#ffffff')
  coat.addColorStop(0.35, accent)
  coat.addColorStop(1, surface)
  ctx.fillStyle = coat
  ctx.beginPath()
  ctx.moveTo(-44, -108)
  ctx.lineTo(-142, -52)
  ctx.lineTo(-108, 48)
  ctx.lineTo(-68, 36)
  ctx.lineTo(-76, 126)
  ctx.lineTo(76, 126)
  ctx.lineTo(68, 36)
  ctx.lineTo(108, 48)
  ctx.lineTo(142, -52)
  ctx.lineTo(44, -108)
  ctx.quadraticCurveTo(0, -80, -44, -108)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawBeautyObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, .55)'
  ctx.shadowBlur = 26
  ctx.shadowOffsetY = 18

  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.roundRect(-28, -124, 56, 48, 8)
  ctx.fill()

  const bottle = ctx.createLinearGradient(-74, -70, 74, 130)
  bottle.addColorStop(0, '#ffffff')
  bottle.addColorStop(0.38, accent)
  bottle.addColorStop(1, surface)
  ctx.fillStyle = bottle
  ctx.beginPath()
  ctx.roundRect(-72, -72, 144, 198, 28)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = 'rgba(255, 255, 255, .82)'
  ctx.beginPath()
  ctx.roundRect(-42, -10, 84, 72, 10)
  ctx.fill()
  ctx.restore()
}

function drawWatchObject(ctx: CanvasRenderingContext2D, accent: string, surface: string) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, .55)'
  ctx.shadowBlur = 26
  ctx.shadowOffsetY = 16

  ctx.fillStyle = surface
  ctx.beginPath()
  ctx.roundRect(-42, -138, 84, 276, 18)
  ctx.fill()

  const dial = ctx.createRadialGradient(-18, -22, 8, 0, 0, 88)
  dial.addColorStop(0, '#ffffff')
  dial.addColorStop(0.35, accent)
  dial.addColorStop(1, '#090d1e')
  ctx.fillStyle = dial
  ring(ctx, 0, 0, 82)
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 8
  ctx.stroke()

  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, -44)
  ctx.moveTo(0, 0)
  ctx.lineTo(34, 18)
  ctx.stroke()
  ctx.restore()
}

function drawProductCenterpiece(
  ctx: CanvasRenderingContext2D,
  category: ProductCategory,
  direction: StudioDirection,
) {
  const { background, surface, accent, ink } = directionMeta[direction]
  ctx.save()
  ctx.translate(POSTER_W / 2, 690)

  if (category === 'footwear') {
    drawSneakerObject(ctx, accent, surface)
  } else if (category === 'beverage') {
    drawBeverageObject(ctx, accent, surface)
  } else if (category === 'eyewear') {
    drawEyewearObject(ctx, accent, surface)
  } else if (category === 'audio') {
    drawAudioObject(ctx, accent, surface)
  } else if (category === 'apparel') {
    drawApparelObject(ctx, accent, surface)
  } else if (category === 'beauty') {
    drawBeautyObject(ctx, accent, surface)
  } else if (category === 'watch') {
    drawWatchObject(ctx, accent, surface)
  } else if (category === 'tech') {
    drawTechObject(ctx, accent, surface)
  } else if (direction === 'premium') {
    ctx.save()
    ctx.rotate(-0.22)
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.ellipse(0, 0, 178 - i * 26, 54 - i * 8, 0.16 * i, 0, Math.PI * 2)
      ctx.strokeStyle = i === 0 ? accent : `${ink}88`
      ctx.lineWidth = i === 0 ? 5 : 2.5
      ctx.stroke()
    }
    ctx.restore()
    const orb = ctx.createRadialGradient(-34, -38, 12, 0, 0, 108)
    orb.addColorStop(0, '#ffffff')
    orb.addColorStop(0.22, accent)
    orb.addColorStop(0.65, surface)
    orb.addColorStop(1, '#09060c')
    ctx.fillStyle = orb
    ring(ctx, 0, 0, 96)
    ctx.fill()
  } else if (direction === 'new-audience') {
    const lenses = [
      { x: -72, y: 12, r: 84, tint: accent },
      { x: 72, y: -12, r: 84, tint: ink },
    ]
    for (const lens of lenses) {
      const glass = ctx.createRadialGradient(lens.x - 24, lens.y - 24, 10, lens.x, lens.y, lens.r)
      glass.addColorStop(0, '#ffffffcc')
      glass.addColorStop(0.32, `${lens.tint}88`)
      glass.addColorStop(0.8, `${surface}dd`)
      glass.addColorStop(1, `${background}ee`)
      ctx.fillStyle = glass
      ring(ctx, lens.x, lens.y, lens.r)
      ctx.fill()
      ctx.strokeStyle = accent
      ctx.lineWidth = 4
      ctx.stroke()
    }
  } else {
    const emblem = ctx.createLinearGradient(-110, -120, 120, 130)
    emblem.addColorStop(0, '#ffffff')
    emblem.addColorStop(0.28, accent)
    emblem.addColorStop(0.75, '#d7192f')
    emblem.addColorStop(1, '#260814')
    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, .55)'
    ctx.shadowBlur = 28
    ctx.shadowOffsetY = 16
    ctx.fillStyle = emblem
    ctx.beginPath()
    ctx.moveTo(18, -126)
    ctx.lineTo(-92, 16)
    ctx.lineTo(-10, 16)
    ctx.lineTo(-34, 132)
    ctx.lineTo(96, -18)
    ctx.lineTo(14, -18)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()
}

function drawJammieMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.fillStyle = '#d7192f'
  ring(ctx, x, y, 7)
  ctx.fill()
  ctx.fillStyle = '#fff4e2'
  ring(ctx, x - 2, y - 2, 2)
  ctx.fill()
  ctx.restore()
}

export function drawAdPoster(
  canvas: HTMLCanvasElement,
  brandName: string,
  direction: StudioDirection,
  ad: AdCopy,
  badgeLabel?: string,
  productHint?: string,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const meta = directionMeta[direction]
  const safeName = (brandName.trim() || 'Your Brand').toUpperCase()
  const safeHeadline = (ad.headline.trim() || `${safeName}, reimagined.`).toUpperCase()
  const safeBody = ad.body.trim() || productHint?.trim() || 'Add one sharp reason someone stops scrolling today.'
  const safeCta = ad.cta.trim() || 'Learn more'
  const category = detectProductCategory(brandName, productHint, ad)
  const cx = POSTER_W / 2

  ctx.clearRect(0, 0, POSTER_W, POSTER_H)
  ctx.fillStyle = meta.background
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  drawStudioStage(ctx, direction)

  ctx.strokeStyle = `${meta.ink}18`
  ctx.lineWidth = 1.5
  ctx.strokeRect(32, 32, POSTER_W - 64, POSTER_H - 64)

  ctx.textBaseline = 'middle'
  ctx.font = `800 24px ${MONO_FONT}`
  const kickerWidth = Math.min(540, ctx.measureText(safeName).width)
  ctx.fillStyle = meta.accent
  ctx.textAlign = 'center'
  ctx.fillText(safeName, cx, 78, 560)

  const ruleHalf = kickerWidth / 2 + 28
  ctx.strokeStyle = meta.accent
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(Math.max(82, cx - ruleHalf - 110), 78)
  ctx.lineTo(Math.max(82, cx - ruleHalf), 78)
  ctx.moveTo(Math.min(POSTER_W - 82, cx + ruleHalf), 78)
  ctx.lineTo(Math.min(POSTER_W - 82, cx + ruleHalf + 110), 78)
  ctx.stroke()

  ctx.textBaseline = 'top'
  const headlineBlock = layoutBlock(ctx, safeHeadline, 916, 122, 50, 3, 900, DISPLAY_FONT, 0.9)
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, .45)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8
  ctx.fillStyle = meta.ink
  paintCenteredBlock(ctx, headlineBlock, cx, 120)
  ctx.restore()

  const categoryTag = category !== 'general' ? categoryLabels[category] : (badgeLabel || meta.name).toUpperCase()
  const flipTag = `DNA FLIP · ${categoryTag}`
  const flipY = Math.min(448, 134 + headlineBlock.totalHeight)
  ctx.textAlign = 'center'
  ctx.font = `700 20px ${MONO_FONT}`
  ctx.fillStyle = meta.accent
  ctx.fillText(flipTag, cx, flipY, 840)
  ctx.textAlign = 'left'

  drawProductCenterpiece(ctx, category, direction)

  const bodyBlock = layoutBlock(ctx, safeBody, 860, 30, 20, 3, 500, BODY_FONT, 1.28)
  ctx.fillStyle = meta.ink
  ctx.globalAlpha = 0.94
  paintCenteredBlock(ctx, bodyBlock, cx, 916)
  ctx.globalAlpha = 1

  const ctaLabel = `${safeCta}  ↗`
  ctx.font = `800 25px ${BODY_FONT}`
  const ctaTextWidth = ctx.measureText(ctaLabel).width
  const pillWidth = Math.min(POSTER_W - 180, Math.max(260, Math.ceil(ctaTextWidth + 80)))
  const pillX = cx - pillWidth / 2
  const pillY = 1118
  const pillH = 66

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, .4)'
  ctx.shadowBlur = 20
  ctx.shadowOffsetY = 8
  ctx.fillStyle = meta.accent
  ctx.beginPath()
  ctx.roundRect(pillX, pillY, pillWidth, pillH, pillH / 2)
  ctx.fill()
  ctx.restore()

  ctx.fillStyle = meta.background
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(ctaLabel, cx, pillY + pillH / 2 + 1, pillWidth - 64)

  ctx.strokeStyle = `${meta.ink}22`
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(82, 1230)
  ctx.lineTo(POSTER_W - 82, 1230)
  ctx.stroke()

  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.font = `600 18px ${MONO_FONT}`
  ctx.fillStyle = meta.mutedInk
  ctx.fillText('UNOFFICIAL DESIGN CONCEPT', 82, 1256)

  ctx.textAlign = 'right'
  ctx.fillStyle = meta.ink
  ctx.globalAlpha = 0.9
  ctx.fillText('made with jammie', POSTER_W - 82, 1256)
  ctx.globalAlpha = 1
  const markOffset = ctx.measureText('made with jammie').width + 18
  drawJammieMark(ctx, POSTER_W - 82 - markOffset, 1266)
  ctx.textAlign = 'left'
}

export function AdPoster({
  canvasRef,
  brandName,
  productHint,
  direction,
  ad,
  badgeLabel,
  onBlobReady,
}: {
  canvasRef?: RefObject<HTMLCanvasElement | null>
  brandName: string
  productHint?: string
  direction: StudioDirection
  ad: AdCopy
  badgeLabel?: string
  onBlobReady?: (blob: Blob) => void
}) {
  const internalRef = useRef<HTMLCanvasElement>(null)
  const resolvedRef = canvasRef ?? internalRef
  const blobCb = useRef(onBlobReady)
  useEffect(() => {
    blobCb.current = onBlobReady
  }, [onBlobReady])

  useEffect(() => {
    const canvas = resolvedRef.current
    if (!canvas) return
    let active = true

    const paint = () => {
      if (!active) return
      drawAdPoster(canvas, brandName, direction, ad, badgeLabel, productHint)
      if (blobCb.current) {
        canvas.toBlob((blob) => {
          if (blob && active) blobCb.current?.(blob)
        }, 'image/png')
      }
    }

    paint()
    if (document.fonts?.ready) {
      void document.fonts.ready.then(paint)
    }

    return () => {
      active = false
    }
  }, [resolvedRef, brandName, productHint, direction, ad.headline, ad.body, ad.cta, badgeLabel])

  return (
    <canvas
      ref={resolvedRef}
      width={POSTER_W}
      height={POSTER_H}
      className="st-poster-canvas"
      role="img"
      aria-label={[brandName, ad.headline, ad.body, ad.cta, 'made with jammie'].join('. ')}
    />
  )
}
