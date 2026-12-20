import type { Animal, Pet } from './pet'
import { slot, type Item } from './pet-items'

type Secret = { name: string, hint: string, animal?: Animal, sky?: Item | 'lake', prop?: Item }
export const secrets = {
  catch: { name:'Fang den Ball', hint:'Am Bergsee wartet jemand auf einen Ball.', sky:'lake', prop:'ball' },
  guest: { name:'Ein stacheliger Gast', hint:'Im Herbsttal suchen kleine Stacheltiere Wärme.', sky:'dusk', prop:'fire' },
  frosty: { name:'Der Nachbar', hint:'Unter dem Polarlicht bekommt eine Hütte Besuch.', sky:'snow', prop:'hut' },
  game: { name:'Pixelheld', hint:'An einem Automaten in der Neonstadt wartet ein neues Spiel.', sky:'city', prop:'arcade' },
  neon: { name:'Nachtfahrt', hint:'Ein schneller Flitzer leuchtet in der Neonstadt.', sky:'city', prop:'car' },
  visitor: { name:'Seitwärts ins Bett', hint:'Wer krabbelt in der Palmenbucht ins Körbchen?', sky:'coast', prop:'basket' },
  stars: { name:'Sternenfreund', hint:'Eine Laterne erhellt den Himmel am Kristallmond.', sky:'orbit', prop:'lantern' },
  gravity: { name:'Schwerelos', hint:'Wie hoch springt ein Ball am Kristallmond?', sky:'orbit', prop:'ball' },
  fishing: { name:'Petri Heil', hint:'Eine Katze angelt am Bergsee.', sky:'lake', animal:'cat' },
  driver: { name:'Auf vier Rädern', hint:'Ein Hund träumt vom Rennfahren.', animal:'dog', prop:'car' },
  nibble: { name:'Blütenfrühstück', hint:'Ein Kaninchen liebt Sonnenblumen.', animal:'rabbit', prop:'plant' },
  leaves: { name:'Blätterbad', hint:'Ein Fuchs raschelt im Herbsttal.', animal:'fox', sky:'dusk' },
  slide: { name:'Eisbahn', hint:'Ein Pinguin saust unter dem Polarlicht entlang.', animal:'penguin', sky:'snow' },
  flame: { name:'Feueratem', hint:'Ein Drache kann ein Lagerfeuer entfachen.', animal:'dragon', prop:'fire' },
  truffle: { name:'Trüffelnase', hint:'Ein Schwein schnuppert unter der Sonnenblume.', animal:'pig', prop:'plant' },
  chimney: { name:'Hoch hinaus', hint:'Ein Wiesel erkundet die Waldhütte.', animal:'weasel', prop:'hut' },
} satisfies Record<string, Secret>
export type Discovery = keyof typeof secrets
export const pages = Object.keys(secrets) as Discovery[]
export function sceneFor(id: Discovery): Secret { return secrets[id] }

export function discover(pet: Pet) {
  const found: Discovery[] = []
  if (!pet.kind || pet.hidden) return found
  const { active, discoveries } = pet.life
  for (const id of pages) {
    const { animal, prop, sky } = sceneFor(id)
    if (animal && pet.kind !== animal || prop && !active.includes(prop)) continue
    if (sky && sky !== (active.find(key => slot(key) === 'sky') ?? 'lake')) continue
    const n = discoveries[id] ?? 0
    if (n < 3) {
      discoveries[id] = n+1
      if (n === 2) found.push(id)
    }
  }
  return found
}
