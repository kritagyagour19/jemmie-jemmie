import { useEffect, useRef, type RefObject } from 'react'
import type { AdCopy, StudioDirection } from '../contract.ts'
import { directionMeta } from './studioModel.ts'

const POSTER_W = 1080
const POSTER_H = 1350
const DISPLAY_FONT = "'Sofia Sans Extra Condensed', 'Arial Narrow', Arial, sans-serif"
const BODY_FONT = "'Hanken Grotesk', Arial, sans-serif"
const MONO_FONT = "'JetBrains Mono', monospace"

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

function paintBlock(ctx: CanvasRenderingContext2D, block: ReturnType<typeof layoutBlock>, x: number, y: number) {
  ctx.font = block.font
  block.lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * block.lineHeight)
  })
}

function drawDirectionArt(ctx: CanvasRenderingContext2D, direction: StudioDirection) {
  const { accent, ink } = directionMeta[direction]
  ctx.save()
  ctx.beginPath()
  ctx.rect(58, 536, POSTER_W - 116, 336)
  ctx.clip()

  ctx.translate(POSTER_W / 2, 704)
  ctx.strokeStyle = accent
  ctx.fillStyle = accent

  if (direction === 'premium') {
    ctx.save()
    ctx.globalAlpha = 0.2
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-420, 0)
    ctx.lineTo(420, 0)
    ctx.moveTo(0, -130)
    ctx.lineTo(0, 130)
    ctx.stroke()
    ctx.restore()

    ctx.rotate(-0.2)
    for (let i = 0; i < 8; i++) {
      ctx.beginPath()
      ctx.ellipse(0, 0, 92 + i * 24, 44 + i * 10, 0.05 * i, 0, Math.PI * 2)
      ctx.lineWidth = i === 7 ? 2.5 : 1.4
      ctx.globalAlpha = 0.28 + i * 0.075
      ctx.stroke()
    }
    ctx.globalAlpha = 0.95
    ring(ctx, 0, 0, 14)
    ctx.fill()
    ctx.fillStyle = ink
    ring(ctx, 0, 0, 5)
    ctx.fill()
  }

  if (direction === 'new-audience') {
    ctx.save()
    ctx.setLineDash([7, 9])
    ctx.globalAlpha = 0.3
    ctx.lineWidth = 2
    ring(ctx, 0, 0, 134)
    ctx.stroke()
    ctx.restore()

    ctx.lineWidth = 2.4
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const x = Math.cos(a) * 158
      const y = Math.sin(a) * 60
      ring(ctx, x, y, 80)
      ctx.globalAlpha = 0.36
      ctx.stroke()
      ring(ctx, x * 1.38, y * 1.46, 8)
      ctx.globalAlpha = 0.92
      ctx.fill()
    }
    ctx.globalAlpha = 0.92
    ctx.fillStyle = ink
    ring(ctx, 0, 0, 10)
    ctx.fill()
  }

  if (direction === 'playful') {
    ctx.save()
    ctx.globalAlpha = 0.2
    ctx.lineWidth = 1.5
    for (let x = -340; x <= 340; x += 42) {
      ctx.beginPath()
      ctx.moveTo(x, -102)
      ctx.lineTo(x, 102)
      ctx.stroke()
    }
    ctx.restore()

    ctx.rotate(-0.08)
    ctx.lineWidth = 3.5
    ctx.lineJoin = 'round'
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = 0.35 + i * 0.11
      ctx.beginPath()
      ctx.moveTo(-340, -70 + i * 17)
      ctx.lineTo(-124, -70 + i * 17)
      ctx.lineTo(-40, 56 + i * 12)
      ctx.lineTo(74, -96 + i * 12)
      ctx.lineTo(148, 22 + i * 12)
      ctx.lineTo(340, 22 + i * 12)
      ctx.stroke()
    }
    ctx.globalAlpha = 0.96
    ctx.fillStyle = ink
    ring(ctx, 74, -36, 8)
    ctx.fill()
  }

  ctx.restore()
}

function drawJammieMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.fillStyle = '#d7192f'
  ring(ctx, x, y, 8)
  ctx.fill()
  ctx.fillStyle = '#fff4e2'
  ring(ctx, x - 2.5, y - 2.5, 2.2)
  ctx.fill()
  ctx.restore()
}

export function drawAdPoster(
  canvas: HTMLCanvasElement,
  brandName: string,
  direction: StudioDirection,
  ad: AdCopy,
  badgeLabel?: string,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const meta = directionMeta[direction]
  const safeName = brandName.trim() || 'Your Brand'
  const safeHeadline = ad.headline.trim() || `${safeName}, reimagined.`
  const safeBody = ad.body.trim() || 'Add one sharp reason someone stops scrolling today.'
  const safeCta = ad.cta.trim() || 'Learn more'

  ctx.clearRect(0, 0, POSTER_W, POSTER_H)
  ctx.fillStyle = meta.background
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  const topGlow = ctx.createRadialGradient(840, 240, 20, 820, 300, 680)
  topGlow.addColorStop(0, `${meta.accent}24`)
  topGlow.addColorStop(1, `${meta.background}00`)
  ctx.fillStyle = topGlow
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  const midGlow = ctx.createRadialGradient(POSTER_W / 2, 704, 20, POSTER_W / 2, 704, 410)
  midGlow.addColorStop(0, `${meta.accent}26`)
  midGlow.addColorStop(1, `${meta.background}00`)
  ctx.fillStyle = midGlow
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)

  ctx.strokeStyle = `${meta.accent}48`
  ctx.lineWidth = 2
  ctx.strokeRect(34, 34, POSTER_W - 68, POSTER_H - 68)
  if (direction === 'premium') {
    ctx.strokeStyle = `${meta.accent}26`
    ctx.lineWidth = 1
    ctx.strokeRect(46, 46, POSTER_W - 92, POSTER_H - 92)
  }

  ctx.textBaseline = 'top'
  ctx.fillStyle = meta.accent
  ctx.textAlign = 'right'
  ctx.font = `600 20px ${MONO_FONT}`
  ctx.fillText(badgeLabel ? badgeLabel.toUpperCase() : meta.name.toUpperCase(), POSTER_W - 78, 86)
  ctx.textAlign = 'left'

  const brandBlock = layoutBlock(ctx, safeName, 580, 42, 24, 2, 700, BODY_FONT, 1.15)
  ctx.fillStyle = meta.accent
  paintBlock(ctx, brandBlock, 82, 80)
  const brandBottom = 80 + brandBlock.totalHeight

  const headlineY = Math.max(194, brandBottom + 36)
  const headlineBlock = layoutBlock(ctx, safeHeadline, 916, 108, 44, 3, 900, DISPLAY_FONT, 0.96)
  ctx.fillStyle = meta.ink
  paintBlock(ctx, headlineBlock, 78, headlineY)

  // Showcase divider & geometric art band
  ctx.save()
  ctx.strokeStyle = `${meta.accent}24`
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(82, 536)
  ctx.lineTo(POSTER_W - 82, 536)
  ctx.moveTo(82, 872)
  ctx.lineTo(POSTER_W - 82, 872)
  ctx.stroke()
  ctx.restore()

  drawDirectionArt(ctx, direction)

  const bodyBlock = layoutBlock(ctx, safeBody, 904, 32, 20, 4, 500, BODY_FONT, 1.28)
  ctx.fillStyle = meta.ink
  if (direction === 'playful') {
    ctx.save()
    ctx.fillStyle = meta.accent
    ctx.fillRect(82, 916, 5, Math.min(180, bodyBlock.totalHeight + 6))
    ctx.restore()
    paintBlock(ctx, bodyBlock, 104, 916)
  } else {
    paintBlock(ctx, bodyBlock, 82, 916)
  }

  const ctaLabel = `${safeCta}  ↗`
  ctx.font = `800 26px ${BODY_FONT}`
  const ctaTextWidth = ctx.measureText(ctaLabel).width
  const pillWidth = Math.min(POSTER_W - 164, Math.max(250, Math.ceil(ctaTextWidth + 76)))
  const pillX = 82
  const pillY = 1138
  const pillH = 70

  ctx.fillStyle = meta.accent
  ctx.beginPath()
  ctx.roundRect(pillX, pillY, pillWidth, pillH, pillH / 2)
  ctx.fill()

  ctx.fillStyle = meta.background
  ctx.textBaseline = 'middle'
  ctx.fillText(ctaLabel, pillX + 38, pillY + pillH / 2 + 1, pillWidth - 76)

  ctx.strokeStyle = `${meta.accent}30`
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(82, 1236)
  ctx.lineTo(POSTER_W - 82, 1236)
  ctx.stroke()

  ctx.textBaseline = 'top'
  ctx.font = `600 20px ${MONO_FONT}`
  ctx.fillStyle = meta.accent
  ctx.fillText(`${meta.name.toLowerCase()} edition`, 82, 1258)

  ctx.textAlign = 'right'
  ctx.fillStyle = meta.ink
  ctx.globalAlpha = 0.92
  ctx.fillText('made with jammie', POSTER_W - 82, 1258)
  ctx.globalAlpha = 1
  const markOffset = ctx.measureText('made with jammie').width + 20
  drawJammieMark(ctx, POSTER_W - 82 - markOffset, 1269)
  ctx.textAlign = 'left'
}

export function AdPoster({
  canvasRef,
  brandName,
  direction,
  ad,
  badgeLabel,
  onBlobReady,
}: {
  canvasRef?: RefObject<HTMLCanvasElement | null>
  brandName: string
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
      drawAdPoster(canvas, brandName, direction, ad, badgeLabel)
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
  }, [resolvedRef, brandName, direction, ad.headline, ad.body, ad.cta, badgeLabel])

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
