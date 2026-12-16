// Project the current, already animated sprite onto the light behind the pet.
// The drawing origin is on the grass and canvas coordinates increase downwards.
export function lanternProjection() {
  const mask = document.createElement('canvas')
  mask.width = 32
  mask.height = 34
  const ink = mask.getContext('2d')!
  return (g: CanvasRenderingContext2D, pet: HTMLCanvasElement, facing: number,
    lamp: number, flame: number, center: number, size: number, lift: number, height: number) => {
    const distance = center - lamp
    const room = distance > 0 ? g.canvas.width - lamp : lamp
    const width = Math.round(Math.min(size * 1.38, height * .64))
    const scale = Math.max(1, Math.min(1.65, (room - width / 2) / Math.max(1, Math.abs(distance))))
    const wall = lamp + distance * scale
    const bottom = -height * .38 - lift * .85
    // The soft contact shadow under the paws must not cast a second shadow.
    ink.clearRect(0, 0, 32, 34)
    ink.drawImage(pet, 0, 0)
    ink.save()
    ink.globalCompositeOperation = 'destination-in'
    for (let i = 0; i < 4; i++) ink.drawImage(pet, 0, 0)
    ink.globalCompositeOperation = 'source-in'
    ink.fillStyle = '#17132c'
    ink.fillRect(0, 0, 32, 34)
    ink.restore()

    g.save()
    const halo = (x: number, y: number, r: number, color: string) => {
      const gradient = g.createRadialGradient(x, y, 0, x, y, r)
      gradient.addColorStop(0, color)
      gradient.addColorStop(1, '#ffbe5500')
      g.fillStyle = gradient
      g.fillRect(x-r, y-r, 2*r, 2*r)
    }
    const mid = bottom - width * .39
    const beam = g.createLinearGradient(lamp, -flame, wall, mid)
    beam.addColorStop(0, '#ffcc5ca6')
    beam.addColorStop(1, '#ffda8100')
    g.fillStyle = beam
    g.beginPath()
    g.moveTo(lamp, -flame)
    g.lineTo(wall - width * .66, mid - width * .46)
    g.lineTo(wall + width * .66, mid - width * .46)
    g.fill()
    halo(lamp, -flame, size * .58, '#ffcf68c4')
    halo(wall, mid, width * .8, '#ffe4a8f0')
    // On the grass, project the upper rows farther away from the lamp.
    // An airborne pet leaves a gap between its sprite and this footprint.
    g.save()
    const away = Math.sign(distance)
    g.translate(center + away * lift * .55, 0)
    g.transform(facing * size / 32, 0, -away * size / 40, size / 270, 0, 0)
    g.globalAlpha = Math.max(.18, .56 - lift / size)
    g.drawImage(mask, -16, -34)
    g.restore()
    g.translate(Math.round(wall), Math.round(bottom))
    g.scale(facing, 1)
    g.drawImage(mask, -Math.round(width/2), -Math.round(width*34/32), width, Math.round(width*34/32))
    g.restore()
  }
}
