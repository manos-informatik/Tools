import type { Item } from './pet-items'
import { scores, type Track } from './scores'
import { el, icon } from './view'

// Attack and decay in seconds, then frequency ratios and gains of the partials.
const voices = {
  pad:    { attack: .82, length: 8, partials: [[1, 1]] },
  keys:   { attack: .055, length: 4.8, partials: [[1, 1], [2, .14], [3, .035]] },
  felt:   { attack: .04, length: 3.5, partials: [[1, 1], [2, .23], [3, .09], [4, .024]] },
  strings: { attack: .52, length: 5, partials: [[1, .77], [1.003, .26], [2, .12]] },
  chime:  { attack: .09, length: 6.4, partials: [[1, 1], [2.002, .14], [3.99, .046]] },
  synth:  { attack: .13, length: 2.9, partials: [[1, .78], [1.005, .25], [2, .115], [3, .075]] },
  bass:   { attack: .075, length: 2.2, partials: [[1, 1], [2, .24], [3, .06]] },
  mallet: { attack: .024, length: 1.65, partials: [[1, 1], [3.99, .14], [9.18, .018]] },
  nylon:  { attack: .027, length: 2.65, partials: [[1, 1], [2, .3], [3, .12], [4, .06]] },
  glass:  { attack: .48, length: 8.6, partials: [[1, .78], [.998, .27], [3, .085], [4.015, .048]] },
}
type Voice = keyof typeof voices
const lead: Record<Track, Voice> = {
  lake: 'keys', dusk: 'felt', snow: 'chime', city: 'synth', coast: 'mallet', orbit: 'glass',
}

// One bus per landscape lets the outgoing music fade with its own echo.
export function arrangement(ctx: BaseAudioContext, track: Track, destination: AudioNode = ctx.destination) {
  const score = scores[track]
  const beat = 60 / score.bpm
  const duration = beat * score.beats
  const out = ctx.createGain()
  out.gain.setValueAtTime(0, ctx.currentTime)
  out.gain.linearRampToValueAtTime(.32, ctx.currentTime + 1.8)
  out.connect(destination)
  const delay = ctx.createDelay(3)
  delay.delayTime.value = beat * score.echo
  const echo = ctx.createGain()
  echo.gain.value = score.feedback
  delay.connect(echo).connect(delay)
  echo.connect(out)

  function bar(index: number, when: number) {
    const row = index % score.harmony.length
    const verse = Math.floor(index / score.harmony.length) % 4
    const [bass, ...chord] = score.harmony[row]
    const melody = score.phrases[verse % score.phrases.length][row]
    const reply = verse === 1 || verse === 2
    function tone(voice: Voice, note: number, offset: number, volume: number, pan = 0, length = voices[voice].length) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      stereo.connect(out)
      stereo.connect(delay)
      const start = when + offset * beat
      const { attack, partials } = voices[voice]
      for (const [ratio, gain] of partials) {
        const osc = ctx.createOscillator()
        const envelope = ctx.createGain()
        osc.frequency.value = 440 * 2 ** ((note - 69) / 12) * ratio
        const end = start + length / Math.sqrt(ratio)
        const peak = volume * gain
        envelope.gain.setValueAtTime(0, start)
        envelope.gain.linearRampToValueAtTime(peak, start + attack)
        envelope.gain.exponentialRampToValueAtTime(peak * .001, end)
        envelope.gain.linearRampToValueAtTime(0, end + .02)
        osc.connect(envelope).connect(stereo)
        osc.start(start)
        osc.stop(end + .03)
      }
    }

    switch (track) {
      case 'lake':
        tone('pad', bass, 0, .15, 0, 7.5)
        chord.forEach((note, i) => tone('pad', note, i*.12/beat, .055, (i-1.5)*.28))
        if (verse !== 3) {
          tone('keys', chord[0], .5, .057, -.38, 3.6)
          tone('keys', chord[verse === 1 ? 2 : 1], 2.5, .044, -.24, 3)
        }
        break
      case 'dusk':
        tone('strings', bass, 0, .14, 0, 4)
        tone('strings', chord[2], 0, .062, .34)
        tone('felt', chord[0], 1, .079, -.32)
        tone('felt', chord[1], 1.05, .047, -.12)
        if (verse !== 3 || row % 2 === 0) tone('felt', chord[reply ? 3 : 2], 2, .06, -.24)
        break
      case 'snow':
        tone('pad', bass, 0, .135, 0, 9.5)
        chord.forEach((note, i) => tone('strings', note, i*.18, .043, (i-1.5)*.35, 9))
        if (row % 2 === 0) tone('chime', chord[reply ? 2 : 0], 2.5, .062, -.42)
        break
      case 'city':
        tone('bass', bass, 0, .14, 0, 3.2)
        tone('bass', bass + 12, 2.5, .088)
        chord.forEach((note, i) => tone('pad', note, 0, .048, (i-1.5)*.24, 5))
        for (const [i, offset] of [.5, 1.5, 2, 3.5].entries()) {
          if (verse === 3 && i > 1) continue
          tone('synth', chord[reply ? 3-i : i], offset, .055, -.35+i*.13, 1.05)
        }
        break
      case 'coast':
        tone('nylon', bass, 0, .135, 0, 3.3)
        tone('pad', chord[2], 0, .056, .28, 4.5)
        tone('nylon', chord[0], 1/3, .066, -.32)
        tone('nylon', chord[1], 2/3, .066, -.17)
        tone('nylon', chord[reply ? 3 : 2], 1, .063, -.28)
        if (verse !== 3) tone('nylon', chord[1], 5/3, .047, -.1)
        break
      case 'orbit':
        tone('pad', bass, 0, .145, 0, 11)
        tone('glass', chord[0], 0, .058, -.47)
        tone('pad', chord[1], .75, .065, .4, 9)
        tone('pad', chord[2], 1.5, .059, -.23, 8.5)
        if (verse !== 3) tone('glass', chord[3], 3, .046, .53)
        break
    }
    const gain = track === 'snow' || track === 'orbit' ? .096 : .13
    for (let i = 0; i < melody.length; i += 2) {
      tone(lead[track], melody[i+1], melody[i], gain * (i === 0 ? 1 : .76), .12)
    }
  }

  function fade(seconds: number) {
    const now = ctx.currentTime
    const level = out.gain.value
    out.gain.cancelScheduledValues(now)
    out.gain.setValueAtTime(level, now)
    out.gain.linearRampToValueAtTime(0, now + seconds)
    window.setTimeout(() => {
      echo.disconnect()
      delay.disconnect()
      out.disconnect()
    }, seconds * 1000 + 80)
  }
  return { bar, duration, fade }
}

function play(ctx: AudioContext, track: Track, master: GainNode) {
  const music = arrangement(ctx, track, master)
  let bar = 0, next = ctx.currentTime + .06
  function schedule() {
    if (next > ctx.currentTime + 1) return
    next = Math.max(next, ctx.currentTime + .03)
    music.bar(bar++, next)
    next += music.duration
  }
  schedule()
  const timer = window.setInterval(schedule, 300)
  return (seconds: number) => {
    window.clearInterval(timer)
    music.fade(seconds)
  }
}

export function musicButton() {
  const button = el<HTMLButtonElement>('music')
  let track: Track = 'lake'
  let session: { ctx: AudioContext, master: GainNode, stop: ReturnType<typeof play> } | undefined
  function update() {
    button.setAttribute('aria-pressed', String(!!session))
    button.title = (session ? 'Musik ausschalten' : 'Musik einschalten') + ' · ' + scores[track].title
    button.innerHTML = icon(session ? 'sound' : 'mute')
  }
  update()
  button.onclick = async () => {
    if (session) {
      const { ctx, master, stop } = session
      session = undefined
      // Include any earlier track still fading out after a quick scenery change.
      master.gain.setValueAtTime(1, ctx.currentTime)
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + .16)
      stop(.16)
      window.setTimeout(() => void ctx.close(), 250)
      update()
      return
    }
    button.disabled = true
    let ctx: AudioContext | undefined
    try {
      ctx = new AudioContext()
      await ctx.resume()
      const master = ctx.createGain()
      master.connect(ctx.destination)
      session = { ctx, master, stop: play(ctx, track, master) }
      update()
    } catch {
      void ctx?.close()
      el('warning').textContent = 'Dieser Browser konnte die Hintergrundmusik nicht starten.'
    } finally {
      button.disabled = false
    }
  }
  return (sky?: Item) => {
    const next = sky && Object.hasOwn(scores, sky) ? sky as Track : 'lake'
    if (track === next) return
    track = next
    if (session) {
      session.stop(1.6)
      session.stop = play(session.ctx, track, session.master)
    }
    update()
  }
}
