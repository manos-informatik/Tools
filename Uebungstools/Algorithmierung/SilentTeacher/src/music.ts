import { el, icon } from './view'

// „Am stillen See“ • 62 bpm, 4/4. Bass, open voicings and a sparse electric piano melody.
// Each melody pair is a beat offset and a MIDI note. Four verses answer the same motif.
const harmony = [
  [38, 57, 61, 64, 66], [35, 54, 57, 62, 66], [31, 55, 59, 62, 69], [33, 52, 57, 62, 64],
  [30, 54, 57, 62, 64], [31, 50, 57, 59, 66], [28, 52, 55, 59, 62], [33, 52, 57, 59, 64],
]
const phrases = [
  [[1,69, 2.5,73, 3,74], [1.5,69, 2.5,66], [0,67, 2,71, 3,69], [1,64],
   [0,66, 1.5,69, 3,76], [1,74, 2.5,71], [0,67, 2,66, 3,64], []],
  [[0,62, 2,66, 3.5,69], [1,71, 3,73], [0,74, 2.5,69], [1,64, 2,62],
   [0,69, 2,66], [1,67, 2.5,71, 3,74], [0,76, 2,71], [1,69]],
  [[1,74, 2.5,76, 3,78], [1.5,73, 3,71], [0,74, 2,71, 3,67], [1,69],
   [0,66, 1,69, 2.5,74], [0,71, 3,69], [1,67, 2,71, 3.5,66], [1,64]],
  [[0,69, 1.5,66], [1,62], [0,67, 2.5,69], [1,64],
   [1,66, 2.5,69, 3,74], [1,71, 3,67], [0,64, 2,62], []],
]
const beat = 60 / 62

function play(ctx: AudioContext) {
  const out = ctx.createGain()
  out.gain.value = 0
  out.gain.linearRampToValueAtTime(.32, ctx.currentTime + 1.8)
  out.connect(ctx.destination)
  const delay = ctx.createDelay()
  delay.delayTime.value = beat * .75
  const echo = ctx.createGain()
  echo.gain.value = .18
  delay.connect(echo).connect(delay)
  echo.connect(out)

  function tone(note: number, when: number, length: number, volume: number, pan: number, soft = false) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    stereo.connect(out)
    stereo.connect(delay)
    const attack = soft ? .82 : .055
    for (const partial of soft ? [1] : [1, 2, 3]) {
      const osc = ctx.createOscillator()
      const envelope = ctx.createGain()
      osc.frequency.value = 440 * 2 ** ((note - 69) / 12) * partial
      const end = when + length / Math.sqrt(partial)
      const peak = volume * [0, 1, .14, .035][partial]
      envelope.gain.setValueAtTime(0, when)
      envelope.gain.linearRampToValueAtTime(peak, when + attack)
      envelope.gain.exponentialRampToValueAtTime(peak * .001, end)
      envelope.gain.linearRampToValueAtTime(0, end + .02)
      osc.connect(envelope).connect(stereo)
      osc.start(when)
      osc.stop(end + .03)
    }
  }

  let bar = 0, next = ctx.currentTime + .06
  function schedule() {
    if (next > ctx.currentTime + 1) return
    next = Math.max(next, ctx.currentTime + .03)
    const index = bar % harmony.length
    const verse = Math.floor(bar / harmony.length) % phrases.length
    const [bass, ...chord] = harmony[index]
    tone(bass, next, 7.5, .15, 0, true)
    chord.forEach((note, i) => tone(note, next + i * .12, 8, .055, (i - 1.5) * .28, true))
    const melody = phrases[verse][index]
    for (let i = 0; i < melody.length; i += 2) {
      tone(melody[i+1], next + melody[i] * beat, 4.8, i === 0 ? .13 : .095, .12)
    }
    if (verse !== 3) {
      tone(chord[0], next + .5 * beat, 3.6, .057, -.38)
      tone(chord[verse === 1 ? 2 : 1], next + 2.5 * beat, 3, .044, -.24)
    }
    next += 4 * beat
    bar++
  }
  schedule()
  const timer = window.setInterval(schedule, 300)
  return () => {
    window.clearInterval(timer)
    out.gain.cancelScheduledValues(ctx.currentTime)
    out.gain.setTargetAtTime(0, ctx.currentTime, .055)
    window.setTimeout(() => void ctx.close(), 350)
  }
}

export function musicButton() {
  const button = el<HTMLButtonElement>('music')
  let stop: (() => void) | undefined
  function update() {
    button.setAttribute('aria-pressed', String(!!stop))
    button.title = stop ? 'Musik ausschalten' : 'Musik einschalten · Am stillen See'
    button.innerHTML = icon(stop ? 'sound' : 'mute')
  }
  update()
  button.onclick = async () => {
    if (stop) {
      stop()
      stop = undefined
      update()
      return
    }
    button.disabled = true
    try {
      const ctx = new AudioContext()
      await ctx.resume()
      stop = play(ctx)
      update()
    } catch {
      el('warning').textContent = 'Dieser Browser konnte die Hintergrundmusik nicht starten.'
    } finally {
      button.disabled = false
    }
  }
}
