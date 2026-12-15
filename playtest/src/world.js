import {mod,generator,clamp} from './stages.js'
import {catPose,flyingKick,strikePoint,shotHeight} from './motion.js'
import {bombRadius,inBlast,magicMissile} from './battle.js'
import {surface,ink,cream,red,gold,aqua,violet} from './paint.js'

const {abs,sin,cos,PI,round,min,max,floor}=Math
// atlas, vertical crop, repeat width, floor palette, light, atmosphere
const areas=[
  ['halls',0,239,1510,'#373253','#73618a','#ff9e3c','coal'],
  ['halls',244,237,1598,'#184358','#3a8493','#57fbff','mist'],
  ['halls',486,235,1590,'#35364a','#6c6c66','#c3ef61','spores'],
  ['forge',0,288,1080,'#49334c','#967277','#ffae52','coal'],
  ['forge',298,296,1090,'#422038','#995066','#ff6740','fire'],
  ['forge',604,308,1000,'#3e2550','#875c8e','#fc4bbb','neon'],
  ['palace',0,238,1540,'#513342','#ad755c','#ffa85b','coal'],
  ['palace',244,235,1650,'#292d49','#55597d','#fd435b','coal'],
  ['palace',485,233,1490,'#542740','#b16565','#ffbf56','dust']
]
const backgrounds=new Map()
const edge=189
function fillFloor(id){
  // The floor and masonry scroll at different speeds. Tiles grow toward camera.
  const [, , , ,base,lit,light]=areas[id],rand=generator(id*11+6)
  const strip=surface(1440,174),c=strip.getContext('2d')
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
  const lines=[0,12,29,52,81,119,165,186]
  rect(0,0,1440,174,ink)
  for(let j=0;j<lines.length-1;j++){
    const y=lines[j],h=lines[j+1]-y
    const w=[60,72,80,90,120,144,160][j]
    for(let i=-1;i<=1440/w;i++){
      const x=i*w+(j%2?w/2:0)
      rect(x+1,y,w-2,h-2,base)
      rect(x+1,y,w-2,h-2,rand()>.46?'#0b081526':'#c7caff08')
      rect(x+1,y,w-3,1,lit)
      rect(x+1,y+1,1,h-4,lit+'65')
      rect(x+1,y+h-4,w-2,2,'#10092d65')
      rect(x+w-3,y+1,2,h-3,'#0b071940')
      if(id===3||id===4){
        for(let a of [5,w-8]){
          rect(x+a,y+4,3,3,ink);rect(x+a,y+3,2,2,lit)
        }
      }
      if(id===6)for(let n=0;n<9;n++)rect(x+rand()*w*.8,y+rand()*h,w*.22,1,'#180e3044')
      for(let k=0;k<16;k++){
        const px=x+5+rand()*(w-12),py=y+3+rand()*(h-9)
        rect(px,py,rand()*10+1,1+rand(),rand()>.46?'#120f2833':lit+'39')
      }
      if(rand()>.54){
        let p=x+rand()*w
        for(let l=0;l<h/2*rand()+3;l++){
          rect(p,y+l,4,1,'#100c2e9f');p+=floor(rand()*5)-2
        }
      }
    }
  }
  for(let i=0;i<24;i++){
    const x=rand()*1440,y=rand()*160
    if(id===1||id===2||id===8)for(let j=0;j<6;j++){
      rect(x+rand()*15,y+rand()*8,rand()*27,2,light+'37')
    }
    if(id===5||id===8){
      rect(0,147,1440,2,light+'aa')
      rect(0,152,1440,1,light+'77')
    }
    for(let k=0;k<5;k++){
      const a=x+rand()*37,b=y+rand()*9
      rect(a,b,rand()*7,3,'#130e26ae');rect(a,b-1,3,1,lit)
    }
  }
  return strip
}

export function background(d,id,offset,time,dim=0){
  const [sheet,y,h,w,,,light,style]=areas[id]
  const img=d.art[sheet].img
  const c=d.c
  if(!backgrounds.has(id))backgrounds.set(id,fillFloor(id))
  const parallax=round(mod(offset*.72+w/2-320,w))
  const strip=backgrounds.get(id)
  const tile=round(mod(offset,strip.width))
  for(let x=-parallax;x<640;x+=w){
    c.drawImage(img,1,y,img.width-2,h,x,0,w,edge+1)
  }
  c.drawImage(strip,-tile,edge);c.drawImage(strip,-tile+strip.width,edge)
  d.rect(0,0,640,edge,'#09091d46')
  d.fade(0,87,640,105,'#0b071405','#0d091f78')
  d.rect(0,edge-2,640,3,'#080712')
  d.fade(0,edge,640,40,'#090822cb','#0c071500')
  d.fade(0,301,640,59,'#0c071500','#070515b3')
  // Local highlights and moving particles keep the open play area readable.
  const lights=[
    [.105,.373,.628,.893],[.17,.5,.83],[.2,.49,.81],[.16,.35,.57,.89],
    [.34,.57,.68],[.07,.5,.92],[.26,.55,.81],[.052,.294,.706,.949],[.13,.37,.63,.87]
  ]
  for(const t of lights[id]){
    const x=mod(w*t-parallax+120,w)-120
    if(x>760)continue
    const pulse=.72+sin(t*72+time*7)*.09+cos(t*91+time*13)*.07
    d.alpha(pulse,()=>{
      d.glow(x,105,light)
      for(let j=0;j<19;j++){
        const px=x+sin(j*6.5+t*22+time*.35)*22
        d.rect(px-19,edge+j*3,14+cos(j*15)*11,1,light+'36')
      }
    })
  }
  for(let n=0;n<(style==='fire'?76:30);n++){
    const rate=style==='mist'?-33:style==='fire'?50:13
    const x=mod(n*231.17-offset*.83+sin(time+n)*9,682)-12
    const y=mod(n*127.8-time*(1+n%3*.25)*rate,224)
    d.alpha(.32+sin(n*137+time*3)*.28,()=>d.rect(x,y,1+n%2,style==='fire'?3:2,light))
  }
  d.fade(0,0,640,56,'#09061add','#09061a00')
  if(dim)d.rect(0,0,640,360,dim)
}

const walkHeights=[94,96,98,96,89,91,92,93,88,90,92,93,76,94,71,90]
const hitHeights=[94,95,87,91,95,95,96,95,80,98,97,91,94,79,70,34]
// Anchors follow the pelvis so a planted foot stays in place when the cape flies out.
const walkAnchors=[.49,.47,.48,.48,.47,.57,.57,.53,.47,.55,.56,.55,.51,.53,.43,.51]
const strikeAnchors=[.48,.37,.47,.36,.38,.33,.29,.39,.48,.5,.51,.38,.5,.48,.5,.5]
const byTime=(t,...pairs)=>pairs.find(a=>t<a[0])?.[1]??pairs[pairs.length-1][1]
export function carlFrame(p,time){
  if(p.ko>0)return p.ko<.38?30:31
  if(p.stun>0)return p.stun>.115?28:29
  if(p.move){
    const t=p.move.t
    if(p.move.low){
      if(t<p.move.connect-.035)return 20
      if(t<p.move.connect-.001)return 21
      if(t<=p.move.end)return 22
      return t<p.move.end+.045?21:23
    }
    switch(p.move.kind){
      case 'jab':return byTime(t,[.075,16],[.172,17],[.21,16])
      case 'cross':return byTime(t,[.088,18],[.19,19],[.23,18])
      case 'upper':return byTime(t,[.12,24],[.29,25],[.36,16])
      case 'kick':return byTime(t,[.075,20],[.111,21],[.238,22],[.29,21],[.347,23])
      case 'fly':return p.z<20&&p.vz<0?15:t<.035?(p.vz>190?13:12):14
      case 'toss':return byTime(t,[.13,26],[.28,27],[.33,18])
    }
  }
  if(p.air)return p.vz>190?13:p.vz>-95?12:15
  if(p.walk)return 4+(floor(p.step)%8)
  return [0,0,1,2,3,0][floor(time*4.9)%6]
}
// Articulate the extended leg around the hip. Keep the other foot, torso
// and cape on their original pixels. Both outfits share this skeleton.
function drawSweep(d,p,file,y,h,a){
  const c=d.c,angle=strikePoint(p.move).angle
  c.save()
  c.translate(round(p.x),round(y))
  c.scale(p.dir*h/96,h/96)
  const pose=()=>d.sprite(file,6,0,0,96,1,a)
  c.save()
  c.beginPath()
  c.rect(-32,-99,107,100)
  c.moveTo(21,-62);c.lineTo(29,-62);c.lineTo(30,-73)
  c.lineTo(71,-73);c.lineTo(71,0);c.lineTo(21,0);c.closePath()
  c.clip('evenodd')
  pose()
  c.restore()
  if(angle>.45){
    d.poly('#170f17',20,-62,23,-59,25,-51,25,-46,16,-46)
    d.poly('#fff7da',19,-61,22,-58,24,-51,24,-46,16,-46)
  }
  c.translate(7,-49)
  c.rotate(angle)
  c.translate(-7,49)
  c.beginPath()
  c.moveTo(6,-48);c.lineTo(21,-62);c.lineTo(64,-74);c.lineTo(65,-40);c.lineTo(12,-41)
  c.closePath();c.clip()
  pose()
  c.restore()
}
// Pivot the punching arm in the sleeve. Its start is under the chin in
// both the jacket and cloak sheets. No stretching or rescaling of limbs.
function drawPunch(d,p,file,i,y,h,a){
  const c=d.c,jab=i===1,axis=jab?66:62
  c.save()
  c.translate(round(p.x),round(y))
  c.scale(p.dir,1)
  const pose=()=>d.sprite(file,i,0,0,h,1,a)
  c.save()
  c.beginPath()
  c.rect(-42,-101,110,103)
  c.rect(20,-axis-6,42,17)
  c.clip('evenodd')
  pose()
  c.restore()
  c.translate(16,-axis)
  c.rotate(p.move.pitch)
  c.translate(-16,axis)
  c.beginPath()
  c.rect(14,-axis-6,48,16)
  c.clip()
  pose()
  c.restore()
}
export function drawCarl(d,p,clock,early=false,scale=1){
  const f=carlFrame(p,clock),i=f%16,hit=f>=16
  let h=(hit?hitHeights:walkHeights)[i]*scale
  let a=(hit?strikeAnchors:walkAnchors)[i]
  let y=p.y-p.z
  if(early){
    if(!hit)a=[.5,.47,.45,.49,.47,.5,.42,.41,.47,.48,.46,.42,.48,.55,.32,.47][i]
    else a=[.48,.37,.47,.36,.29,.24,.23,.29,.48,.49,.51,.29,.47,.47,.5,.5][i]
  }
  if(!hit&&[4,8].includes(i))y-=4*scale
  let angle=0
  if(!hit&&i===14){
    const kick=flyingKick(p)
    angle=kick.angle*p.dir
    y-=kick.lift*scale
  }
  const file=hit?(early?'leather':'strikes'):(early?'jacket':'carl')
  d.alpha(p.inv>0&&!p.stun&&!p.ko&&floor(clock*16)%2?.59:1,()=>{
    if(f===22&&(p.move.low||p.move.pitch))return drawSweep(d,p,file,y,h,a)
    if((f===17||f===19)&&p.move.pitch)return drawPunch(d,p,file,i,y,h,a)
    d.sprite(file,i,p.x,y,h,p.dir,a,angle,p.stun>.1?'#ff8e86':'',.54)
  })
}
export function drawCat(d,c,t,crowned,speak=false,scale=1,magic=null){
  const {index,y,height,eyeX,eyeY}=catPose(c,t,crowned,speak,scale)
  d.sprite('court',index,c.x,y,height,c.dir,.57)
  if(crowned&&index===6)d.glint(c.x+c.dir*6*scale,y-34*scale,3,t)
  if(magic){
    const flash=clamp(1-(magicMissile.interval-magic.cool)*9,0,1)
    d.oval(eyeX,eyeY,6+flash*3,4+flash*2,'#b23aff80')
    d.star(eyeX,eyeY,2+flash*4,violet)
    d.rect(eyeX-1,eyeY-1,2,2,'#fff')
    d.star(eyeX+c.dir*5,eyeY-1,1+flash*2,cream)
  }
}
function drawMissile(d,q){
  const x=round(q.x),y=round(q.y-q.z),dir=q.dir
  // Grow the trail gradually so it clears Donut's face even at a sprint.
  const trail=min(36,q.time*180)
  if(!trail)return
  d.rect(x,y-2,-dir*trail,4,'#8424db')
  d.rect(x,y-1,-dir*trail*.74,2,violet)
  for(let i=6;i<=trail;i+=6){
    const dy=sin(q.time*28-i*.23)*i*.18
    d.rect(x-dir*i,y+dy,2,2,i%12?violet:cream)
    d.rect(x-dir*i,y-dy,2,2,'#9c65ff')
  }
  d.oval(x,y,11,9,'#c267ff55')
  d.stepBox(x-7,y-5,13,10,'#8d30e4',3)
  d.stepBox(x-5,y-3,10,6,violet,2)
  d.star(x,y,5+sin(q.time*33),cream)
}
function selectEnemy(e){
  const k=e.kind,s=e.state
  const walk=floor(e.step)%4
  const striding=e.moving&&walk%2===0
  const wind=s==='wind',punch=['lunging','tongue','swing'].includes(s)
  const attack=punch||s==='recover'&&e.time<.17
  let sheet='gang',n=0,anchor=.5,scale=1
  if(k==='g'){
    n=e.dead?7:s==='hit'?6:wind?2:punch?3:e.moving?[0,1,5,1][walk]:4
    if(n===3)anchor=.36
    if(n===7)scale=.71
  }else if(k==='e'||k==='b'){
    n=(k==='e'?12:8)+(wind?2:attack?3:striding?0:1)
    if(n===10)scale=1.18
    if(n===11)anchor=.37
    if(n===14)scale=1.12
    if(n===15)scale=.78
  }else if(['l','s','v','t','p'].includes(k)){
    sheet='beasts'
    const base=({l:0,s:4,t:8,v:8,p:12})[k]
    n=base+(wind?2:attack?3:striding?0:1)
    if(n===3){anchor=.33;scale=.82}
    if(n===6)scale=1.3
    if(n===10||n===11)scale=.87
    if(n===15)anchor=.34
    if(n===8||n===9)anchor=.55
  }else if(k==='hoarder'||k==='juicer'){
    sheet='boss'
    if(k==='hoarder'){
      n=e.dead||s==='weak'?7:s==='gasp'?2:s==='spew'||s==='heave'?3:s==='lift'?4:s==='slam'?5:e.flash>0&&s==='walk'?6:striding?1:0
      scale=[1,.99,.89,1,1.02,.8,.97,.74][n]
    }else{
      n=e.dead||s==='weak'?15:s==='intro'||s==='flex'?8:s==='lift'?12:s==='slam'?13:s==='rush'||e.moving?(walk%2?11:10):s==='aim'?9:e.flash>0?14:9
      scale=[1,.91,.9,.94,1.05,.77,.96,.72][n-8]
    }
  }
  const extra=({b:0,e:4,t:8,v:8,p:12})[k]
  if(extra!=null){
    if(e.dead||s==='hit'){
      return {sheet:'steps',n:extra+(e.dead?3:2),anchor:.5,scale:e.dead?.68:.96}
    }
    if(e.moving&&walk>=2)return {sheet:'steps',n:extra+walk-2,anchor:.5,scale:walk===2?.96:1}
  }
  return {sheet,n,anchor,scale}
}
export function drawFoe(d,e,clock){
  const s=e.state,y=e.y-e.z,x=e.x
  let bounce=e.moving?abs(sin(e.step*PI/2))*2.7:sin(e.time*5+e.y)*1.1
  if(s==='hit'||e.dead)bounce=0
  const f=selectEnemy(e)
  const h=round(e.size*f.scale),flip=e.dir
  let tone=e.flash>.035?'#ffffff':e.elite?'#ffa432':e.kind==='v'?'#be48ff':''
  let strength=e.flash>.035?.77:e.kind==='v'?.5:.26
  const ang=e.dead&&!e.boss&&e.kind!=='g'&&f.sheet!=='steps'?-1.9*flip*min(1,e.time*3.4):s==='hit'?-flip*.19:0
  d.alpha(e.dead?1-max(0,e.time-(e.boss?.64:.27))*4:1,()=>{
    if(e.kind==='swine'){
      if(e.dead)return
      const burst=s==='split'?clamp(e.time,0,1):0
      const shake=round(burst*5*sin(81*clock))
      d.sprite('props',s==='split'||s==='weak'?1:0,x+shake,y,h,1,.5,e.angle+shake*.015,tone,strength)
      if(burst>0)for(let i=0;i<12;i++){
        const a=i*2.4,r=h*(.31+.27*burst)
        d.star(x+cos(a)*r,y-h/2+sin(a)*r,burst*(2+sin(i+clock*17)*2),gold)
      }
      return
    }
    d.sprite(f.sheet,f.n,x,y-bounce,h,flip,f.anchor,ang,tone,strength)
    if(e.kind==='g'&&s==='lunging'||e.kind==='p'&&s==='lunging'){
      d.line(x+flip*13,y-h*.5,x+flip*36,y-h*.5,'#fff1d688',2)
    }
    if(e.kind==='hoarder'&&s==='spew')d.sprite('beasts',4,x+flip*31,y-111+sin(clock*13)*3,22,flip)
    if(s==='tongue'){
      const end=x+flip*184*min(1,e.time*13)
      d.line(x+flip*19,y-39,end,y-29,'#420e39',8)
      d.line(x+flip*19,y-41,end,y-30,'#ff5492',4)
      d.oval(end,y-30,7,5,'#ff5492')
    }
  })
  if(e.dead)return
  if(s==='spew'||s==='flex'){
    const tx=x+flip*(s==='flex'?11:32),ty=y-(s==='flex'?103:123)
    d.oval(tx,ty,16+3*sin(clock*11),16+3*sin(clock*11),'#ffdd36',2)
    d.poly(ink,tx-7,ty-31,tx+7,ty-31,tx,ty-20)
    d.poly(cream,tx-5,ty-30,tx+5,ty-30,tx,ty-22)
  }
  if(e.elite)d.poly(gold,x-5,y-h-13,x,y-h-9,x+5,y-h-13,x+4,y-h-5,x-4,y-h-5)
  if(!e.boss&&e.hp<e.max){
    d.rect(x-13,y-h-6,26,4,ink)
    d.rect(x-12,y-h-5,round(e.hp/e.max*24),2,e.elite?gold:red)
  }
  if(e.kind==='swine'&&s==='recover'){
    for(let i=0;i<3;i++)d.star(x+(i-1)*28,y-h-7+sin(clock*9+i)*4,4,gold)
  }
  if(s==='wind'||s==='gasp'||s==='heave'||s==='lift'||s==='aim'){
    const cy=max(68,y-h-17-min(4,abs(sin(clock*10))*4))
    d.poly('#490d2e',x-11,cy+1,x,cy-11,x+11,cy+1,x,cy+12)
    d.poly('#ee382e',x-9,cy,x,cy-9,x+9,cy,x,cy+9)
    d.text('!',x,cy+1,9,'#fff381')
  }
  if(s==='weak'){
    for(let i=0;i<3;i++){
      const a=clock*5+i*2.094
      d.star(x+cos(a)*29,y-h-8+sin(a)*6,4,gold)
    }
  }
}

function blastZone(d,p,{tx:x,ty:y}){
  const danger=inBlast(p,x,y),color=danger?red:gold
  d.oval(x,y,bombRadius,bombRadius/1.5,danger?'#ff4c4933':'#ffcf4414')
  d.oval(x,y,bombRadius,bombRadius/1.5,'#0e0b2288',3)
  d.oval(x,y,bombRadius,bombRadius/1.5,color,1)
  d.oval(x,y,13,6,ink,4)
  d.oval(x,y,13,6,color,2)
  d.rect(x-3,y-1,6,2,cream)
}
function bombGuide(d,p,{tx,ty},time){
  const color=inBlast(p,tx,ty)?red:gold
  const from=p.x+p.dir*25,steps=abs(tx-from)<80?6:12
  for(let i=1;i<steps;i++){
    const t=i/steps,x=from+(tx-from)*t,y=p.y+(ty-p.y)*t-shotHeight(t)
    if(ty-y<34&&abs(tx-x)<17)break
    d.rect(x-3,y-3,6,6,ink)
    d.rect(x-2,y-2,4,4,color)
    d.rect(x-1,y-2,2,1,cream)
  }
  const y=ty-9+3*sin(time*12)
  d.rect(tx-6,y-22,12,15,ink)
  d.poly(ink,tx-14,y-13,tx+14,y-13,tx,y+3)
  d.rect(tx-4,y-20,8,12,color)
  d.poly(color,tx-10,y-11,tx+10,y-11,tx,y)
  d.rect(tx-3,y-19,6,2,cream)
}
function telegraph(d,x,y,r,clock,live=false){
  const a=.5+.28*sin(clock*18)
  d.oval(x,y,r,.58*r,live?'#ffb34253':'#eb263743')
  d.alpha(a+.2,()=>d.oval(x,y,r,.58*r,live?gold:'#ff7656',2))
  d.oval(x,y,r*.84,r*.47,'#ffedaa77',1)
  if(!live){
    d.line(x-5,y-3,x+5,y+3,'#ffb039',2)
    d.line(x+5,y-3,x-5,y+3,'#ffb039',2)
  }
}
function effect(d,e){
  const t=1-e.time/e.life,x=e.x,y=e.y
  d.alpha(min(1,(1-t)*3),()=>{
    switch(e.type){
      case 'blast':
        d.prop(15,x,y+24,e.scale*(70+sin(t*2.7)*82))
        break
      case 'ring':
        d.oval(x,y,e.size*t,e.size*t*.56,'#ffe4bb',4-t*3)
        break
      case 'impact':case 'hurt':
        d.impact(x,y,e.big?20:12,t,e.type==='hurt'?red:e.magic?violet:'#ffb220')
        break
      case 'dust':
        for(let i=0;i<4;i++)d.oval(x+sin(7+i*84)*18*t,y-3-t*(i+1)*3,3+t*4,2+t*2,'#eee7ed69')
        break
      case 'value':case 'gain':case 'shout':{
        const size=e.type==='shout'?13:8,margin=max(28,e.text.length*size/2+2)
        const color=e.magic?violet:e.type==='gain'?aqua:gold
        d.text(e.text,clamp(x,margin,640-margin),max(59,y-t*28-14),size,color)
        break
      }
    }
  })
}
// The maze shifts in visible sections. The slot lights up before the
// gate lifts out of it. The faces stay rigid as they rise through the floor.
function gate(d,o,t,final){
  const x=round(o.x),y=round(o.y)
  const u=clamp((o.t-.21)/.36,0,1)
  const rise=round((1-(1-u)**3)*49)
  const top=y-rise
  const steel=final?'#93504a':'#545078',rim=final?'#fac769':'#aea9d4'
  const shadow=final?'#512836':'#363457',hot=final?'#ff482f':'#ff832f'
  d.shadow(x,y,35)
  d.stepBox(x-30,y-5,60,10,ink,3)
  d.rect(x-26,y+2,51,2,steel)
  d.rect(x-26,y-2,52,2,hot)
  const c=d.c
  c.save()
  c.beginPath()
  c.rect(x-34,y-60,68,61);c.clip()
  c.translate(x,top)
  d.poly(ink,-26,6,-19,0,27,0,27,45,20,51,-26,51)
  d.poly(rim,-24,6,-18,1,24,1,18,6)
  d.poly(shadow,21,7,25,3,25,45,21,49)
  d.rect(-24,7,43,42,steel)
  d.rect(-24,7,43,1,rim);d.rect(-24,8,2,39,rim)
  d.rect(-21,10,38,12,ink)
  for(let i=0;i<3;i++){
    const a=-20+12*i
    d.poly(hot,a,11,a+6,11,a+12,21,a+6,21)
    d.rect(a+1,11,6,2,'#ffc14e')
  }
  d.rect(-21,23,38,1,rim)
  d.rect(-20,26,36,20,ink)
  d.rect(-18,28,32,16,shadow)
  for(let a of [-22,17])for(let b of [25,44]){
    d.rect(a,b,2,3,ink);d.rect(a,b,2,1,rim)
  }
  if(final){
    d.poly(ink,-15,29,-9,30,-4,28,2,28,11,29,8,39,3,45,-8,45,-13,39)
    d.rect(-10,32,5,3,'#fa422b');d.rect(1,32,5,3,'#fa422b')
    d.stepBox(-10,36,16,7,'#e89d63',2)
    d.rect(-7,38,3,3,ink);d.rect(0,38,3,3,ink)
    for(let a of [-14,7])d.poly(cream,a,37,a+5,40,a+3,43)
  }else {
    for(let a=-14;a<=10;a+=8){
      d.rect(a,29,4,14,ink)
      d.rect(a,43,4,1,rim)
    }
  }
  d.rect(-23,47,42,2,ink)
  d.rect(-18,3,37,1,shadow)
  for(const a of [-19,12])d.rect(a,4,5,2,sin(t*22)>0?cream:hot)
  c.restore()
  if(u>.22&&u<1)for(let i=0;i<8;i++)
    d.oval(x+(i%2?-1:1)*(19+sin(i)*6+u*7),y-u*(4+i),3,2,'#ffc78279')
  if(!o.passed)d.text('!',x,top-9,9,gold)
}
function trap(d,o,t,final){
  if(o.box){d.shadow(o.x,o.y,22);d.prop(4,o.x,o.y,37);return}
  if(!o.type){gate(d,o,t,final);return}
  if(o.t<o.delay||o.type==='lava')return
  const f=clamp((o.t-o.delay)*8,0,1)*clamp((o.duration+o.delay-o.t)*5,0,1)
  for(let i=-4;i<=4;i++){
    const x=o.x+i*10,y=o.y+(i%2)*7,high=(38+sin(t*13+i)*9)*f
    if(o.type==='spikes'){
      d.poly('#352639',x-8,y,x,y-high,x+7,y)
      d.poly('#c8dbf6',x-5,y-1,x,y-high+4,x+4,y-1)
      d.poly('#716ba5',x,y-2,x,y-high+8,x+4,y-2)
    } else {
      const steam=o.type==='steam'
      d.alpha(f*.77,()=>{
        if(steam)d.oval(x,y-high+sin(t*12)*8,10,15,'#f5ffff8a')
        d.poly(steam?'#c3e8ff96':o.type==='acid'?'#96db4d':'#fc4e26',x-11,y,x+sin(t*14+i)*6,y-high,x+11,y)
        d.poly(steam?'#e7fff8':o.type==='acid'?'#eeff85':'#ffcf30',x-6,y,x+3,y-high*.7,x+6,y)
      })
    }
  }
}
export function battlefield(d,b){
  const p=b.player,cat=b.cat,t=b.clock,c=d.c,sprint=b.room.chase
  c.save()
  if(b.shake>.28)c.translate(round(sin(b.wall*145)*b.shake),round(cos(b.wall*91)*b.shake*.62))
  background(d,b.room.area,b.base+b.scroll,t)
  const sprites=[]
  function emit(y,fn){sprites.push({y,fn})}
  for(const e of b.mobs){
    if(e.dead)continue
    if(e.state==='aim'){
      const x=e.dir===1?e.x:0,w=e.dir===1?640-x:e.x,r=e.kind==='swine'?33:26
      d.rect(x,e.ty-r,w,2*r,'#fb303455')
      d.rect(x,e.ty-r,w,2,'#ff6156')
      d.rect(x,e.ty+r,w,2,'#ff6156')
      for(let a=x+mod(t*e.dir*65,48);a<x+w;a+=48)d.arrow(a,e.ty,6,'#ffab57',e.dir)
    }
    if(e.state==='lift')telegraph(d,e.tx,e.ty,e.radius,t)
    if(e.state==='wind'&&['l','b'].includes(e.kind)||e.state==='heave')telegraph(d,e.tx,e.ty,44,t)
    if(e.state==='wind'&&e.kind==='e')telegraph(d,e.x+25*e.dir,e.y,51,t)
    if(e.state==='wind'&&e.kind==='v')d.rect(e.x,e.y-7,184*e.dir,15,'#fb366b66')
  }
  for(const o of b.traps){
    if(o.type==='lava'){
      d.oval(o.x,o.y,o.r,o.r*.55,'#fa4629')
      for(let i=0;i<10;i++)d.oval(o.x+24*sin(i*32),o.y+10*cos(t+i),7,3,'#ffce48')
    }else if(o.type)telegraph(d,o.x,o.y,o.r,t,o.live)
    if(o.x>640&&sprint)d.arrow(617,o.y,7,red,-1)
    emit(o.y,()=>trap(d,o,t,b.stage===3))
  }
  if(b.ramp&&b.ramp.cool<=0){
    const a=b.ramp
    const side=a.x<320?-1:1
    const ready=b.boss.dir===side&&['aim','rush'].includes(b.boss.state)&&abs(b.boss.ty-a.y)<31
    d.rect(0,a.y-22,640,44,ready?'#4affdb32':'#339fa316')
    for(let i=0;i<640;i+=32){
      d.rect(i,a.y-22,16,1,ready?aqua:'#55fcf49f')
      d.rect(i,a.y+21,16,1,ready?aqua:'#55fcf49f')
    }
    if(ready)for(let n=0;n<6;n++)d.arrow(a.x-(63+mod(44*n-t*120,264))*side,a.y,7,aqua,side)
    d.oval(a.x,a.y,55,21,'#20ffdb44')
    d.oval(a.x,a.y,55,21,aqua,1)
    emit(a.y-13,()=>{
      d.prop(3,a.x,a.y,49,a.x>320?1:-1)
      d.text(ready?'DODGE!':'TRAP',a.x,a.y-56,8,ready?gold:aqua)
    })
  }
  if(sprint){
    const final=b.stage===3
    const x=24+b.chaseGap+sin(t*4)*5-170*clamp(1-t,0,1)-(b.won?b.timer*200:0)
    for(let n=0;n<17;n++){
      const xx=mod(n*143-t*390,745)-110
      d.rect(xx,58+n*17,19+n%7*8,1,'#e4daf331')
    }
    d.shadow(x,286,87)
    d.prop(final?0:2,x,287+cos(t*26)*2,final?185:146,1,final?t*3.66:0)
    for(let i=0;i<12;i++)d.oval(x+50-mod(i*7+t*140,115),289+sin(i*11+t*7)*9,11,6,'#ecd6cb56')
  }
  if(!b.stage&&!b.index&&b.clock<2.5){
    // The clogs bounce into the near lane, clear of Donut's starting spot.
    // Keep them under moving actors and fade their shadow with them.
    const fall=clamp((t-.14)/.55,0,1),hop=clamp((t-.69)/.22,0,1)
    const x=137+35*fall+8*hop-b.scroll,ground=264+34*fall+5*hop
    const lift=9*(1-fall)+140*fall*(1-fall)+24*hop*(1-hop)
    d.alpha(min(1,2.5-t),()=>{
      d.shadow(x,ground,15,.56-lift*.007)
      d.prop(9,x,ground-lift,14,1,(fall-1)*5-.22*sin(hop*PI))
    })
  }
  for(const o of b.boxes)if(!o.dead){
    d.shadow(o.x,o.y,24)
    emit(o.y,()=>d.prop(4,o.x,o.y,40))
  }
  for(const o of b.loot){
    d.shadow(o.x,o.y,14)
    emit(o.y+2,()=>{
      const y=o.y-7-abs(sin(o.time*8))*(o.time<.39?30:3)
      d.oval(o.x,y-12,15,15,ink)
      if(o.item==='magic'){
        d.oval(o.x,y-12,18+sin(t*8),18+sin(t*8),'#c267ff55')
        d.oval(o.x,y-12,15,15,violet,2)
        d.prop(8,o.x,y-5,16)
        d.glint(o.x+13,y-6,5,t*3+1)
      }else{
        d.oval(o.x,y-12,15,15,o.item==='bomb'?gold:aqua,1.6)
        d.prop(o.item==='bomb'?6:5,o.x,y-3,20)
      }
      d.glint(o.x-11,y-20,4,t*2)
    })
  }
  const target=p.aim?.target??p.move?.target
  if(target)blastZone(d,p,target)
  for(const q of b.shots){
    if(q.type==='missile'){
      emit(q.y+24,()=>drawMissile(d,q))
      continue
    }
    if(q.friend)blastZone(d,p,q)
    else telegraph(d,q.tx,q.ty,q.type==='lava'?33:48,t)
    d.shadow(q.x,q.y,12)
    emit(q.y+54,()=>{
      if(q.type==='lava'){
        d.oval(q.x,q.y-q.z,13,12,'#e6321a')
        d.oval(q.x,q.y-q.z,9,8,gold)
        d.oval(q.x+2,q.y-q.z,4,5,'#fff')
      }else {
        d.prop(q.type==='trash'?4:6,q.x,q.y-q.z+10,q.friend?26:22,1,q.time*9)
        if(!q.friend)d.oval(q.x,q.y-q.z,15,15,red,2)
      }
    })
  }
  for(const e of b.mobs){
    if(e.kind==='swine'&&e.dead)continue
    d.shadow(e.x,e.y,e.size*.36+5,e.dead?.2:.49)
    // Fade a foreground enemy as it hides Carl, keeping both silhouettes legible.
    const overlap=min((e.size*.47+18-abs(e.x-p.x))/21,
      (e.size*.9-e.y+p.y-p.z)/23,(e.y-p.y)/7)
    const alpha=1-clamp(overlap,0,1)*(e.boss?.53:.36)
    emit(e.y,()=>d.alpha(alpha,()=>drawFoe(d,e,t)))
  }
  d.shadow(cat.x,cat.y,20)
  d.shadow(p.x,p.y,37-p.z*.13)
  d.oval(p.x,p.y,32,6,'#51fcea9f',1.4)
  emit(min(p.y-.5,cat.y),()=>drawCat(d,cat,t,b.stage>0,b.speech>0,1,b.activeMagic))
  emit(p.y+.1,()=>drawCarl(d,p,t,!b.stage))
  sprites.sort((a,b)=>a.y-b.y)
  for(const o of sprites)o.fn()
  if(target)bombGuide(d,p,target,t)
  if((b.mobs.some(e=>e.y>p.y&&abs(e.x-p.x)<48&&abs(e.y-p.y)<60)||b.clock<3)&&!p.ko){
    const y=max(71,p.y-102-p.z)
    d.poly(ink,p.x-7,y-8,p.x+7,y-8,p.x,y+2)
    d.poly(aqua,p.x-5,y-7,p.x+5,y-7,p.x,y)
    d.text('P1',p.x,y-13,7,aqua)
  }
  for(const e of b.fx)effect(d,e)
  for(const f of b.sparks){
    const palettes={red:['#ff505c','#b31037','#601938'],fire:[gold,'#ff732c',cream],wood:['#aa532b','#ffb547'],mint:[cream,aqua],magic:[violet,cream,'#9c65ff'],rock:['#cbacc5','#865c7f'],gold:[gold,cream]}
    const pal=palettes[f.color]||palettes.gold
    d.rect(f.x,f.y,f.size,f.size+1,pal[f.size%pal.length])
  }
  if(b.flash>0)d.rect(0,0,640,360,'#fff4aa3c')
  c.restore()
}
