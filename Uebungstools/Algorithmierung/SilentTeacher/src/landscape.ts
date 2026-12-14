// A deterministic pixel landscape. Nothing is fetched or animated in the background.
export function landscape(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!
  const draw = () => {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    const scale = Math.max(2, Math.round(width / 540))
    const w = (canvas.width = Math.ceil(width / scale)),
      h = (canvas.height = Math.ceil(height / scale))
    const lake = Math.floor(h * 0.815)
    let seed = 341
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const int = (n: number) => Math.floor(rand() * n)
    function box(x: number, y: number, b: number, d: number, c: string | CanvasGradient) {
      g.fillStyle = c
      g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(b), Math.ceil(d))
    }
    function glow(x: number, y: number, r: number, c: string) {
      const grad = g.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, c)
      grad.addColorStop(1, c.slice(0, 7) + '00')
      box(x - r, y - r, 2 * r, 2 * r, grad)
    }
    const sky = g.createLinearGradient(0, 0, 0, lake)
    ;['#090f23', '#101b39', '#142b50', '#214978', '#407e9d', '#71bace'].forEach((c, i) =>
      sky.addColorStop([0, 0.27, 0.54, 0.75, 0.91, 1][i], c),
    )
    box(0, 0, w, h, sky)
    glow(w * 0.2, h * 0.55, w * 0.43, '#1461ac30')
    for (let i = 0; i < (w * h) / 650; i++) {
      const x = int(w),
        y = int(lake * 0.87)
      g.globalAlpha = 0.18 + rand() * 0.65
      box(x, y, 1, 1, '#c9eeff')
      if (rand() < 0.062) {
        glow(x, y, 5, '#67d9ff5e')
        box(x - 1, y, 3, 1, '#b3edff')
        box(x, y - 1, 1, 3, '#b3edff')
        box(x, y, 1, 1, '#fff')
      }
    }
    g.globalAlpha = 1
    const mx = Math.floor(w * 0.835),
      my = Math.floor(h * 0.214)
    const radius = Math.max(8, Math.min(13, Math.floor(w * 0.029)))
    glow(mx, my, radius * 4, '#67d9ff35')
    glow(mx, my, radius * 2, '#9de9ff26')
    for (let x = -radius; x <= radius; x++)
      for (let y = -radius; y <= radius; y++) {
        const d = Math.hypot(x, y)
        if (d < radius && Math.hypot(x - radius * 0.42, y + radius * 0.33) > radius * 0.91)
          box(mx + x, my + y, 1, 1, d > radius - 1.6 ? '#88cce4' : '#dcfaff')
      }
    for (let i = 0; i < 20; i++) {
      const x = int(w),
        y = h * (0.38 + rand() * 0.32)
      for (let j = 0; j < 7; j++) box(x + int(30) - 15, y - int(4), int(26) + 3, 1 + int(2), '#70bdff0d')
    }
    for (let x = 0; x < w; x += 44 / scale)
      for (let y = 0; y < lake; y += 44 / scale) box(x, y, 1 / scale, 1 / scale, '#64748b25')

    function pine(x: number, y: number, size: number, color: string) {
      const top = y - size
      box(x, top, 1, size, color)
      for (let j = 1; j <= size * 0.9; j++) {
        const span = Math.floor(j * (0.14 + rand() * 0.1) * (1 - 0.32 * Math.sin((j / size) * 31)))
        box(x - span, top + j, span * 2 + 1, 1, color)
        if (span > 2) {
          box(x - span - 1, top + j + 1, 2 + int(2), 1, color)
          box(x + span - 1, top + j + 1, 2 + int(2), 1, color)
        }
      }
    }
    // A ridge line with recursive midpoint displacement at several scales.
    function ridge(points: number[], shade: string, light: string, forest = 0) {
      const ys: number[] = []
      function split(x: number, y: number, x2: number, y2: number) {
        if (x2 - x <= 1) {
          ys[x] = Math.floor(y)
          return
        }
        const mid = Math.floor((x + x2) / 2)
        const peak = (y + y2) / 2 + (rand() - 0.5) * Math.min(16, (x2 - x) * 0.4)
        split(x, y, mid, peak)
        split(mid, peak, x2, y2)
      }
      const dx = w / (points.length - 1)
      for (let i = 1; i < points.length; i++)
        split(Math.round((i - 1) * dx), h * points[i - 1], Math.round(i * dx), h * points[i])
      for (let x = 0; x < w; x++) {
        const top = ys[x]
        box(x, top, 1, h - top, shade)
        if (forest) {
          if (rand() < 0.62) pine(x, top + 2, 2 + int(forest), shade)
          continue
        }
        const side = ys[Math.min(w - 1, x + 7)] - top
        if (side > 0) {
          const length = Math.floor((side + rand() * 2) * 1.9)
          for (let d = 0; d < length; d++)
            if (d < length * 0.45 || rand() > 0.35) box(x + Math.floor(d * 0.47), top + d, 1, 1, light)
        }
      }
    }
    ridge(
      [0.63, 0.515, 0.59, 0.56, 0.67, 0.68, 0.73, 0.68, 0.59, 0.62, 0.49, 0.59, 0.61],
      '#285483',
      '#43779d',
    )
    ridge(
      [0.61, 0.64, 0.56, 0.65, 0.71, 0.67, 0.73, 0.77, 0.71, 0.66, 0.59, 0.67, 0.56],
      '#1b406b',
      '#2d5985',
    )
    ridge([0.63, 0.68, 0.72, 0.69, 0.76, 0.79, 0.78, 0.74, 0.72, 0.68, 0.62], '#123256', '', 6)
    ridge([0.69, 0.75, 0.76, 0.805, 0.82, 0.83, 0.797, 0.78, 0.73, 0.66], '#0c2543', '', 9)
    const water = g.createLinearGradient(0, lake, 0, h)
    water.addColorStop(0, '#2c7494')
    water.addColorStop(0.24, '#17436a')
    water.addColorStop(1, '#09162d')
    box(0, lake, w, h - lake, water)
    for (let i = 0; i < w * 1.6; i++) {
      const x = int(w),
        depth = rand() ** 1.8
      box(x, lake + depth * (h - lake), 1 + int(14), 1, rand() < 0.52 ? '#86e4fc30' : '#091d3460')
    }
    for (const dir of [1, -1]) {
      const edge = dir === 1 ? 0 : w - 1
      for (let i = 0; i < w * 0.39; i++) {
        const x = edge + i * dir,
          y = lake - 3 + Math.sin(i * 0.05) * 2 + int(3)
        box(x, y, 1, 4 + int(2), '#091c35')
        if (rand() < 0.45) pine(x, y + 1, 3 + Math.floor((1 - i / (w * 0.39)) * int(23)), '#091c35')
      }
    }
    // Warm cabin windows on the far shore.
    const cx = Math.floor(w * 0.79),
      cy = lake - 2
    box(cx - 9, cy - 8, 20, 10, '#132038')
    box(cx + 6, cy - 14, 2, 7, '#10203a')
    for (let i = 0; i < 7; i++) {
      box(cx - 11 + i, cy - 8 - i, 25 - i * 2, 1, '#0a1a34')
      box(cx - 11 + i, cy - 8 - i, 2, 1, '#507594')
    }
    box(cx + 2, cy - 5, 3, 7, '#603b35')
    for (const offset of [-6, -3, 7]) {
      glow(cx + offset, cy - 3, 7, '#f9933960')
      box(cx + offset, cy - 5, 2, 3, '#ffcb71')
      box(cx + offset, cy - 4, 2, 1, '#fff2a1')
    }
    for (let i = 0; i < 13; i++) box(cx + int(17) - 8, cy + 6 + int(7), 1 + int(4), 1, '#fbb35769')

    for (const dir of [1, -1]) {
      const edge = dir === 1 ? 0 : w - 1
      const length = w * (dir === 1 ? 0.37 : 0.32)
      for (let i = 0; i < length; i++) {
        const x = edge + i * dir,
          t = i / length,
          y = h * (0.79 + t * 0.16) + Math.sin(i * 0.084) * 2 + int(2)
        box(x, y, 1, h - y, '#08172e')
        if (rand() < 0.24) pine(x, y + 2, Math.floor((1 - t) * (0.03 + rand() * 0.17) * h) + 3, '#08172e')
      }
    }
    for (let i = 0; i < w; i++) {
      const edge = Math.abs(0.5 - i / w) * 2
      const y = h * (0.98 - 0.15 * edge ** 3) + Math.sin(i * 0.061) * 2 + int(2)
      box(i, y, 1, h - y, '#050f22')
      if (rand() < edge ** 5 * 0.42)
        pine(i, y + 2, Math.floor((0.12 + rand() * 0.28) * h * edge ** 3), '#050f22')
    }
    const fade = g.createLinearGradient(0, h * 0.895, 0, h)
    fade.addColorStop(0, '#050f2200')
    fade.addColorStop(1, '#050f22')
    box(0, h * 0.895, w, h, fade)
  }
  new ResizeObserver(draw).observe(canvas)
  draw()
}
