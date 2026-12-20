import type { Pet } from './pet'
import { drawPet } from './pet-art'
import { colors, eyes, markings, natural, type Skin } from './skin'
import { el } from './view'

export function dressing(pet: Pet, learned: number, stage: number, save: () => void) {
  const kind = pet.kind!
  let draft = { ...(pet.life.styles[kind] ?? natural) }
  const goods = el('goods')
  const receipt = el('receipt')
  receipt.textContent = 'Gestalte dein Haustier. Die Vorschau zeigt es ohne Zubehör und Zauberfutter.'
  goods.innerHTML = `<div id="dressing"><div class="mirror"><canvas id="model" width="32" height="34" aria-label="Vorschau"></canvas>
    <div><button id="natural">Original</button><button id="keepStyle" class="primary">Übernehmen</button></div></div>
    <div id="swatches"></div></div>`
  const canvas = el<HTMLCanvasElement>('model')
  const controls = el('swatches')
  function preview(blink = false) {
    drawPet(canvas, kind, blink ? { face:'closed', sway:1 } : 'idle', 0, { active: [], stage, style: draft })
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let timer = 0
  function blink() {
    if (!canvas.isConnected || !canvas.closest('dialog[open]')) return
    if (!reduced.matches && !pet.life.quiet && !document.hidden) {
      preview(true)
      timer = window.setTimeout(() => { preview(); timer = window.setTimeout(blink, 3600) }, 200)
    } else timer = window.setTimeout(blink, 3600)
  }
  timer = window.setTimeout(blink, 3200)
  function render() {
    preview()
    const colorsOf = colors.map(([name,color,,,at]) => ({ name,color,at }))
    const eyesOf = eyes.map(([name,color]) => ({ name,color,at:0 }))
    function group(key: keyof Skin, title: string, values: typeof colorsOf) {
      return `<fieldset><legend>${title}</legend>${values.map(({name,color,at}, i) => {
        const label = name + (learned < at ? ' · ab ' + at + ' Themen' : '')
        return `<button data-style="${key}" data-option="${i}" aria-pressed="${draft[key] === i}"
          aria-label="${label}" title="${label}" ${learned < at ? 'disabled' : ''}>
          ${key === 'pattern' ? label : `<i style="--swatch:${color || 'linear-gradient(135deg,#ffc485 50%,#77dce8 50%)'}">${learned < at ? at : ''}</i>`}</button>`
      }).join('')}</fieldset>`
    }
    const coat = kind === 'dragon' ? 'Schuppen' : kind === 'penguin' ? 'Gefieder' : kind === 'pig' ? 'Hautfarbe' : 'Fellfarbe'
    const trim = kind === 'pig' ? 'Schnauze und Bauch' : kind === 'dragon' ? 'Flügel und Bauch' : 'Zweitfarbe'
    controls.innerHTML = group('coat',coat,colorsOf) + group('trim',trim,colorsOf) +
      group('eye',learned < 10 ? 'Augenfarbe' : 'Linkes Auge',eyesOf) +
      (learned < 10 ? '<small>Ab 10 Themen kannst du beide Augen einzeln färben.</small>' : group('other','Rechtes Auge',eyesOf)) +
      group('pattern','Muster',markings.map(([name,at]) => ({name,color:'',at}))) +
      '<small>Die Zahlen auf den Farben zeigen, wie viele gesicherte Themen du brauchst.</small>'
    for (const b of controls.querySelectorAll<HTMLButtonElement>('button')) b.onclick = () => {
      const key = b.dataset.style as keyof Skin
      draft[key] = Number(b.dataset.option)
      if (learned < 10) draft.other = draft.eye
      for (const sibling of b.parentElement!.querySelectorAll('button')) sibling.setAttribute('aria-pressed',String(sibling === b))
      receipt.textContent = b.title + ' · Mit „Übernehmen“ speichern.'
      preview()
    }
  }
  el('natural').onclick = () => { draft = { ...natural }; render(); receipt.textContent = 'Original · Mit „Übernehmen“ speichern.' }
  el('keepStyle').onclick = () => {
    pet.life.styles[kind] = { ...draft }
    save()
    receipt.textContent = 'Aussehen gespeichert.'
  }
  render()
  return () => clearTimeout(timer)
}
