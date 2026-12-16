import {ink,cream,aqua,gold,red,surface} from './paint.js'
import {background,drawCarl,drawCat} from './world.js'
import {clamp,mod,generator} from './stages.js'
import {pursuit} from './motion.js'
import {staircase} from './stairs.js'
const {floor,sin,cos,PI,round,min,max}=Math
const unit=x=>clamp(x,0,1)
const lerp=(x,y,t)=>x+(y-x)*unit(t)
const smooth=t=>unit(t)**2*(3-2*unit(t))

function snow(d,t,indoors=false){
  for(let i=0;i<120;i++){
    const x=mod(187*i-t*(36+i%13)+sin(t+i)*12,686)-17
    const y=mod(59*i+t*(37+i%29),358)
    if(indoors&&(x<378||x>555||y>221||y<47))continue
    d.rect(x,y,(i%4?1:2),i%7?2:3,i%3?'#b1d3ecbb':'#e7ffff')
  }
}
// Cache small, stepped plumes. Stable silhouettes and separate particle
// paths keep the snowy dust from flickering as the windows disappear.
const plumes=[]
function plume(id){
  if(plumes[id])return plumes[id]
  const tile=surface(48,32),c=tile.getContext('2d'),rand=generator(133+id*127)
  const palette=id%2?['#373451','#575574','#777d9d','#9fadc9','#ced7e6']:
    ['#434460','#666680','#898ca6','#b8bdd2','#d9def1']
  const lobes=[]
  for(let i=0;i<10;i++){
    const x=8+32*rand(),r=4+rand()*min(8,x-4,43-x)
    lobes.push({x,y:17+rand()*7-(10-Math.abs(x-24)*.5)*rand(),r})
  }
  for(let y=0;y<32;y++)for(let x=0;x<48;x++){
    let light=-1
    for(const p of lobes){
      const dx=(x-p.x)/p.r,dy=(y-p.y)/p.r
      if(dx*dx+dy*dy<=1)light=clamp(floor(2-2.8*dy+.75*dx+.4*rand()),0,4)
    }
    if(light>=0){c.fillStyle=palette[light];c.fillRect(x,y,1,1)}
  }
  return plumes[id]=tile
}
function fallout(d,age){
  const rand=generator(3604)
  // Dark rubble comes to rest before the powder blows away.
  for(let i=0;i<74;i++){
    const x=rand()*275-12,y=287+rand()*12,w=rand()*20+6
    d.stepBox(x,y,w,6,'#1b1834',2)
    d.rect(x+1,y-2,w-3,4,i%4?'#484965':'#764b51')
    d.rect(x+1,y-2,w*.67,1,'#9898bc')
  }
  if(age>1.92)return
  for(let i=0;i<42;i++){
    const t=age-rand()*.32
    const speed=rand()*102+28
    const origin=rand()*298-42
    const x=origin+(origin-81)*.32*t
    const y=291-speed*(1-Math.exp(-t*2.1))*(i>28?.28:1)
    const w=round((43+rand()*49)*(1+min(1,t)*.76))
    const alpha=unit(10*t)*unit((1.66-t)*1.45)
    if(alpha>0)d.alpha(alpha,()=>d.c.drawImage(plume(i%5),round(x-w/2),round(y-w*.46),w,round(.66*w)))
  }
  for(let i=0;i<105;i++){
    const t=age-rand()*.24,y=284-rand()*317*t+251*t*t
    const x=rand()*257+t*(rand()*185-61),w=floor(rand()*6)+2
    if(t>0&&y<293){
      d.rect(x,y,w,w*.78,i%2?'#393350':'#575273')
      d.rect(x,y,w*.75,1,i%3?'#a1a7c1':'#fbdcab')
    }
  }
}
// Each floor drops as its supports give way. Keep upright windows all the way
// to the ground, then let the neighboring levels disappear into the dust.
function collapse(d,t){
  const c=d.c
  const base=293
  c.save();c.beginPath();c.rect(0,0,640,base);c.clip()
  const tower=d.art.apartment.img
  const levels=[1225,924,787,650,514,380,230,0]
  for(let i=0;i<levels.length-1;i++){
    const t0=unit((t-.13-i*.022)/.41)
    const top=levels[i+1],h=levels[i]-top
    const y=base+round((top-levels[0])*.258+367*t0*t0)
    const x=round(-71+sin(t*115+i)*min(t0*12,4))
    c.drawImage(tower,0,top,tower.width,h,x,y,344,Math.ceil(h*.258))
  }
  c.restore()
  if(t>.27)fallout(d,t-.27)
}
function intro(d,r,shot,t,f){
  const c=d.c
  if(shot==='room'){
    d.winter(0)
    snow(d,t,true)
    const a=unit((t-.84)/.72)
    const x=lerp(213,440,a)+unit((t-1.96)*2.4)*70
    const y=lerp(237,219,a)-88*sin(a*PI)-unit((t-1.96)*2.4)*44
    const k=t<.83?0:a<.55||t>=1.96?3:a<1?1:0
    if(t<2.3)d.sprite('court',k,x,y,(k===1?44:52)*(1-unit((t-1.96)*2.9)*.92),1)
    d.alpha(unit(1-t*2),()=>d.rect(0,0,640,360,ink))
  }else if(['tree','catch','collapse'].includes(shot)){
    const drop=shot==='collapse'?t:0
    c.save()
    // Leave a few pixels of overscan during the shake to avoid black edges.
    if(drop>.23&&drop<.99){
      const shake=smooth((drop-.23)*10)*smooth((.99-drop)*4)
      c.translate((sin(t*150)*5-6)*shake,(cos(t*92)*6-6)*shake)
      c.scale(1+12/640*shake,1+12/360*shake)
    }
    d.winter(1)
    collapse(d,drop)
    const x=shot==='tree'?pursuit(t).x:351
    d.shadow(x,295,33)
    if(shot==='tree'&&t>.47&&t<2.02){
      const step=pursuit(t).step%8
      if(step===5)d.sprite('rescue',3,x,295,84,1,.5)
      else d.sprite('intro',step,x,295-(step%4===0?3:0),[82,84,86,87,81,84,86,87][step],1,.46)
    }else{
      const holding=shot==='collapse'||shot==='catch'&&t>.86
      d.sprite('rescue',holding?1:0,x,295,91,drop>.48?-1:1,holding?.4:.48)
    }
    if(shot==='tree'){
      const a=unit(t/.76)
      d.sprite('court',a<1?1:0,lerp(219,388,a),lerp(203,130,a)-46*sin(PI*a),a<1?28:33,a<1?1:-1)
    }else if(shot==='catch'&&t<=.86){
      const a=unit((t-.19)/.67)
      // Aim at the outstretched hands and tuck the paws before contact.
      const pose=a===0?0:a<.4?3:a<.89?1:2
      d.sprite('court',pose,lerp(388,373,a*a),lerp(130,249,a*a)-14*sin(PI*a),
        pose===1?25:33,-1,.5,pose===3?-a*2:pose===1?-.44:0)
    }
    snow(d,r.pageTime)
    if(drop>.26&&drop<.34)d.rect(0,0,640,360,'#fff9dd88')
    if(drop>1.56)d.alpha(smooth((t-1.56)/.89),()=>d.fade(0,0,640,360,'#f6b75b1a','#ffe1a6bd'))
    c.restore()
  }else{
    d.winter(2)
    // The actor, foreground and background share the reveal. Otherwise the
    // rectangular end of the masked rail appears in the sky during the flash.
    const outside=shot==='portal'&&t<.41
    const u=outside?0:staircase(d,shot==='descend'?f:0)
    if(shot==='portal'){
      // Part the ground around the opening. Light travels along the rim.
      const k=smooth(t/.71)
      if(k<1){
        c.save()
        c.beginPath();c.rect(0,0,640,360);c.ellipse(238,253,k*560,k*321,0,0,2*PI)
        c.clip('evenodd')
        d.winter(1)
        fallout(d,2.18+t)
        d.alpha(unit(1-t*2.5),()=>d.fade(0,0,640,360,'#f6b75b1a','#ffe1a6bd'))
        c.restore()
        d.oval(238,253,k*560,k*321,'#fffbc9',4)
      }
    }
    for(let i=0;i<41;i++){
      const x=89+mod(i*27.5+r.pageTime*6,220),y=266-mod(i*12.5+r.pageTime*33,141)
      d.star(x,y,max(0,1.3*sin(t*3+i)+.8),gold)
    }
    // Change camera position during the flash, after the snowy lot disappears.
    if(outside){
      d.shadow(351,295,33)
      d.sprite('rescue',1,351,295,91,-1,.4)
    }
    snow(d,r.pageTime)
    if(shot==='portal'&&t<.82)d.alpha(1.04*sin(Math.PI*t/.82),()=>d.rect(0,0,640,360,'#ffe5aa'))
    if(u>.78)d.alpha(smooth((u-.78)/.22),()=>d.rect(0,0,640,360,'#fff3c2'))
    if(f>.86&&shot==='descend')d.alpha(smooth((f-.86)/.14),()=>d.rect(0,0,640,360,ink))
  }
}
// Keep both bosses in their actual arenas. A short, skippable beat before
// the health bar comes up shows what Carl and Donut are walking into.
function faceOff(d,r,shot,t,f){
  const sad=r.scene==='stockpile',q=r.pageTime
  const c=d.c,b=r.battle
  const x=468,feet=272,u=smooth(f)
  const offset=b?b.base+b.scroll+503:60
  c.save()
  const zoom=1+.066*smooth(q/7)
  c.translate(405,177)
  c.scale(zoom,zoom)
  c.translate(-405,-177)
  background(d,sad?2:5,offset,q,sad?'#16112657':'#10082e32')
  const ty=feet+round(sin(q*(sad?3.7:4.5))*1.8)
  d.shadow(x,feet,83)
  if(sad){
    const calling=shot==='gasp'&&t>.67
    const i=calling?3:shot==='easy'&&t<1.4?0:2
    d.sprite('boss',i,x,ty,i===2?185:208,-1,.5,calling?sin(t*35)*.006:0)
    if(calling){
      const k=smooth((t-.78)/.49)
      if(k>.05)d.sprite('beasts',4,x-39,ty-144+k*10+sin(t*8)*2,27*k,-1)
    }
  }else{
    const i=shot==='bristle'?(t<.44?12:9):8
    d.sprite('boss',i,x,ty,i===9?166:181,-1)
    if(shot==='insult'&&t>1.05){
      d.alpha(.3+.28*sin(q*13),()=>d.sprite('boss',8,x,ty,181,-1,.5,0,'#ff293f',.27))
    }
    if(shot==='bristle'&&t<.64)d.impact(x-41,ty-147,11,u,'#ff4740')
  }
  d.shadow(147,266,54)
  if(shot==='easy'&&t<1.8)d.sprite('strikes',11,147,266,128,1,.38)
  else drawCarl(d,{x:147,y:266,z:0,dir:1},q,false,1.37)
  d.shadow(257,274,29)
  drawCat(d,{x:257,y:274,dir:1,still:2},q,true,shot==='gasp'||shot==='insult',1.67)
  c.restore()
  d.alpha(unit(1-q*3),()=>d.rect(0,0,640,360,ink))
}
function ceremony(d,r,shot,t,f){
  const q=r.pageTime
  if(r.scene==='guild'){
    background(d,6,120,q)
    const focus=shot==='magic',tiara=['princess','facepalm','guild2'].includes(shot)
    d.shadow(159,266,48);d.shadow(312,269,30);d.shadow(476,260,44)
    if(!tiara){
      const giving=shot==='treat'&&t>1.75
      const pose=shot==='treat'?(giving?15:14):shot==='magic'||r.beat[2]==='Carl'?13:12
      d.sprite('intro',pose,giving?185:159,266,giving?123:151,1,giving?.35:.5)
    }else drawCarl(d,{x:159,y:266,dir:1,z:0},q,false,1.61)
    const y=269-(focus?sin(PI*f)*28:0)
    if(tiara)drawCat(d,{x:312,y,dir:1,still:4},q,true,shot==='princess',1.92)
    else d.sprite('court',0,312,y,61,shot==='treat'?-1:1)
    const speaking=r.beat[2]==='Mordecai'
    const frame=shot==='facepalm'?15:focus||shot==='princess'?14:speaking&&sin(q*8)<.56?13:12
    d.sprite('court',frame,476,260,131,-1)
    if(focus){
      d.alpha(sin(f*PI)*.85,()=>d.oval(314,218,44+sin(PI*f)*45,60+sin(PI*f)*45,'#fff1ae'))
      d.prop(8,312,lerp(69,182,smooth(f)),34)
      for(let i=0;i<23;i++){
        const a=i+q*2,r=40+sin(i*3.93)*17+sin(PI*f)*21
        d.star(317+cos(a)*r,214+sin(a)*r,3+sin(i+q*3)*2,gold)
      }
      if(f>.87)d.alpha((f-.87)*7,()=>d.rect(0,0,640,360,'#fff0ba'))
    }
  }else if(r.scene==='chopper'){
    background(d,4,q*405,q)
    const x=285+sin(q*2.6)*11-(q<1?smooth(1-q)*349:0)+(shot==='ride2'?smooth((f-.6)*3)*492:0)
    d.shadow(x,271,118)
    for(let i=0;i<23;i++){
      const xx=x-104-mod(i*65+t*127,200),y=244+sin(t*5+i)*17
      d.oval(xx,y,12,7,'#cabeca48')
      d.rect(mod(i*49-q*560,732)-10,70+mod(i*33,198),45,1,'#fff2dc62')
    }
    d.prop(12,x,269+sin(q*33)*2,198)
  }else if(r.scene==='finish'){
    d.winter(3)
    d.shadow(535,292,34)
    d.prop(13,535,292+round(sin(q*4)),98,-1)
    if(shot==='exit'){
      // Brandon waves beside the arch as the last chair rolls down the ramp.
      const x=lerp(467,267,1-(1-f)**1.55),depth=smooth((f-.53)/.47)
      const y=296-depth*12,h=81-depth*27
      d.alpha(1-smooth((f-.79)/.21),()=>{
        d.shadow(x,y,h*.5)
        d.prop(14,x,y,h,-1)
      })
    }
    for(let i=0;i<14;i++){
      const x=251+mod(i*39+q*4,144),y=292-mod(i*54+q*17,147)
      d.star(x,y,1+sin(q*3+i),aqua)
    }
    const travel=shot==='exit'?0:(r.shot===1?t:2.8+t)
    const k=smooth((travel-2.2)/2.92),cat=smooth((travel-2.53)/2.6)
    const px=166+151*k,py=292-4*k,cx=89+180*cat,cy=295-11*cat
    d.shadow(px,py,35-12*k);d.shadow(cx,cy,23-9*cat)
    drawCarl(d,{x:px,y:py,dir:1,step:k*19,walk:k>.005&&k<1,z:0},q,false,1.19-k*.53)
    drawCat(d,{x:cx,y:cy,dir:1,still:2,step:cat*12,walk:cat>.01},q,true,r.shot===1,1.23-cat*.51)
    d.alpha(smooth((travel-4.32)/1.18),()=>d.rect(0,0,640,360,ink))
  }else{
    const quiet=r.scene==='mercy',meadow=r.scene==='meadow'
    background(d,quiet?2:meadow?6:3,meadow?295:q*5,q,quiet?'#17132c8e':null)
    if(meadow){
      d.prop(14,542,267,105,-1)
      d.prop(13,446,263,140,-1)
    }
    const x=quiet?284:167
    d.shadow(x,269,59)
    if(quiet)d.sprite('strikes',13,x,269,125)
    else drawCarl(d,{x,y:269,dir:1,z:0},q,false,1.48)
    d.shadow(x+104,275,34)
    drawCat(d,{x:x+104,y:275,dir:-1,still:2.2},q,true,r.beat[2]==='Princess Donut',1.78)
  }
}

export function cinema(d,r){
  const [span,shot,name,line]=r.beat
  const t=r.local,f=t/span
  if(r.scene==='snow')intro(d,r,shot,t,f)
  else if(r.scene==='stockpile'||r.scene==='gym')faceOff(d,r,shot,t,f)
  else ceremony(d,r,shot,t,f)
  d.fade(0,0,640,42,'#080625ca','#08062500')
  d.rect(0,0,640,8,'#070516')
  d.rect(0,352,640,8,'#070516')
  if(d.touch)d.talk('Tap to advance',17,26,16,'#ddd8ec','left')
  else d.text(d.pad?'A  NEXT     B  SKIP':'SPACE / J  NEXT     ENTER  SKIP',619,23,7,'#ddd8ec','right')
  if(line){
    const col=name==='Princess Donut'?gold:name==='System AI'?red:name==='Carl'?aqua:cream
    d.fade(0,268,640,88,'#09051a00','#09051aee')
    d.stepBox(45,299,550,46,'#100e26f8')
    d.rect(45,301,3,41,col)
    d.text(name.toUpperCase(),61,311,8,col,'left')
    d.talk(line,61,330,17,cream,'left',510,false)
    if(f>.6)d.arrow(581,328,4+sin(t*9),col)
  }
  d.button(0,0,0,640,360)
}
