import type { Pet } from './pet'
import { drawPet, paint, type Pose } from './pet-art'
import { wearable } from './pet-items'
import { sceneFor, type Discovery } from './secrets'

// A page in the book re-creates the scene without changing any equipped items.
export function showDiscovery(g: CanvasRenderingContext2D, sprite: HTMLCanvasElement,
  pet: Pet, stage: number, id: Discovery, t: number) {
  const kind = sceneFor(id).animal ?? pet.kind!
  const tick = Math.round(t*40)
  const arc = Math.sin(t*Math.PI)
  const ease = (start:number, end:number) => {
    const u = Math.min(1,Math.max(0,(t-start)/(end-start)))
    return u*u*(3-2*u)
  }
  const jump = (start:number,end:number) => 4*ease(start,end)*(1-ease(start,end))
  const approach = ease(0,.4)
  const rect = (x:number,y:number,w:number,h:number,c:string) => {
    g.fillStyle=c
    g.fillRect(Math.round(x),Math.round(y),w,h)
  }
  const actor = (x:number,y=46,pose:Pose='idle',size=34) => {
    drawPet(sprite,kind,pose,tick,{stage,style:pet.life.styles[kind],active:pet.life.active.filter(wearable)})
    g.drawImage(sprite,Math.round(x-size/2),Math.round(y-size),size,size)
  }
  const walk = approach < 1 ? 'walk' : 'happy'
  switch(id) {
    case 'catch': case 'fishing': {
      const leap = jump(.26,.83)
      const fish = 126 - t*35
      actor(52+23*approach,46,{paw:leap>.55?2:1,face:leap>.55?'bright':'open',head:12-Math.round(4*leap)})
      if (id === 'catch') paint(g,'ball',t<.53?82+t*52:111+44*(t-.53),35-24*arc)
      if (leap>0) paint(g,'fish',fish,38-21*leap)
      rect(fish-3,40,19,1,'#b3edff')
      break
    }
    case 'guest':
      actor(62,46,{back:17,head:13,face:tick%15?'open':'closed'})
      paint(g,'fire',91,33)
      paint(g,'hedgehog',163-55*ease(0,.75),39-tick%2)
      break
    case 'frosty':
      actor(52+29*approach,46,walk)
      paint(g,'hut',122,14,2)
      g.save()
      g.beginPath();g.rect(101,0,16,46);g.clip()
      paint(g,'snowman',102,46-22*approach,2)
      g.restore()
      for(let j=0;j<4;j++) paint(g,'flake',98+j*7,34-20*arc+j%2*4)
      break
    case 'game':
      actor(63,46,{step:tick%2, paw:tick%4?1:2})
      paint(g,'arcade',88,6,2)
      actor(102,29-5*Math.abs(Math.sin(t*10)),'walk',15)
      paint(g,'spark',112,14)
      break
    case 'neon': case 'driver': {
      const x = 25+t*121
      if (id==='neon') {
        actor(63,40,{paw:2,face:'wink'})
        rect(x-4,46,45,2,'#ee70fc66')
        rect(x,46,37,1,'#76efff')
        for(let i=1;i<=3;i++)rect(x-i*6,39+i*2,5,1,'#75e4ff')
      } else actor(x+17,42-tick%2,{face:'open',sway:1},29)
      paint(g,'car',x,30,2)
      break
    }
    case 'visitor':
      actor(75,46,walk)
      paint(g,'basket',98,35)
      paint(g,'crab',159-58*ease(0,.76),38-9*jump(.38,.77)-tick%2)
      break
    case 'stars': {
      actor(68,46,{head:7,face:'bright'})
      paint(g,'lantern',86,32)
      drawPet(sprite,kind,'idle')
      const data = sprite.getContext('2d')!.getImageData(0,0,32,34).data
      for(let y=1;y<33;y++)for(let x=1;x<31;x++){
        const i=(32*y+x)*4+3
        if(data[i]<220 || (x+y)%2 || x>ease(.05,.58)*32)continue
        if([4,-4,128,-128].some(d=>data[i+d]<220))
          rect(109+x,y-2,1,1,(x+tick)%7?'#daecff':'#ffce54')
      }
      break
    }
    case 'gravity':
      actor(69,46,{paw:2,face:'open'})
      paint(g,'ball',86+52*t,37-33*arc)
      rect(87+52*t,46,9,1,'#241532')
      break
    case 'nibble': case 'truffle':
      paint(g,'plant',101,28)
      actor(51+36*approach,46,approach<1?'walk':{head:13-tick%3,reach:2,face:'lick'})
      if(id==='truffle' && t>.38) paint(g,'truffle',103+12*ease(.38,.8),40-14*jump(.38,.8))
      if(id==='nibble' && t>.4)paint(g,'leaf',98,36+tick%3)
      break
    case 'leaves':
      actor(42+65*ease(0,.57),46-17*jump(.1,.58),t>.55?{back:17,head:13,face:'peek'}:'walk')
      for(let j=0;j<22;j++)paint(g,'leaf',88+j*2+Math.sin(j)*jump(.38,.89)*16,39+j%4-jump(.38,.89)*(j%6)*5)
      break
    case 'slide':
      rect(37,44,130,3,'#cef7ffaa')
      actor(36+116*ease(.05,.95),45,t<.22||t>.87?'walk':{slide:true,head:14,look:5,face:'open'})
      break
    case 'flame':
      actor(72,46,{head:10,face:'open',sway:tick%2?1:2})
      if(t<.42)rect(111,42,13,3,'#996238')
      else paint(g,'fire',111,33)
      for(let j=0;j<18*jump(.1,.78);j++)rect(84+j*2,34+j*.22+Math.sin(j+tick),3,2,j%2?'#ff8b3c':'#ffe367')
      break
    case 'chimney': {
      if(t<.4)actor(50+62*approach,46,'walk')
      rect(118,17,13,11,'#aa5c3c')
      paint(g,'hut',93,16,2)
      if(t>.4){
        g.save()
        g.beginPath();g.rect(108,0,33,18);g.clip()
        actor(123,30-13*jump(.34,.98),{face:'open',look:Math.round(Math.sin(t*18))},24)
        g.restore()
      }
      rect(116,17,17,3,'#ffb478')
    }
  }
}
