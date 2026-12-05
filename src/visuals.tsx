import { useEffect, useRef, type RefObject } from 'react'
import { directions, type Direction, type Mutation, type Profile } from './domain.ts'

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
}

export function Helix() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function draw(time: number) {
      if (!ctx) return
      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)
      const centerX = width / 2
      const centerY = height / 2
      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate(-0.69)
      const points = Array.from({ length: 29 }, (_, i) => {
        const angle = i * 0.34 + time * 0.0009
        return { x: Math.sin(angle) * 105, y: (i - 14) * 15.5, depth: Math.cos(angle) }
      })
      const glow = ctx.createLinearGradient(-100, 0, 100, 0)
      glow.addColorStop(0, 'rgba(155,111,247,.64)')
      glow.addColorStop(1, 'rgba(117,239,225,.62)')
      for (const point of points) {
        ctx.beginPath()
        ctx.moveTo(point.x, point.y)
        ctx.lineTo(-point.x, point.y)
        ctx.lineWidth = 1.5
        ctx.strokeStyle = glow
        ctx.stroke()
      }
      for (const strand of [1, -1]) {
        const color = strand === 1 ? '#b893ff' : '#83eee1'
        ctx.beginPath()
        points.forEach((point, i) => {
          if (i === 0) ctx.moveTo(point.x * strand, point.y)
          else ctx.lineTo(point.x * strand, point.y)
        })
        ctx.lineWidth = 2.5
        ctx.strokeStyle = color
        ctx.shadowColor = color
        ctx.shadowBlur = 18
        ctx.stroke()
        ctx.fillStyle = color
        points.forEach((point) => {
          ring(ctx, point.x * strand, point.y, 2.7 + (point.depth * strand + 1) * 1.7)
          ctx.fill()
        })
      }
      ctx.restore()
      if (!motion.matches) frame = requestAnimationFrame(draw)
    }
    function restart() {
      cancelAnimationFrame(frame)
      draw(0)
    }
    restart()
    motion.addEventListener('change', restart)
    return () => { cancelAnimationFrame(frame); motion.removeEventListener('change', restart) }
  }, [])
  return <canvas className="helix" ref={ref} width={660} height={540} aria-hidden="true" />
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.trim().split(/\s+/)) {
    const combined = line ? line + ' ' + word : word
    if (ctx.measureText(combined).width <= width) {
      line = combined
      continue
    }
    if (line) lines.push(line)
    line = ''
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

function drawText(ctx: CanvasRenderingContext2D, content: string, x: number, y: number, width: number, size: number, lineLimit: number, weight: number) {
  ctx.font = weight + ' ' + size + 'px Arial, sans-serif'
  let lines = wrap(ctx, content, width)
  while (lines.length > lineLimit && size > 18) {
    size -= 2
    ctx.font = weight + ' ' + size + 'px Arial, sans-serif'
    lines = wrap(ctx, content, width)
  }
  const lineHeight = size * 1.12
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight))
}

function drawArt(ctx: CanvasRenderingContext2D, direction: Direction) {
  const { accent } = directions[direction]
  ctx.save()
  ctx.translate(540, 810)
  ctx.strokeStyle = accent
  ctx.fillStyle = accent
  if (direction === 'cult') {
    ctx.lineWidth = 3
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2
      const x = Math.cos(a) * 176
      const y = Math.sin(a) * 94
      ring(ctx, x, y, 111)
      ctx.globalAlpha = .42
      ctx.stroke()
      ring(ctx, x * 1.36, y * 1.45, 9)
      ctx.globalAlpha = .9
      ctx.fill()
    }
  }
  if (direction === 'luxury') {
    ctx.rotate(-.25)
    for (let i = 0; i < 8; i++) {
      ctx.beginPath()
      ctx.ellipse(0, 0, 112 + i * 24, 64 + i * 15, .06 * i, 0, Math.PI * 2)
      ctx.lineWidth = i === 7 ? 3 : 1.5
      ctx.globalAlpha = .35 + i * .065
      ctx.stroke()
    }
    ring(ctx, 0, 0, 17)
    ctx.fill()
  }
  if (direction === 'chaos') {
    ctx.rotate(-.18)
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      ctx.rotate(angle)
      ctx.globalAlpha = .40 + (i % 3) * .23
      ctx.fillRect(35 + i % 3 * 25, -5, 145 + i % 3 * 40, 10)
      ctx.fillRect(270 + i % 2 * 30, -8, 16, 16)
      ctx.rotate(-angle)
    }
    ring(ctx, 0, 0, 30)
    ctx.fill()
  }
  if (direction === 'unfiltered') {
    ctx.rotate(-.14)
    ctx.lineWidth = 4
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = .4 + i * .1
      ctx.beginPath()
      ctx.moveTo(-305, -100 + i * 24)
      ctx.lineTo(-108, -100 + i * 24)
      ctx.lineTo(-30, 76 + i * 18)
      ctx.lineTo(85, -136 + i * 18)
      ctx.lineTo(149, 26 + i * 18)
      ctx.lineTo(305, 26 + i * 18)
      ctx.stroke()
    }
  }
  ctx.restore()
}

function drawCreative(canvas: HTMLCanvasElement, profile: Profile, direction: Direction, mutation: Mutation) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { background, ink, accent, name } = directions[direction]
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const gradient = ctx.createRadialGradient(860, 700, 10, 800, 670, 700)
  gradient.addColorStop(0, accent + '27')
  gradient.addColorStop(1, background + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = accent + '44'
  ctx.lineWidth = 2
  ctx.strokeRect(34, 34, 1012, 1282)

  ctx.textBaseline = 'top'
  ctx.fillStyle = accent
  drawText(ctx, profile.name, 82, 86, 780, 42, 2, 700)
  ctx.fillStyle = ink
  drawText(ctx, mutation.headline, 76, 235, 928, 102, 3, 900)
  ctx.fillStyle = ink
  drawText(ctx, mutation.tagline, 83, 590, 875, 33, 2, 500)
  drawArt(ctx, direction)
  ctx.fillStyle = ink
  drawText(ctx, profile.offer, 83, 1003, 900, 29, 3, 500)

  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(81, 1148, 345, 70, 35)
  ctx.fill()
  ctx.fillStyle = background
  drawText(ctx, mutation.cta + '  ↗', 112, 1170, 287, 26, 1, 700)

  ctx.fillStyle = accent
  drawText(ctx, name + ' edition', 82, 1256, 400, 20, 1, 700)
  ctx.textAlign = 'right'
  drawText(ctx, 'made with jammie', 994, 1256, 400, 20, 1, 700)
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
    drawCreative(canvas, profile, direction, mutation)
    let active = true
    canvas.toBlob((blob) => { if (blob && active) callback.current(blob) }, 'image/png')
    return () => { active = false }
  }, [canvasRef, profile, direction, mutation.headline, mutation.tagline, mutation.cta])
  return <canvas
    ref={canvasRef}
    width={1080}
    height={1350}
    className="ad-canvas"
    role="img"
    aria-label={[profile.name, mutation.headline, mutation.tagline, profile.offer, mutation.cta, 'made with jammie'].join('. ')}
  />
}
