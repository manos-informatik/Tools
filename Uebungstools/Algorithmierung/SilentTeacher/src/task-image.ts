import type { Task } from './model'
import { el } from './view'

// Typeset the task data directly. This also includes code beyond the visible scroll area.
export function taskImage(t: Task, title: string, answer: string) {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')!
  const code = [t.members, t.code].filter(Boolean).join('\n\n')
  const question = t.query + (code || typeof t.answer !== 'number' ? '  →  ?' : '  =  ?')
  const mono = '26px Consolas, "Liberation Mono", monospace'
  const sans = ' "Segoe UI", sans-serif'
  g.font = mono
  const lines = code ? code.split('\n') : []
  const width = Math.ceil(Math.max(960, ...[...lines, question, answer].map(line => g.measureText(line).width + 144)))
  const height = 468 + (lines.length ? lines.length * 38 + 32 : 0)
  canvas.width = width * 2
  canvas.height = height * 2
  g.scale(2, 2)
  function rect(y: number, h: number, color: string) {
    g.fillStyle = color
    g.fillRect(0, y, width, h)
  }
  function text(value: string, y: number, font: string, color: string, x = 56) {
    g.font = font
    g.fillStyle = color
    g.fillText(value, x, y)
  }
  rect(0, height, '#ffffff')
  rect(0, 130, '#132540')
  text('JAVA   /   SILENT LEARNING', 47, 'bold 19px' + sans, '#68e6f4')
  text(title, 98, 'bold 34px' + sans, '#ffffff')
  let y = 188
  for (const [i, line] of lines.entries()) {
    text(String(i + 1), y, '19px monospace', '#60738a', 39)
    text(line, y, mono, '#132540', 88)
    y += 38
  }
  if (lines.length) y += 32
  text(question, y, 'bold ' + mono, '#00657a')
  rect(y + 38, 115, '#fff0e8')
  text('Mein Lösungsversuch war falsch', y + 81, 'bold 22px' + sans, '#943512')
  text(answer, y + 124, mono, '#542d26')
  text('Wo liegt mein Denkfehler?', y + 210, 'bold 26px' + sans, '#132540')
  text('Gib mir zuerst einen Hinweis, damit ich selbst auf die Lösung komme.', y + 248, '23px' + sans, '#364861')
  return canvas
}

export function offerImage(t: Task, title: string, answer: string) {
  const actions = el('imageActions')
  actions.hidden = false
  const status = el('imageStatus')
  status.textContent = ''
  const png = () => new Promise<Blob>((resolve, reject) => {
    taskImage(t, title, answer).toBlob(blob => blob ? resolve(blob) : reject(), 'image/png')
  })
  el('saveImage').onclick = async () => {
    try {
      const url = URL.createObjectURL(await png())
      const link = document.createElement('a')
      link.href = url
      link.download = 'Java-Aufgabe.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch {
      status.textContent = 'Das Bild konnte nicht erstellt werden.'
    }
  }
  const copy = el('copyImage')
  copy.hidden = !navigator.clipboard?.write || !window.ClipboardItem
  copy.onclick = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })])
      status.textContent = 'Bild kopiert. Du kannst es jetzt in deine Lernhilfe einfügen.'
    } catch {
      status.textContent = 'Kopieren nicht möglich. Speichere das Bild und füge es als Datei ein.'
    }
  }
}
