import type { Award } from './achievements'
import type { Item } from './pet-items'

// Each subject has its own ribbon and glyph, recognisable even without colour.
function medal(light: string, dark: string, glyph: string[]) {
  return [
    '..XXSS.SSXX..', '..XXSS.SSXX..', '...XXS.SXX...', '...XXSSSXX...',
    '....lyyyy....', '..llylllyyo..', '.lyySSSSSyyo.', '.lySkkkkkSyo.',
    ...glyph.map(row => 'lySk' + row + 'kSyo'),
    '.yySkkkkkSob.', '.oyySSSSSyob.', '..ooyyyyobb..', '....obbbb....',
  ].map(row => row.replaceAll('X', light).replaceAll('S', dark))
}

// Shared pixel art for the wardrobe, the clearing and the little dream bubbles.
export const extras = {
  racer: [
    '......rryrr....', '....rrrwwrrr...', '...rrrwwrrrdr..', '...rkrwrrrrdd..',
    '...dddddddddd..', 'rrrrrrrrrrrrr..', 'ddddd..........',
  ],
  visor: [
    'kkkkkkkkkkkkkkk', 'mcccuucccuucccm', 'kvvucvvvvucvvvk', '.mmmmmmmmmmmmm.',
  ],
  headset: [
    '.....ccccccccc.....', '...vvmmmmmmmmmvv...', '..vm...........mv..',
    '.vm.............mv.', '.vm.............mv.', 'kvvk...........kvvk',
    'kcck...........kcck', 'kcmk...........kmck', 'kcck...........kcck',
    '.kk.............kk.', '...kk..............', '.....kkcc..........',
  ],
  car: [
    'rrr...kkkkk......', '.d...kccuuck.....', '.d..rkcakcckr....',
    'rrrrryyyyyrrrrrl.', 'rdkkkrrrrrrkkkrrr', 'dkauakddddkauakdd',
    '.kaoakkkkkkaoak..', '..kkk......kkk...',
  ],
  arcade: [
    '.vvvvvvvvvvv.', 'vmcccccccccvm','vmkkyyykykkvm','vmpppppppppvm',
    '.mkkkkkkkkkm.', '.mkcckkkcckm.', '.mkkcckcckkm.', '.mkccccccckm.',
    '.mkckccckckm.', '.mkkckkkckkm.', 'mmkkkkkkkkkmm', 'vvvrvvvvvyyvv',
    'ccckccccccccc', '.mmmmmmmmmmm.', '.mvkkkaaakvm.', '.mvkkkkykkvm.',
    '.mvkkkkkkkvm.', '.mvvvvvvvvvm.', '.kkkkkkkkkkk.',
  ],
  coast: [
    '...ggg......oo..', '.ggtttggg..oyyo.', 'gg.gbtgggg.oyyo.', '...gb..g....oo..',
    '....b...........', '....ob.....ccccc', '...obyy..ccwwccc', 'yyyyyyyycccccccc', 'oooooooocccwwccc',
  ],
  orbit: [
    '......pppp......', '....ppllllp...cc', '...vppppppp.ccc.', '...vvvpppcccc...',
    '..cccccclvvv....', 'ccc.vvvvvvv.....', '.....mmmmm...v..', '..c.........cvm.', '.cvm.......ccvmm',
  ],
  city: [
    '.....c.......r..', '....vvv.....vvv.', '.r..vcv.....vcv.',
    'vmv.vvv..cc.vvv.', 'vcv.vcv.vvvvvcv.', 'vmvvvmv.vppvvvvv',
    'vcvpcmvvmvvvpcvv', 'vmvvmcvcmppvvvmv', 'mmmmmmmmmmmmmmmm',
  ],
  medal: medal('c', 'm', ['..l..', '.lll.', 'lllll', '.lll.', '.l.l.']),
  numbers: medal('p', 'd', ['..w..', '..w..', 'wwwww', '..w..', '..w..']),
  variables: medal('c', 'm', ['w...w', '.w.w.', '..w..', '.w.w.', 'w...w']),
  types: medal('g', 't', ['wwwww', '..w..', '..w..', '..w..', '..w..']),
  comparisons: medal('y', 'b', ['.w...', '..w..', '...w.', '..w..', '.w...']),
  logic: medal('v', 'm', ['.ww..', 'w..w.', '.ww.w', 'w..w.', '.ww.w']),
  branches: medal('o', 'd', ['w...w', 'w...w', '.w.w.', '..w..', '..w..']),
  loops: medal('c', 't', ['.www.', 'w...w', 'w.w..', 'w..ww', '.www.']),
  functions: medal('p', 'm', ['..www', '.w...', 'wwww.', '.w...', '.w...']),
  flow: medal('c', 'v', ['..w..', '.w.w.', 'w...w', '.w.w.', '..w..']),
  arrays: medal('y', 't', ['ww.ww', 'w...w', 'w...w', 'w...w', 'ww.ww']),
  bow: ['rr......rr','rprr..rrpr','rpprddrppr','drrrpprrrd','drrddddrrd','dd......dd'],
  shades: ['kkkkkkkkkkkkkkk','.kuuuuk.kuuuuk.','.kuvvvk.kvvvuk.','..kmmk...kmmk..','...kk.....kk...'],
  cap: ['......rrr....','....rppprr...','...rprrrdrr..','..rprrrrddra.','.rprrrrdd.uwu','.uuuuuuuu..a.', 'awwwwwwwwa...'],
  wizard: ['.......ll..','......vv...','......vm...','.....vvm...','....vlymm..','...vvyvmm..','..oyyyyyyo.','vvvvvvvvvvm','.mmmmmmmmm.'],
  crown: ['......l......','y....lyy....y','ly...lyy...yl','lyy.lyyyy.yyl','.lyyyyyyyyyo.','.yyccyrccyyo.','.ooooooooooo.'],
  cape: ['.......yo','......yvv','.....vvmv','....vvmmv','..vvlylvm','.vmmvyvmm','vvmvvvmmy','mmvmmyyy.','.yyyy....'],
  scarf: ['.cccccccccc.','cvvvvvvvvvvc','.mccccccccm.','..vcv.......','.vcv........','cvc.........'],
  laurel: ['.g.........g.','gt.........tg','.tg.......gt.','gttg..y..gttg','.gttgglggttg.','...tttyttt...'],
  ball: ['..wwrr..','.wuurrd.','wwurrddr','wwrrddrr','wrrddraw','rrddraaw','.ddraaa.','..raaa..'],
  meteor: [
    '...aaa...', '.aauuuaa.', '.auaavvva', 'auavvamma', 'aaavaavma',
    'avaaavvmm', '.vvavvmm.', '..vvmmm..', '...mmm...',
  ],
  cometBot: [
    '...p...p...', '...r...r...', '..ggggggg..', '.guttggttg.', 'ggkukggkukg',
    'ggggggggggg', 't.ggggggg.t', '..tt...tt..', '.gg.....gg.',
  ],
  starFerry: [
    '....l....','...lyl...','...www...','..wccuw..','.rwvcvwr.',
    'rdwwwwwdr','rr.aaa.rr','...oyo...','....l....',
  ],
  jewel: [
    '..ppppp..','.puwppvr.','puuppvvvr','rrrrrrrrd','.rppvvvd.','..rpvvd..','...rvd...','....d....',
  ],
  flake: [
    '...cuc...', '.c..u..c.', '..c.u.c..', 'c..cuc..c', 'cuuuwuuuc',
    'c..cuc..c', '..c.u.c..', '.c..u..c.', '...cuc...',
  ],
  plant: ['...yy.yy...','..yloyoly..','..yobbboy..','.lyobbboyl.','..yobbboy..','..yyoyoyy..','...yygyy...','.gg..g.....','..gg.g..gg.','...ttgggt..','.ooooooooo.','..brrrrrb..','..borrrrb..','...bbbbb...'],
  pillow: ['.vvv......vvv.','vpppvvvvvvpppv','vpwwppppppwppv','vppppppppppprv','.vrrrrrrrrrrv.','..mmmmmmmmmm..'],
  basket: ['.bbbbbbbbbbbbbb.','boyyyoooooyyyyob','boowwwppppwwwoob','booppppppppppoob','byooooooooooooyb','.bbybybybybybbb.','.bybybybybybybb.','..bbbbbbbbbbbb..'],
  quilt: ['..aaa......aaa..','.wcccvccccvcccw.','wcccvccccvccccvw','wccccvccvccccvcw','wccvccvvccccvccw','.wccccvccccvccw.','..aaaaaaaaaaaa..'],
  lantern: ['...bbb...','..b...b..','..b...b..','.ooooooo.','bbbbbbbbb','.byyyyyb.','.bylllyb.','.blwwwlb.','.blwwwlb.','.bylllyb.','.booyoob.','bbbbbbbbb'],
  fire: ['......o.....','.....oo.....','....oor..o..','..r.ooy.oo..','..oooyyooo..','.rooylyyyor.','.ooyllwlyyo.','.royllwlyor.','..rooyyyor..','.bbboooobbb.','booobbbbooob','.bbbbbbbbbb.'],
  lights: ['tt............tt','..tt........tt..','..rytt....ttcc..','..rp..tttt..cw..','..dd...o....vv..','......yly.......','......ooo.......'],
  hut: ['.......yy.......','......oooo..bb..','.....orrroo.bb..','....oorrroooob..','...oorrrrrrooo..','..oorrrrrrrrooo.','.oorrrrrrrrrrooo','ooobbbbbbbbbbboo','.bwwwwwwwwwwwwb.','.blllyybbbbwwwb.','.blylyybkkbwwwb.','.blllyybkkbwwwb.','.bwwwwwbkkbwwwb.','.bbbbbbboobbbbb.'],
  dusk: ['..........yy....','.........ylly...','..p......yyyy...','.ppp...vv.yy...v','ppppp.vvvv....vv','vvvvvvvmmvv..vvm','mmmmmmmmmmvvvvmm','rrrrrrrrrrrrrrrr','dddpprrddddddddd'],
  snow: ['......ggg...gggg','....ggt..ggg..tt','..ggt....t......','ggt..u.......u..','....www.....www.','...wwaww..awwaaw','..aaaacccwaaaaaa','cccccccccccccccc','wwwwwwwwwwwwwwww'],
  ruby: ['..prrrrr..','.pwwprrrd.','pwrpprrrrd','dprrrrrrdd','.dprrrrdd.','..dprrdd..','...drdd...','....dd....'],
  crystal: ['....c....','...cwc...','..cwucc..','.cwucccv.','.cuwcccv.','.cwcccvv.','.cccvvvv.','..ccvvv..','...cvm...','....m....'],
  comet: ['........l..','.....y.lyl.','...oyyyyyyy','..orrrylyy.','.orrrly.ly.','orr..y...y.'],
  gold: ['.yy..yy.','ywlyylly','ylyyyyyo','oyyyyyyo','.oyyyyo.','..oyyo..','...oo...'],
  question: ['.wwww.','ww..ww','....ww','...ww.','..ww..','..ww..','......','..ww..'],
  butterfly: ['pp.....cc','pvp...cvc','ppvpkcvcc','.vvvkvvv.','..ppkcc..','.pvp.cvc.'],
  yarn: ['..pppr..','.pwrppr.','pwprrprr','pprppprd','prppprrd','rrrpprdd','.rrrddd.','..dddd..'],
  note: ['...cccc','...c..c','...c..c','..cc.cc','ccccccc','ccc.cc.'],
  grass: ['..g....g..g...','g.g..g.g..g..g','gtg.ggtg.ggtgg','gtttggttggttgt','tttttttttttttt'],
  puff: ['..aaa..','.a...a.','a.....a','a.....a','.a...a.','..aaa..'],
  spark: ['..l..','..y..','lyuyl','..y..','..l..'],
} satisfies Record<Item | Award | 'medal' | 'ruby' | 'crystal' | 'comet' | 'gold' | 'question'
  | 'meteor' | 'cometBot' | 'starFerry' | 'jewel' | 'flake'
  | 'butterfly' | 'yarn' | 'note' | 'grass' | 'puff' | 'spark', string[]>
