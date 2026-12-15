import type { Task } from './model'

// Typeset the task data directly. This also includes code beyond the visible scroll area.
export async function saveTaskImage(t: Task, title: string, answer: string) {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')!
  const code = [t.members, t.code].filter(Boolean).join('\n\n')
  const question = t.flow || t.randomBound ? t.query : t.query + (code || typeof t.answer !== 'number' ? '  →  ?' : '  =  ?')
  const mono = '26px Consolas, "Liberation Mono", monospace'
  const sans = ' "Segoe UI", sans-serif'
  g.font = mono
  const lines = code ? code.split('\n') : []
  const width = Math.ceil(Math.max(960, ...[...lines, question, answer].map(line => g.measureText(line).width + 144)))
  const diagramHeight = t.flow ? t.flow.height * 2 + 40 : 0
  const choices = t.flow?.choices ?? []
  const choiceRows = Math.ceil(choices.length / 2)
  const height = 341 + (lines.length ? lines.length * 38 + 32 : 0) + diagramHeight + choiceRows * 38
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
  if (t.flow) {
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t.flow.svg)
    await img.decode()
    rect(130, diagramHeight, '#0b172a')
    g.drawImage(img, width/2 - t.flow.width, 150, t.flow.width*2, t.flow.height*2)
    y += diagramHeight
  }
  for (const [i, line] of lines.entries()) {
    text(String(i + 1), y, '19px monospace', '#60738a', 39)
    text(line, y, mono, '#132540', 88)
    y += 38
  }
  if (lines.length) y += 32
  text(question, y, 'bold ' + mono, '#00657a')
  for (const [i, choice] of choices.entries()) {
    text('○  ' + choice, y + 42 + Math.floor(i / 2) * 38, '22px' + sans, '#132540', 56 + (i % 2) * width / 2)
  }
  y += choiceRows * 38
  rect(y + 38, 115, '#fff0e8')
  text('Mein Lösungsversuch war falsch', y + 81, 'bold 22px' + sans, '#943512')
  text(answer, y + 124, mono, '#542d26')

  const link = document.createElement('a')
  link.download = 'Java-Aufgabe.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
