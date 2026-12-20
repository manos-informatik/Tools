import type { Animal } from './pet'

type Color = [name: string, mid: string, dark: string, light: string, topics: number]
export const colors: Color[] = [
  ['Original', '', '', '', 0],
  ['Creme', '#fff0d6','#ccaa91','#fffef7',0],
  ['Karamell','#eda35a','#ac5e31','#ffcf81',0],
  ['Kastanie','#b86a4b','#753d35','#e39969',0],
  ['Schiefer','#667995','#384065','#a1b7cf',0],
  ['Mitternacht','#383855','#232337','#646681',0],
  ['Rosé','#ffa6c3','#cd638d','#ffdceb',20],
  ['Minze','#7ce2ca','#31aaad','#ceffdb',20],
  ['Flieder','#bea5ff','#8967cb','#efdbff',20],
  ['Abendrot','#ff946e','#933876','#ffda7a',30],
  ['Meeresbrise','#40cdc2','#4056b6','#acf2df',30],
  ['Galaxie','#7965cb','#33266c','#c092ff',50],
  ['Sonnenkrone','#ffc954','#cc5837','#ffffc9',70],
]
export const eyes = [['Dunkel','#151627'], ['Blau','#289af6'], ['Grün','#17bf86'],
  ['Bernstein','#eb9427'], ['Braun','#a15c39'], ['Violett','#ab6bfd']]
export const markings: [string,number][] = [['Original',0], ['Einfarbig',0], ['Flecken',5], ['Streifen',5], ['Sommersprossen',5]]
export type Skin = { coat: number, trim: number, eye: number, other: number, pattern: number }
export type Wardrobe = Partial<Record<Animal, Skin>>
export const natural: Skin = { coat:0, trim:0, eye:0, other:0, pattern:0 }

export function readSkin(style: Skin, learned: number): Skin {
  const { coat, trim, eye, other, pattern } = style
  if (![coat,trim,eye,other,pattern].every(Number.isInteger) ||
    !colors[coat] || colors[coat][4] > learned || !colors[trim] || colors[trim][4] > learned ||
    !eyes[eye] || !eyes[other] || (other !== eye && learned < 10) ||
    !markings[pattern] || markings[pattern][1] > learned) throw Error()
  return { coat, trim, eye, other, pattern }
}
