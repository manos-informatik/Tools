import { foods, type Animal, type Food } from './pet'
import { drawPet, pixels, type Pose } from './pet-art'
import { el } from './view'

const awakeFor = 15_000

// Only direct contact starts a walk. Rendering a new task never calls interact().
export function companion() {
  const button = el<HTMLButtonElement>('companion')
  const canvas = button.querySelector('canvas')!
  const trail = el('trail')
  const reaction = el('reaction')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let animal: Animal | null = null
  let name = ''
  let x = 0
  let direction = 1
  let animation = 0
  let timer: number | undefined

  function place() {
    x = Math.max(0, Math.min(x, trail.clientWidth - button.offsetWidth))
    button.style.transform = `translateX(${Math.round(x)}px)`
  }
  new ResizeObserver(place).observe(trail)

  function sleep() {
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    button.dataset.state = 'sleep'
    reaction.textContent = 'z Z'
    if (animal) {
      drawPet(canvas, animal, 'sleep')
      button.setAttribute('aria-label', name + ' schläft. Zum Streicheln antippen.')
    }
    canvas.style.transform = `scaleX(${direction})`
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sleep()
  })
  reduced.addEventListener('change', sleep)

  function show(kind: Animal | null, nickname: string) {
    animal = kind
    name = nickname
    trail.hidden = !animal
    button.title = name + ' streicheln'
    x = trail.clientWidth * 0.08
    direction = 1
    place()
    sleep()
    el('petStatus').textContent = ''
  }

  function interact(food?: Food) {
    if (!animal) return
    const kind = animal
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    timer = window.setTimeout(sleep, awakeFor)
    const joy = food ? foods[food].joy : 2
    const hearts = pixels('heart').repeat(joy)
    const meal = food ? pixels(food) : ''
    const message = food ? `${name} freut sich über das Futter. ${joy} von 5 Herzen.` : `${name} freut sich!`
    el('petStatus').textContent = message
    button.setAttribute('aria-label', name + ' ist wach. Erneut streicheln.')
    button.dataset.state = 'awake'
    reaction.innerHTML = meal || hearts
    if (reduced.matches) {
      drawPet(canvas, kind, 'happy')
      reaction.innerHTML = hearts
      return
    }

    const start = performance.now()
    const eatUntil = food ? 760 : 0
    const happyUntil = eatUntil + 850 + joy * 180
    let previous = start
    let lastFrame = -1
    function tick(now: number) {
      const elapsed = now - start
      if (elapsed >= awakeFor) return sleep()
      const frame = Math.floor(elapsed / 125)
      let pose: Pose = 'walk'
      let jump = 0
      if (elapsed < eatUntil) {
        pose = frame % 2 ? 'idle' : 'eat'
      } else if (elapsed < happyUntil) {
        if (meal && reaction.querySelector('.pixel-heart') === null) reaction.innerHTML = hearts
        pose = !food && elapsed < 400 ? 'stretch' : 'happy'
        if (food) {
          const phase = (elapsed - eatUntil) / (happyUntil - eatUntil)
          jump = Math.abs(Math.sin(phase * Math.ceil(joy / 2) * Math.PI)) * (joy * 3)
        }
      } else {
        if (reaction.firstChild) reaction.replaceChildren()
        const distance = trail.clientWidth - button.offsetWidth
        const speed = Math.max(24, Math.min(90, distance / 11))
        x += direction * speed * Math.min(now - previous, 80) / 1000
        if (x >= distance || x <= 0) direction *= -1
        place()
      }
      previous = now
      if (lastFrame !== frame) {
        drawPet(canvas, kind, pose, frame)
        lastFrame = frame
      }
      canvas.style.transform = `translateY(${-Math.round(jump)}px) scaleX(${direction})`
      animation = requestAnimationFrame(tick)
    }
    animation = requestAnimationFrame(tick)
  }
  button.onpointerdown = (event) => button.setPointerCapture(event.pointerId)
  button.onclick = () => interact()
  return { show, interact }
}
