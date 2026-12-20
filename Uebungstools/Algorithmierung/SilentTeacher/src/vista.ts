// Both the task background and the shop preview use this pixel landscape.
export function vista(g: CanvasRenderingContext2D, orbit: boolean, w: number, lake: number, bottom: number,
  breeze?: ((time: number, ctx: CanvasRenderingContext2D) => void)[]) {
  const u = Math.min(w / 3.8, lake)
  let seed = 127
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function box(x: number, y: number, width: number, h: number, color: string | CanvasGradient) {
    g.fillStyle = color
    g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), Math.ceil(h))
  }
  const cx = Math.round(w * .835), cy = Math.round(lake * (orbit ? .30 : .59))
  const r = Math.max(5, Math.round(u * .11))
  const halo = g.createRadialGradient(cx, cy, r, cx, cy, 3*r)
  halo.addColorStop(0, orbit ? '#d38aff75' : '#ffcc7699')
  halo.addColorStop(1, '#ff997700')
  box(cx - 3*r, cy - 3*r, 6*r, 6*r, halo)
  const bands = ['#ffc7c8','#f899c0','#c477cf','#905acd','#6345ae','#41368b']
  for (let y = -r; y <= r; y++) {
    const dx = Math.round(Math.sqrt(r*r-y*y))
    if (orbit) {
      const band = Math.max(0, Math.floor(2.6*(1+y/r) + .25*Math.sin(y*.65)))
      box(cx-dx, cy+y, 2*dx+1, 1, bands[band])
      box(cx+dx*.5, cy+y, dx*.5+1, 1, '#43257645')
    } else if (y < r*.2 || y % Math.max(3, Math.floor(r/4)) !== 0) {
      box(cx-dx, cy+y, 2*dx+1, 1, y < 0 ? '#fff5c3' : '#ffdf88')
    }
  }
  if (orbit) for (let x = -2*r; x <= 2*r; x++) {
    const edge = Math.sqrt(1-(x/(2*r))**2) * r*.4
    const y = cy - x*.28
    if (Math.abs(x) > r) box(cx+x, y-edge, 1, 1+r*.06, '#aa9bf5')
    box(cx+x, y+edge, 1, 1+r*.11, '#fce1c4')
    box(cx+x, y+edge+2+r*.1, 1, 1, '#eab9fb')
  }
  const water = g.createLinearGradient(0, lake, 0, bottom)
  water.addColorStop(0, orbit ? '#9d78d9' : '#f19b86')
  water.addColorStop(.38, orbit ? '#393878' : '#33798c')
  water.addColorStop(1, orbit ? '#171841' : '#0b344b')
  box(0, lake, w, bottom - lake, water)
  for (let i = 0; i < w*1.6; i++) {
    const x = rand()*w
    box(x, lake+rand()*(bottom-lake), 1+rand()*w*.024, 1,
      Math.abs(x-cx) < r * rand() ? '#ffe4baaa' : i%2 ? '#c1e9ff44' : '#16155146')
  }
  for (const dir of [-1, 1]) {
    const edge = dir === 1 ? 0 : w-1
    const reach = dir === 1 ? .435 : .39
    for (let i = 0; i < w*reach; i++) {
      const ridge = Math.round((reach-i/w) * u * (.21 + .13*Math.sin(28*i/w + dir*.55) + rand()*.06))
      const x = edge + dir*i
      box(x, lake-ridge, 1, ridge, orbit ? '#383466' : '#68436a')
      if (ridge > 1 && rand() > .36)
        box(x, lake, 1, Math.min(3, ridge*.2), orbit ? '#38346670' : '#68436a70')
    }
    // Let each shoreline run out through the bottom of the picture. The
    // curve scales with water depth, even on very wide or tall screens.
    const depth = bottom - lake
    for (let i = 0; i < w/2; i++) {
      const t = 2*i/w
      const ripple = .036*Math.sin(16*t + dir) + .019*Math.sin(37*t - dir) + rand()*.025
      const slope = 1.16*t**3 + t*(1-t)*(.66 + ripple*4)
      const y = Math.floor(lake - u*.09*(1-t)**2 + depth*slope)
      if (y >= bottom) continue
      const x = edge + dir*i
      box(x, y, 1, bottom-y, orbit ? '#171839' : '#0c2639')
      box(x, y, 1, 1, orbit ? '#443b70' : '#475069')
      if (y > lake && rand() < .18)
        box(x, y-2, 1+rand()*3, 1, orbit ? '#dbc8ff55' : '#ffe7ae55')
    }
    if (orbit) {
      for (let j = 0; j < 11; j++) {
        const x = edge + dir * (j*.021*w + rand()*u*.03)
        const h = Math.round(u * (.13 + rand()*.40) * (1-j*.07))
        const lean = (rand()-.3)*.36
        if (breeze && j%3 === 1) breeze.push((time, ctx) => {
          ctx.fillStyle = '#d6ffff'
          ctx.globalAlpha = .14 + .13*Math.sin(time*.6 + j*2 + dir)
          for(let i=0;i<h*.72;i++)
            ctx.fillRect(Math.floor(x+dir*(h-i)*lean), Math.floor(lake-h+i*.95),1,2)
          ctx.globalAlpha = 1
        })
        for (let i = 0; i < h; i++) {
          const dx = Math.ceil(Math.min(i*.44, h*.106))
          const at = x + dir * (h-i)*lean
          const y = lake-i*.05 + i-h
          box(at-dx, y, 2*dx+1, 2, j%2 ? '#433285' : '#254179')
          box(at, y, dir*dx, 2, i < h*.24 ? '#77dce8' : j%2 ? '#885ace' : '#4278a5')
          box(at+dir*dx, y, 1, 2, '#8de8fc')
        }
      }
    } else {
      for (const [pos, height] of [[.135,.24],[.055,dir === 1 ? .52 : .38]]) {
        const h = Math.round(u*height), x = edge + dir*w*pos
        const palm = '#102339'
        for (let i = 0; i <= h; i++) box(x + dir * h*.19*(i/h)**2, lake-i, 1+h*.05, 1, palm)
        for (const side of [-1,1]) for (let branch = 0; branch < 4; branch++) {
          const len = h * [.24,.39,.33,.2][branch]
          const tips: number[][] = []
          for (let i = 0; i < len; i++) {
            const t = i/len
            const y = lake - h + len * ((branch*.46-1.22)*t + .95*t*t)
            const px = x + dir*h*.19 + h*.025 + side*i
            const dy = 1+len*(1-t)*(.16 + rand()*.24)
            if (breeze && t>.54) tips.push([Math.floor(px),Math.floor(y),Math.ceil(dy),t])
            else box(px, y, 2, dy, palm)
          }
          if (breeze) breeze.push((time,ctx) => {
            ctx.fillStyle = palm
            const wind = Math.sin(time*.7 + branch*.34 + dir)
            for(const [px, y, dy, t] of tips) ctx.fillRect(px, y+Math.round(wind*(t-.54)*len*.18),2,dy)
          })
        }
      }
    }
  }
}
