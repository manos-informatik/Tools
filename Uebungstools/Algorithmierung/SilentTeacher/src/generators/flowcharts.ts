import { section, task, type Diagram, type Params, type Task } from '../model'

const flow = section('Flussdiagramme')
const names = ['Start / Ende', 'Anweisung', 'Entscheidung', 'Ein-/Ausgabe', 'Ablaufpfeil']
const roles = ['Start oder Ende angeben', 'Variablenwert verändern', 'Bedingung prüfen', 'Daten ein- oder ausgeben', 'Ablaufrichtung anzeigen']
const explanations = [
  'Das abgerundete Rechteck markiert den Beginn oder das Ende des Algorithmus.',
  'Das Rechteck steht für eine Anweisung. Eine Zuweisung kann zum Beispiel einen Variablenwert verändern.',
  'An der Raute wird eine Bedingung geprüft. Das Ergebnis bestimmt, ob der Ablauf dem Ja- oder dem Nein-Pfad folgt.',
  'Das Parallelogramm steht für die Eingabe oder Ausgabe von Daten.',
  'Die Pfeilspitze zeigt die Ablaufrichtung an. Sie weist auf den nächsten Schritt.',
]
const colors = ['#9cdf93', '#9dc7c8', '#ffc350', '#ff96b5', '#cfdded']
const returnColor = '#ffa54f'
const label = (x: number, y: number, text: string, color: string) =>
  `<text x="${x}" y="${y+5}" fill="${color}" font-family="monospace" font-size="15" font-weight="600" text-anchor="middle">${text.replaceAll('<', '&lt;')}</text>`

function node(kind: number, x: number, y: number, text: string) {
  const shape = [
    '<rect x="-45" y="-15" width="90" height="30" rx="15"/>',
    '<rect x="-57" y="-15" width="114" height="30" rx="2"/>',
    '<path d="M-65 0 0 -31 65 0 0 31Z"/>',
    '<path d="M-52 -16H62L52 16H-62Z"/>',
  ][kind]
  const color = colors[kind]
  return `<g transform="translate(${x} ${y})"><g stroke="${color}" stroke-width="1.7" fill="${color}" fill-opacity=".09">${shape}</g>${label(0,0,text,color)}</g>`
}

function arrow(path: string, color = colors[4]) {
  return `<path d="${path}" fill="none" stroke="${color}" stroke-width="1.6" marker-end="url(#${color === returnColor ? 'back' : 'tip'})"/>`
}
const down = (x: number, a: number, b: number, color?: string) => arrow(`M${x} ${a}V${b}`, color)
function picture(w: number, h: number, body: string, alt: string, choices: string[], output?: number[]): Diagram {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><marker id="tip" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="#cfdded"/></marker>
    <marker id="back" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="${returnColor}"/></marker></defs>
    ${body}</svg>`
  return { svg, width:w, height:h, alt, choices, output }
}

function symbol(p: Params, meaning: boolean): Task {
  // Keep the five existing symbols stable for saved seeds. Redistribute the retired sixth slot.
  const slot = p.int(0,5)
  const k = slot < names.length ? slot : p.int(0,names.length-1)
  const x = p.pick('x','i','n'), n = p.int()
  const shapes = ['abgerundetes Rechteck','Rechteck','Raute','Parallelogramm','gerader Pfeil']
  const content = [p.flip ? 'Start' : 'Ende', p.level === 2 ? x+'++' : x+' = '+n, x+' < '+n+'?', p.flip ? 'println('+x+')' : 'lies '+x]
  const text = p.level === 0 || k >= 4 ? '' : content[k]
  const body = k < 4 ? node(k, 100, 46, text) : arrow('M42 46H158')
  const choices = meaning ? roles : names
  const query = meaning ? 'Welche Aufgabe hat dieses Element?' : 'Welches Element siehst du?'
  const alt = shapes[k] + (text ? ' mit „'+text+'“' : '')
  return { ...task(query, choices[k], '', explanations[k], {}, '', names[k]), flow: picture(200,92,body,alt,choices) }
}

const start = (x: number, init: string) => node(0,x,21,'Start') + down(x,36,55) + node(1,x,70,init)
const end = (x: number, y: number) => node(0,x,y,'Ende')
const print = (expr: string) => 'System.out.println('+expr+');'
function compare(code: string, diagram: string, alt: string, h: number, output: number[], actual: number[], why: string, control?: string): Task {
  const a = output.join(', '), b = actual.join(', ')
  const t = task('Geben beide hier dieselben Werte in derselben Reihenfolge aus?', a === b, code,
    why+'\nDiagramm → '+a+'\nJava → '+b)
  const flow = picture(304,h,diagram,'Start → '+alt+' → Ende',['Ja','Nein'],output)
  return { ...t, flow: { ...flow, control } }
}

function sequence(p: Params) {
  const n = p.int(), d = p.int(1,5), x = p.pick('x','a','n')
  const same = p.flip, multiply = p.level === 2 && p.flip
  const op = multiply ? '*' : '+', value = multiply ? n*d : n+d
  const delta = same ? d : d+1
  const update = x+' = '+x+' '+op+' '+d
  const codeUpdate = p.level ? x+' '+op+'= '+delta : x+' = '+x+' '+op+' '+delta
  const init = x+' = '+n
  if (p.level === 2 && !multiply) {
    const diagram = start(152,init)+down(152,85,104)+node(3,152,120,'println('+x+')')
      +down(152,136,155)+node(1,152,170,update)+down(152,185,204)
      +node(3,152,220,'println('+x+')')+down(152,236,255)+end(152,270)
    const order = same ? ['alt', x] : [x, 'alt']
    const code = ['int '+init+';', 'int alt = '+x+';', x+' += '+d+';', ...order.map(print)].join('\n')
    return compare(code,diagram,init+' → Ausgabe '+x+' → '+update+' → Ausgabe '+x,292,
      [n,value],same ? [n,value] : [value,n],
      'Das Diagramm gibt erst den Startwert aus, dann den erhöhten Wert. In Java behält alt den Startwert '+n+'.')
  }
  const diagram = start(152,init)+down(152,85,104)+node(1,152,119,update)+down(152,134,153)
    + node(3,152,169,'println('+x+')')+down(152,185,204)+end(152,219)
  return compare('int '+init+';\n'+codeUpdate+';\n'+print(x), diagram, init+' → '+update+' → Ausgabe '+x,240,
    [value],[multiply ? n*delta : n+delta], 'Rechne vom Startwert '+n+' aus. Im Diagramm gilt '+update+', in Java '+codeUpdate+'.')
}

function branch(p: Params) {
  const limit = p.int(1,6), boundary = p.level === 2 && p.flip
  const n = boundary ? limit : limit + p.pick(-2,-1,1,2)
  const yes = n > limit, same = p.flip
  const test = 'x > '+limit, init = 'x = '+n
  const positive = p.int(1,8), negative = positive+p.int(1,4)
  const condition = boundary ? 'x '+(same ? '>' : '>=')+' '+limit
    : p.level && p.flip ? limit+(same ? ' < x' : ' > x') : 'x '+(same ? '>' : '<')+' '+limit
  const code = 'int '+init+';\nif ('+condition+') {\n  '+print(String(positive))+'\n} else {\n  '+print(String(negative))+'\n}'
  const diagram = start(152,init)+down(152,85,105)+node(2,152,136,test+'?')
    +arrow('M87 136H74V193')+arrow('M217 136H230V193')
    +label(50,158,'Ja',colors[0])+label(259,158,'Nein',colors[3])
    +node(3,74,209,'println('+positive+')')+node(3,230,209,'println('+negative+')')
    +'<path d="M74 225V244H230V225" stroke="#cfdded" stroke-width="1.6" fill="none"/>'
    +'<circle cx="152" cy="244" r="3.5" fill="#cfdded"/>'
    +down(152,244,262)+end(152,277)
  const javaYes = same ? yes : !yes
  return compare(code,diagram,init+' → '+test+'? Ja → Ausgabe '+positive+', Nein → Ausgabe '+negative+'. Beide Pfade treffen sich wieder',299,
    [yes ? positive : negative],[javaYes ? positive : negative],
    'Für x = '+n+' gilt im Diagramm „'+test+'“ → '+(yes?'Ja':'Nein')+'. Java prüft „'+condition+'“ → '+javaYes+'.',
    'Die Verzweigung führt genau einen Zweig aus. Danach treffen die Pfade zusammen. Es gibt keinen Rücksprung zur Bedingung.')
}

function loop(p: Params) {
  const from = p.int(0,4), step = p.level === 2 ? 2 : 1, limit = from + step*p.int(2,5)
  const same = p.flip, inclusive = p.level > 0 && p.flip
  const bound = (inclusive ? limit-1 : limit) + Number(!same)
  const condition = 'i '+(inclusive ? '<= ' : '< ')+bound
  const update = step === 1 ? 'i++' : 'i += 2'
  const init = 'i = '+from, test = 'i < '+limit
  const code = 'for (int '+init+';\n     '+condition+'; '+update+') {\n  '+print('i')+'\n}'
  const diagram = start(124,init)+down(124,85,105)+node(2,124,136,test+'?')
    +arrow('M189 136H251V189')+label(226,123,'Nein',colors[3])+end(251,204)
    +down(124,167,188)+label(146,178,'Ja',colors[0])+node(3,124,204,'println(i)')
    +down(124,220,241)+node(1,124,256,update)+arrow('M67 256H19V136H59',returnColor)
  const output = [], actual = []
  for (let i=from; i<limit; i+=step) output.push(i)
  for (let i=from; inclusive ? i<=bound : i<bound; i+=step) actual.push(i)
  return compare(code,diagram,init+' → '+test+'? Ja → Ausgabe i → '+update+' → zurück zur Prüfung der Schleifenbedingung. Nein',282,
    output,actual,'Nach jeder Ausgabe steigt i um '+step+'. Prüfe bei i = '+limit+' die Grenzen „'+test+'“ und „'+condition+'“.',
    'Nach der Zähleränderung führt der orange Pfeil zurück zur Schleifenbedingung. Sie wird erneut geprüft. Bei „Nein“ endet die Schleife.')
}

export const flowcharts = [
  flow('flowSymbols','Symbole erkennen','',p => symbol(p,false),names),
  flow('flowRoles','Bedeutung der Symbole','flowSymbols',p => symbol(p,true),names),
  flow('flowSequence','Anweisungen vergleichen','flowRoles self',sequence),
  flow('flowBranch','Verzweigungen vergleichen','flowSequence else',branch),
  flow('flowLoop','Schleifen vergleichen','flowBranch for',loop),
]
