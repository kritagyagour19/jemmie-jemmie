import { useEffect, useRef, type RefObject } from 'react'
import { directions, type Direction, type Mutation, type Profile } from './domain.ts'

const CANVAS_W = 1080
const CANVAS_H = 1350
const DISPLAY_FONT = "'Sofia Sans Extra Condensed', 'Arial Narrow', Arial, sans-serif"
const BODY_FONT = "'Hanken Grotesk', Arial, sans-serif"
const MONO_FONT = "'JetBrains Mono', monospace"

const directionTag: Record<Direction, string> = {
  cult: '01 / RITUAL',
  luxury: '02 / EDITORIAL',
  chaos: '03 / DISRUPT',
  unfiltered: '04 / CANDID',
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
}

export function Helix() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const logicalW = 660
    const logicalH = 540
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    function syncSize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.round(logicalW * dpr)
      const targetH = Math.round(logicalH * dpr)
      if (canvas!.width !== targetW || canvas!.height !== targetH) {
        canvas!.width = targetW
        canvas!.height = targetH
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(time: number) {
      if (!ctx) return
      syncSize()
      ctx.clearRect(0, 0, logicalW, logicalH)

      const centerX = logicalW / 2
      const centerY = logicalH / 2

      ctx.save()
      ctx.translate(centerX, centerY)

      // Soft ambient aura behind the helix core
      const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 220)
      aura.addColorStop(0, 'rgba(164, 248, 235, 0.12)')
      aura.addColorStop(0.55, 'rgba(155, 111, 247, 0.10)')
      aura.addColorStop(1, 'rgba(19, 17, 24, 0)')
      ctx.fillStyle = aura
      ring(ctx, 0, 0, 220)
      ctx.fill()

      ctx.rotate(-0.67)

      const points = Array.from({ length: 29 }, (_, i) => {
        const angle = i * 0.34 + time * 0.00085
        return {
          x: Math.sin(angle) * 104,
          y: (i - 14) * 15.5,
          depth: Math.cos(angle),
        }
      })

      // Base-pair rungs modulated by depth so front rungs read stronger than back rungs
      for (const point of points) {
        const frontness = (Math.abs(point.depth) + 0.35) / 1.35
        const rungGrad = ctx.createLinearGradient(-104, point.y, 104, point.y)
        rungGrad.addColorStop(0, `rgba(184, 147, 255, ${(0.22 + frontness * 0.42).toFixed(2)})`)
        rungGrad.addColorStop(0.5, `rgba(255, 244, 226, ${(0.08 + frontness * 0.18).toFixed(2)})`)
        rungGrad.addColorStop(1, `rgba(131, 238, 225, ${(0.22 + frontness * 0.42).toFixed(2)})`)
        ctx.beginPath()
        ctx.moveTo(point.x, point.y)
        ctx.lineTo(-point.x, point.y)
        ctx.lineWidth = 1.2 + frontness * 0.65
        ctx.strokeStyle = rungGrad
        ctx.stroke()
      }

      // Draw strands with crisp glow, then reset shadow before drawing sharp nodes
      for (const strand of [1, -1] as const) {
        const color = strand === 1 ? '#b893ff' : '#83eee1'
        ctx.save()
        ctx.beginPath()
        points.forEach((point, i) => {
          if (i === 0) ctx.moveTo(point.x * strand, point.y)
          else ctx.lineTo(point.x * strand, point.y)
        })
        ctx.lineWidth = 2.6
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = color
        ctx.shadowColor = color
        ctx.shadowBlur = 14
        ctx.stroke()
        ctx.restore()
      }

      // Render nodes sorted back-to-front for natural 3D crossover layering
      const nodes: Array<{ x: number; y: number; depth: number; color: string }> = []
      for (const point of points) {
        nodes.push({ x: point.x, y: point.y, depth: point.depth, color: '#b893ff' })
        nodes.push({ x: -point.x, y: point.y, depth: -point.depth, color: '#83eee1' })
      }
      nodes.sort((a, b) => a.depth - b.depth)

      for (const node of nodes) {
        const t = (node.depth + 1) / 2 // 0 (back) -> 1 (front)
        const radius = 2.5 + t * 3.8
        ctx.save()
        ctx.globalAlpha = 0.42 + t * 0.58
        ctx.fillStyle = node.color
        ring(ctx, node.x, node.y, radius)
        ctx.fill()
        if (t > 0.72) {
          ctx.fillStyle = '#fff4e2'
          ctx.globalAlpha = (t - 0.72) * 2.2
          ring(ctx, node.x, node.y, radius * 0.42)
          ctx.fill()
        }
        ctx.restore()
      }

      ctx.restore()
      if (!motion.matches) frame = requestAnimationFrame(draw)
    }

    function restart() {
      cancelAnimationFrame(frame)
      // Use a balanced non-zero phase for static reduced-motion rendering
      draw(motion.matches ? 1200 : 0)
    }

    restart()
    motion.addEventListener('change', restart)
    window.addEventListener('resize', restart)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', restart)
      window.removeEventListener('resize', restart)
    }
  }, [])

  return <canvas className="helix" ref={ref} width={660} height={540} aria-hidden="true" />
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  for (const word of tokens) {
    const combined = line ? line + ' ' + word : word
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
    // Break unspaced long tokens cleanly without exceeding the max line width
    for (const character of word) {
      if (ctx.measureText(line + character).width > width && line) {
        lines.push(line)
        line = ''
      }
      line += character
    }
  }
  if (line) lines.push(line)
  return lines
}

function clampLinesToLimit(ctx: CanvasRenderingContext2D, lines: string[], width: number, lineLimit: number): string[] {
  if (lines.length <= lineLimit) return lines
  const clipped = lines.slice(0, lineLimit)
  let last = clipped[lineLimit - 1]
  while (last.length > 1 && ctx.measureText(last + '…').width > width) {
    last = last.slice(0, -1).trimEnd()
  }
  clipped[lineLimit - 1] = last + '…'
  return clipped
}

function layoutText(
  ctx: CanvasRenderingContext2D,
  content: string,
  width: number,
  maxSize: number,
  minSize: number,
  lineLimit: number,
  weight: number,
  family: string,
  lineHeightRatio: number,
) {
  let size = maxSize
  ctx.font = `${weight} ${size}px ${family}`
  let lines = wrap(ctx, content, width)
  while (lines.length > lineLimit && size > minSize) {
    size -= 2
    ctx.font = `${weight} ${size}px ${family}`
    lines = wrap(ctx, content, width)
  }
  const finalLines = clampLinesToLimit(ctx, lines, width, lineLimit)
  const lineHeight = size * lineHeightRatio
  return {
    font: `${weight} ${size}px ${family}`,
    size,
    lineHeight,
    lines: finalLines,
    totalHeight: finalLines.length > 0 ? (finalLines.length - 1) * lineHeight + size : 0,
  }
}

function paintTextBlock(
  ctx: CanvasRenderingContext2D,
  block: ReturnType<typeof layoutText>,
  x: number,
  y: number,
) {
  ctx.font = block.font
  block.lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * block.lineHeight)
  })
}

function drawArt(ctx: CanvasRenderingContext2D, direction: Direction) {
  const { accent, ink } = directions[direction]
  ctx.save()
  // Clip artwork strictly inside the middle showcase band so it never collides with text
  ctx.beginPath()
  ctx.rect(58, 598, CANVAS_W - 116, 336)
  ctx.clip()

  ctx.translate(CANVAS_W / 2, 766)
  ctx.strokeStyle = accent
  ctx.fillStyle = accent

  if (direction === 'cult') {
    // Ritual orbital rings + dashed halo + satellite nodes
    ctx.save()
    ctx.setLineDash([7, 9])
    ctx.globalAlpha = 0.28
    ctx.lineWidth = 2
    ring(ctx, 0, 0, 146)
    ctx.stroke()
    ctx.restore()

    ctx.lineWidth = 2.5
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const x = Math.cos(a) * 164
      const y = Math.sin(a) * 66
      ring(ctx, x, y, 86)
      ctx.globalAlpha = 0.36
      ctx.stroke()
      ring(ctx, x * 1.38, y * 1.48, 8)
      ctx.globalAlpha = 0.92
      ctx.fill()
    }
    ctx.globalAlpha = 0.9
    ctx.fillStyle = ink
    ring(ctx, 0, 0, 11)
    ctx.fill()
  }

  if (direction === 'luxury') {
    // Editorial tilted golden-ratio ellipses + precision crosshairs
    ctx.save()
    ctx.globalAlpha = 0.22
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-420, 0)
    ctx.lineTo(420, 0)
    ctx.moveTo(0, -142)
    ctx.lineTo(0, 142)
    ctx.stroke()
    ctx.restore()

    ctx.rotate(-0.22)
    for (let i = 0; i < 8; i++) {
      ctx.beginPath()
      ctx.ellipse(0, 0, 96 + i * 24, 48 + i * 11, 0.05 * i, 0, Math.PI * 2)
      ctx.lineWidth = i === 7 ? 2.5 : 1.4
      ctx.globalAlpha = 0.28 + i * 0.075
      ctx.stroke()
    }
    ctx.globalAlpha = 0.95
    ring(ctx, 0, 0, 15)
    ctx.fill()
    ctx.fillStyle = ink
    ring(ctx, 0, 0, 5)
    ctx.fill()
  }

  if (direction === 'chaos') {
    // High-energy asymmetric burst rays + brutalist ticks
    ctx.rotate(-0.14)
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6
      ctx.rotate(angle)
      ctx.globalAlpha = 0.34 + (i % 3) * 0.22
      const rx = 38 + (i % 3) * 22
      const rw = 126 + (i % 3) * 32
      ctx.fillRect(rx, -4, rw, 8)
      ctx.fillRect(rx + rw + 18, -7, 14, 14)
      ctx.rotate(-angle)
    }
    ctx.globalAlpha = 0.96
    ring(ctx, 0, 0, 26)
    ctx.fill()
    ctx.fillStyle = directions.chaos.background
    ring(ctx, 0, 0, 10)
    ctx.fill()
  }

  if (direction === 'unfiltered') {
    // Candid multi-trace pulse waveform with baseline ticks
    ctx.save()
    ctx.globalAlpha = 0.2
    ctx.lineWidth = 1.5
    for (let x = -340; x <= 340; x += 42) {
      ctx.beginPath()
      ctx.moveTo(x, -110)
      ctx.lineTo(x, 110)
      ctx.stroke()
    }
    ctx.restore()

    ctx.rotate(-0.08)
    ctx.lineWidth = 3.5
    ctx.lineJoin = 'round'
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = 0.35 + i * 0.11
      ctx.beginPath()
      ctx.moveTo(-340, -76 + i * 18)
      ctx.lineTo(-128, -76 + i * 18)
      ctx.lineTo(-42, 62 + i * 13)
      ctx.lineTo(74, -104 + i * 13)
      ctx.lineTo(148, 22 + i * 13)
      ctx.lineTo(340, 22 + i * 13)
      ctx.stroke()
    }
    ctx.globalAlpha = 0.95
    ctx.fillStyle = ink
    ring(ctx, 74, -39, 8)
    ctx.fill()
  }

  ctx.restore()
}

function drawJammieMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Lightweight geometric two-tone Jammie cherry dot mark
  ctx.save()
  ctx.fillStyle = '#d7192f'
  ring(ctx, x, y, 8)
  ctx.fill()
  ctx.fillStyle = '#fff4e2'
  ring(ctx, x - 2.5, y - 2.5, 2.2)
  ctx.fill()
  ctx.restore()
}

function drawCreative(canvas: HTMLCanvasElement, profile: Profile, direction: Direction, mutation: Mutation) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { background, ink, accent, name } = directions[direction]

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

  // Base fill + directional ambient glow
  ctx.fillStyle = background
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  const topGlow = ctx.createRadialGradient(840, 260, 20, 820, 320, 680)
  topGlow.addColorStop(0, accent + '24')
  topGlow.addColorStop(1, background + '00')
  ctx.fillStyle = topGlow
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  const artGlow = ctx.createRadialGradient(CANVAS_W / 2, 766, 24, CANVAS_W / 2, 766, 420)
  artGlow.addColorStop(0, accent + '26')
  artGlow.addColorStop(1, background + '00')
  ctx.fillStyle = artGlow
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  // Outer card frame (with subtle double hairline for Luxury treatment)
  ctx.strokeStyle = accent + '48'
  ctx.lineWidth = 2
  ctx.strokeRect(34, 34, CANVAS_W - 68, CANVAS_H - 68)
  if (direction === 'luxury') {
    ctx.strokeStyle = accent + '26'
    ctx.lineWidth = 1
    ctx.strokeRect(46, 46, CANVAS_W - 92, CANVAS_H - 92)
  }

  ctx.textBaseline = 'top'

  // Top bar: brand name (wraps cleanly up to 2 lines) + fixed right treatment tag
  ctx.fillStyle = accent
  ctx.textAlign = 'right'
  ctx.font = `600 21px ${MONO_FONT}`
  ctx.fillText(directionTag[direction], CANVAS_W - 78, 88)
  ctx.textAlign = 'left'

  const brandBlock = layoutText(ctx, profile.name, 670, 42, 26, 2, 700, BODY_FONT, 1.15)
  ctx.fillStyle = accent
  paintTextBlock(ctx, brandBlock, 82, 82)
  const brandBottom = 82 + brandBlock.totalHeight

  // Primary mutated headline positioned dynamically below brand name
  const headlineY = Math.max(204, brandBottom + 44)
  const headlineBlock = layoutText(ctx, mutation.headline, 916, 108, 48, 3, 900, DISPLAY_FONT, 0.96)
  ctx.fillStyle = ink
  paintTextBlock(ctx, headlineBlock, 78, headlineY)
  const headlineBottom = headlineY + headlineBlock.totalHeight

  // Tagline positioned cleanly beneath the headline above the artwork band
  const taglineY = Math.min(520, headlineBottom + 28)
  const taglineBlock = layoutText(ctx, mutation.tagline, 890, 32, 22, 2, 500, BODY_FONT, 1.24)
  ctx.save()
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.88
  paintTextBlock(ctx, taglineBlock, 82, taglineY)
  ctx.restore()

  // Middle artwork showcase band (clipped 598..934)
  ctx.save()
  ctx.strokeStyle = accent + '22'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(82, 598)
  ctx.lineTo(CANVAS_W - 82, 598)
  ctx.moveTo(82, 934)
  ctx.lineTo(CANVAS_W - 82, 934)
  ctx.stroke()
  ctx.restore()

  drawArt(ctx, direction)

  // Offer statement below artwork band, safely above CTA pill
  const offerBlock = layoutText(ctx, profile.offer, 904, 30, 20, 3, 500, BODY_FONT, 1.26)
  ctx.fillStyle = ink
  if (direction === 'unfiltered') {
    ctx.save()
    ctx.fillStyle = accent
    ctx.fillRect(82, 964, 5, Math.min(130, offerBlock.totalHeight + 6))
    ctx.restore()
    paintTextBlock(ctx, offerBlock, 104, 964)
  } else {
    paintTextBlock(ctx, offerBlock, 82, 964)
  }

  // Dynamic-width CTA pill centered cleanly at y = 1138..1208
  const ctaLabel = `${mutation.cta}  ↗`
  ctx.font = `800 26px ${BODY_FONT}`
  const ctaTextWidth = ctx.measureText(ctaLabel).width
  const pillWidth = Math.min(CANVAS_W - 164, Math.max(260, Math.ceil(ctaTextWidth + 76)))
  const pillX = 82
  const pillY = 1138
  const pillH = 70

  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(pillX, pillY, pillWidth, pillH, pillH / 2)
  ctx.fill()

  ctx.fillStyle = background
  ctx.textBaseline = 'middle'
  ctx.fillText(ctaLabel, pillX + 38, pillY + pillH / 2 + 1)

  // Footer rule + edition label + Jammie mark
  ctx.strokeStyle = accent + '30'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(82, 1236)
  ctx.lineTo(CANVAS_W - 82, 1236)
  ctx.stroke()

  ctx.textBaseline = 'top'
  ctx.font = `600 20px ${MONO_FONT}`
  ctx.fillStyle = accent
  ctx.fillText(`${name.toLowerCase()} edition`, 82, 1258)

  ctx.textAlign = 'right'
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.92
  ctx.fillText('made with jammie', CANVAS_W - 82, 1258)
  ctx.globalAlpha = 1
  const markOffset = ctx.measureText('made with jammie').width + 20
  drawJammieMark(ctx, CANVAS_W - 82 - markOffset, 1269)
  ctx.textAlign = 'left'
}

export function Creative({ canvasRef, profile, direction, mutation, onCreative }: {
  canvasRef: RefObject<HTMLCanvasElement | null>
  profile: Profile
  direction: Direction
  mutation: Mutation
  onCreative: (blob: Blob) => void
}) {
  const callback = useRef(onCreative)
  useEffect(() => { callback.current = onCreative }, [onCreative])
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let active = true

    const renderAndEmit = () => {
      if (!active) return
      drawCreative(canvas, profile, direction, mutation)
      canvas.toBlob((blob) => {
        if (blob && active) callback.current(blob)
      }, 'image/png')
    }

    renderAndEmit()
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        renderAndEmit()
      })
    }

    return () => { active = false }
  }, [canvasRef, profile, direction, mutation.headline, mutation.tagline, mutation.cta])

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      className="ad-canvas"
      role="img"
      aria-label={[profile.name, mutation.headline, mutation.tagline, profile.offer, mutation.cta, 'made with jammie'].join('. ')}
    />
  )
}
