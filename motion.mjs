// Procedural contour fields. Each project has its own wave equation.
export function motion(canvas, mode) {
  const ctx = canvas.getContext('2d'),
    reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let active = true,
    mouse = 0.5,
    handle
  canvas.onpointermove = (e) => (mouse = e.offsetX / canvas.clientWidth)
  function draw(ms) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const scale = Math.min(2, devicePixelRatio)
    if (
      canvas.width !== Math.round(w * scale) ||
      canvas.height !== Math.round(h * scale)
    ) {
      canvas.width = w * scale
      canvas.height = h * scale
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const t = reduce.matches ? 0 : ms * 0.00048
    ctx.lineWidth = 1.15
    ctx.strokeStyle = '#141113'
    const n = Math.min(150, Math.ceil(w / 7))
    for (let i = -35; i <= n + 35; i++) {
      ctx.beginPath()
      const x = i / n
      for (let j = 0; j <= 72; j++) {
        const y = j / 72
        const z =
          mode === 0
            ? 0.108 * Math.sin(5 * x + 5 * y + t) +
              0.058 * Math.sin(9 * x - 4 * y - t * 0.7)
            : mode === 1
              ? 0.11 * Math.sin(6 * x + 2.6 * Math.sin(5 * y + t)) +
                0.026 * Math.cos(12 * x + 8 * y - t)
              : 0.086 * Math.sin(10 * x + 2 * Math.sin(6 * y + t)) +
                0.06 * Math.sin(x * 5 - y * 6 + t)
        ctx.lineTo(
          w * (x + z + 0.07 * (mouse - 0.5) * Math.sin(y * 4 + x * 3)),
          y * h,
        )
      }
      ctx.stroke()
    }
    if (active && !reduce.matches) handle = requestAnimationFrame(draw)
  }
  function restart() {
    cancelAnimationFrame(handle)
    if (active) draw(performance.now())
  }
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting
    restart()
  }).observe(canvas)
  new ResizeObserver(restart).observe(canvas)
  reduce.addEventListener('change', restart)
}
