import {cream,red,aqua,gold,ink,lav,violet,score} from './paint.js'
import {magicMissile} from './battle.js'
import {battlefield,background,drawCarl,drawCat} from './world.js'
import {stages,clamp,mod} from './stages.js'
import {ending,help,padHelp,touchHelp} from './story.js'
import {awards} from './awards.js'
import {cinema} from './cinema.js'

const {floor,sin,round,max,min}=Math
const choices=['PRESS START','STAGE SELECT','HOW TO PLAY']
function title(d,r){
  const t=r.time,c=d.c
  d.plate('title')
  for(let i=0;i<38;i++){
    const x=mod(i*139+t*18+9*sin(i+t),672)-14,y=360-mod(t*(19+i%13)+i*35.4,389)
    if(x<313&&y<344&&y>232)continue
    d.alpha(.61+.29*sin(t*4+i),()=>d.rect(x,y,i%2+1,i%3+1,i%3?gold:'#ff612d'))
  }
  d.glint(59,63,8,t)
  d.glint(297,188,7,t+1.32)
  d.glint(415,33,5,t+1.92)
  d.glint(311,108,4,t+2.35)
  if(r.data.best>0)d.text('HI  '+score(r.data.best),16,20,8,gold,'left')
  for(let i=0;i<choices.length;i++){
    const current=i===r.cursor
    const size=i===0?14:d.touch?11:9
    const label=d.touch&&i===0?'TAP TO START':choices[i]
    const x=140,y=(d.touch?[261,297,332]:[267,297,319])[i],half=label.length*size/2
    if(current){
      const jump=sin(t*6)*2
      d.arrow(x-half-18+jump,y-1,i===0?8:6,gold)
      d.arrow(x+half+18-jump,y-1,i===0?8:6,gold,-1)
      if(i===0){
        d.text(label,x,y+2,size,'#b53215')
        d.text(label,x,y,size,sin(t*4)>.47?cream:gold,'center',300,'Arcade',false)
      }else d.text(label,x,y,size,gold)
    }else d.text(label,x,y,size,i===0?cream:'#dbdaf6')
    const h=d.touch?35:24
    d.button(i,26,y-h/2,226,h)
  }
  if(!d.touch){
    const hint=d.canPad?'     /     Press A on a controller':''
    d.talk(d.pad?'A / START  Select     Y  Sound':'ENTER  Select     M  Sound     F  Fullscreen'+hint,17,346,12,'#bcb8da','left',r.saved?600:420)
  }
  if(!r.saved)d.talk('Progress lasts this session only',622,348,12,cream,'right')
  if(r.pageTime<.27)d.alpha(1-r.pageTime/.27,()=>d.rect(0,0,640,360,ink))
}
function options(d,r,labels,x,y,w,spacing=28){
  for(let i=0;i<labels.length;i++){
    const active=r.cursor===i,cy=y+i*spacing
    if(active){
      d.stepBox(x-w/2,cy-11,w,22,'#492654')
      d.rect(x-w/2+5,cy-10,w-10,1,'#c74b57')
      d.arrow(x-w/2+15+sin(r.time*6)*2,cy,6,gold)
    }
    d.text(labels[i],x,cy+1,9,active?gold:cream,'center',w-45)
    const h=d.touch?spacing:24
    d.button(i,x-w/2,cy-h/2,w,h)
  }
}
function menuBack(d,r,area=0){
  background(d,area,r.time*10,r.time,'#08051bcc')
  d.fade(0,0,640,100,'#070419b8','#07041900')
  d.fade(0,254,640,106,'#08051800','#080518ee')
}
function stageSelect(d,r){
  const t=r.time
  menuBack(d,r,[0,1,5,8,6][r.cursor])
  d.text('STAGE SELECT',320,38,20,gold)
  d.talk('FLOOR ONE    /    SOLO',320,64,15,aqua)
  for(let i=0;i<=3;i++){
    const active=r.cursor===i,locked=i>r.data.unlocked
    const y=87+i*47
    d.stepBox(48,y,266,42,active?gold:'#534677')
    d.stepBox(50,y+2,262,38,active?'#402242':'#17132e')
    if(active)d.arrow(34,y+21,7,gold)
    d.text(i?'0'+i:'00',70,y+21,10,locked?'#887eab':aqua)
    d.text(stages[i].name.toUpperCase(),91,y+15,9,locked?'#a9a2c7':active?gold:cream,'left',206)
    d.talk(locked?'Locked':r.data.records[i]?'BEST  '+score(r.data.records[i]):'Ready',91,y+30,14,locked?'#9385ae':lav,'left')
    d.button(i,48,y,266,42)
  }
  const n=r.cursor
  if(n<4){
    const art=[['props',2,117],['boss',0,146],['boss',8,147],['props',0,139]][n]
    d.shadow(459,243,83)
    d.sprite(art[0],art[1],458,242+sin(t*3)*2,art[2],-1,.5,n===3?-t*.27:0,n>r.data.unlocked?ink:'',.85)
    d.text(['GOBLIN MURDER DOZER','THE HOARDER','THE JUICER','BALL OF SWINE'][n],460,266,10,cream)
  }else{
    drawCarl(d,{x:439,y:246,z:0,dir:-1},r.time,false,1.5)
    drawCat(d,{x:523,y:247,dir:-1,still:4},r.time,true,false,1.5)
  }
  d.text('BACK',181,298,10,n===4?gold:cream)
  if(n===4)d.arrow(143,297,6,gold)
  d.button(4,48,281,266,30)
  const keys=d.pad?'A  Select    B  Back':'ENTER  Select    ESC  Back'
  d.talk(r.locked>0?'Finish the previous stage first, Crawler.':d.touch?'Tap an unlocked stage to play it on its own.':'Play a single stage    /    '+keys,320,333,16,r.locked?gold:lav)
}
function helpPage(d,r){
  menuBack(d,r,6)
  d.panel(76,29,488,298)
  d.text('HOW TO PLAY',320,56,17,gold)
  const lines=d.touch?touchHelp:d.pad?padHelp:help
  const spacing=lines.length>9?21:23
  for(let n=0;n<lines.length;n++){
    const [key,line]=lines[n],y=90+n*spacing
    if(!(n%2))d.rect(96,y-11,449,21,'#201c39')
    d.text(key,223,y+1,8,aqua,'right')
    d.talk(line,242,y,16,cream,'left',294)
  }
  d.talk(d.touch?'Tap to go back':d.pad?'B   Back':'ENTER   Back',320,308,16,gold)
  d.button(0,0,0,640,360)
}
function awardPage(d,r){
  menuBack(d,r,6)
  d.text('ACHIEVEMENTS',320,28,17,gold)
  d.talk('THIS RUN     '+r.trophies.size+' / '+awards.length+'      +'+r.trophies.size*250+' points',320,52,15,aqua)
  for(let i=0;i<awards.length;i++){
    const [name,line,hint]=awards[i],earned=r.trophies.has(name)
    const x=29+i%2*295,y=69+Math.floor(i/2)*41
    d.stepBox(x,y,286,37,earned?'#976142':'#433962',4)
    d.stepBox(x+1,y+1,284,35,earned?'#2f1d38':'#16132b',4)
    if(earned){
      const cx=x+18,cy=y+18
      d.poly('#fd8a25',cx-2,cy-6,cx,cy-12,cx+4,cy-4,cx+11,cy-4,cx+7,cy+2,cx+9,cy+10,cx,cy+6,cx-8,cy+10,cx-6,cy+1,cx-11,cy-4)
      d.star(cx,cy-1,6,gold)
      d.glint(cx+6,cy-6,3,r.time+i)
    }else{
      d.stepBox(x+13,y+9,11,13,'#776991',2)
      d.rect(x+15,y+12,7,6,'#16132b')
      d.stepBox(x+11,y+16,15,11,'#80739f',2)
      d.rect(x+17,y+19,3,5,'#221830')
    }
    d.text(earned?name:'? ? ?',x+35,y+11,8,earned?gold:'#b5abd1','left',242)
    d.talk(earned?line:hint,x+35,y+26,14,earned?cream:'#a397c5','left',242)
  }
  d.talk(d.touch?'Tap to go back':d.pad?'B   Back':'ENTER    Back',320,335,16,gold)
  d.button(0,0,0,640,360)
}
function panel(d,r){
  const mode=r.screen
  d.rect(0,0,640,360,'#060418b6')
  if(mode==='pause'||mode==='confirm'){
    d.panel(161,67,318,220)
    d.text('PAUSED',320,98,18,gold)
    if(mode==='confirm'){
      d.talk('End this run?',320,148,24)
      d.talk('You keep the stages you’ve unlocked.',320,176,15,lav)
      if(d.touch){
        for(const [x,tag,label] of [[249,0,'LEAVE'],[391,'back','STAY']]){
          d.stepBox(x-62,215,124,43,tag?'#20424b':'#492654')
          d.text(label,x,237,11,tag?aqua:cream)
          d.button(tag,x-65,212,130,49)
        }
      }else d.talk(d.pad?'A   Leave       B   Stay':'ENTER   Leave       ESC   Stay',320,245,17,gold)
    }else if(d.touch){
      options(d,r,['RESUME','HOW TO PLAY','ACHIEVEMENTS','QUIT TO TITLE'],320,141,242,38)
    }else{
      d.talk(d.pad?'X  Attack     B  Bomb     A  Jump':'J  Attack     K  Bomb     SPACE  Jump',320,127,15,aqua)
      options(d,r,['RESUME','HOW TO PLAY','ACHIEVEMENTS','QUIT TO TITLE'],320,155,222,26)
      d.talk((d.pad?'Y':'M')+'   Sound '+(r.audio.muted?'off':'on')+(d.pad?'      START   Resume':'      F   Fullscreen'),320,264,14,lav)
    }
  }else{
    d.panel(111,65,418,225,'#b45364')
    d.text('CRAWLER DOWN!',320,101,19,red)
    d.talk(r.battle.room.tip||'Dodge up or down when you see the warning.',320,137,17,cream,'center',385)
    d.talk('Retry with your score, full health and three bombs.',320,165,16,aqua)
    options(d,r,['RETRY FIGHT','TITLE SCREEN'],320,215,245,31)
  }
}
function results(d,r){
  const end=r.screen==='result',floor=r.floorCleared
  menuBack(d,r,floor?8:6)
  d.text(floor?'FLOOR ONE CLEAR':'STAGE CLEAR',320,44,20,gold)
  d.talk(floor?'And the winner is, The Royal Court of Princess Donut!':stages[r.stage].name.toUpperCase(),320,74,20,aqua)
  d.shadow(145,262,82)
  drawCarl(d,{x:133,y:262,z:0,dir:1},r.time,false,1.62)
  drawCat(d,{x:215,y:264,dir:-1,still:4},r.time,r.stage!==0,sin(r.time*3)>.7,1.75)
  d.panel(279,95,300,137)
  const time=Math.floor(r.elapsed/60)+':'+String(floorNum(r.elapsed%60)).padStart(2,'0')
  const rows=[['Score',score(r.points)],['Best combo',r.maxCombo+' hits'],['Achievements',r.trophies.size],['Retries',r.retries],['Time',time]]
  rows.forEach(([a,v],n)=>{
    d.talk(a,301,118+n*23,17,n?cream:gold,'left')
    d.text(String(v),556,118+n*23,n?9:12,n?cream:gold,'right')
  })
  if(end){
    if(floor){
      if(r.bestChanged)d.text('NEW BEST!',401,118,9,aqua)
      d.text(ending.teaser.toUpperCase(),156,285,9,gold)
      d.talk(ending.invite,156,306,18,cream)
      d.talk(ending.site,156,330,22,aqua)
      d.button('discord',32,294,248,24)
      d.button('site',62,318,188,28)
    }else if(r.bestChanged)d.text('NEW BEST!',163,290,11,gold)
    options(d,r,['PLAY AGAIN','STAGE SELECT','ACHIEVEMENTS','TITLE SCREEN'],428,252,239,26)
  }else {
    d.talk('Up next     '+stages[r.stage+1].name.toUpperCase(),427,266,20,gold)
    d.talk(d.touch?'Tap to continue':d.pad?'A   Continue':'ENTER   Continue',427,300,16,cream)
    d.button(0,0,0,640,360)
  }
}
const floorNum=n=>Math.floor(n)

function portrait(d,jacket){
  const a=d.art[jacket?'jacket':'carl']
  const [x,y,w]=a.frames[0]
  d.stepBox(12,11,40,40,ink)
  d.stepBox(14,13,36,36,'#b03942')
  d.c.drawImage(a.img,x+w*(jacket?.45:.44),y,80,85,13,12,39,39)
}
function hpBar(d,x,y,w,h,ratio,body,highlight){
  d.rect(x-2,y-2,w+4,h+4,ink)
  d.rect(x,y,w,h,'#481d42')
  d.rect(x,y,w*ratio,h,body)
  d.rect(x,y,w*ratio,2,highlight)
  d.rect(x,y+h-2,w*ratio,2,'#1215284d')
  for(let i=1;i<6;i++)d.rect(x+w*i/6,y,1,h,'#0f0a2099')
}
function strip(d,txt,y=338,col=cream){
  const w=clamp(txt.length*6.8+36,172,d.touch&&y>300?314:588)
  d.stepBox(320-w/2,y-12,w,23,'#0a071cdd',5)
  d.talk(txt,320,y-1,15,col,'center',w-13)
}
function hud(d,r,b){
  const p=b.player,t=b.clock
  d.fade(0,0,640,74,'#060519b0','#0d0c1b00')
  d.stepBox(10,9,181,44,'#0c0a20d9')
  portrait(d,!b.stage)
  d.text('CARL',57,19,9,gold,'left')
  d.text(p.hp+'/120',183,20,7,cream,'right')
  hpBar(d,57,28,126,8,p.hp/120,p.hp<32?'#ff3e42':'#17d497',p.hp<32?'#ff9c6e':'#89ffdc')
  if(b.room.chase)d.text('AUTO RUN',58,45,7,aqua,'left')
  else{
    for(let j=0;j<3;j++)d.alpha(j<p.bombs?1:.21,()=>d.prop(6,64+17*j,51,13))
    d.text(d.touch?'BOMB':d.pad?'B':'K',d.touch?131:116,45,7,lav)
  }
  const scoreX=d.touch?562:624
  d.text('SCORE',scoreX-1,17,8,gold,'right')
  d.text(score(r.points),scoreX,34,13,cream,'right')
  d.text((b.stage?'STAGE '+b.stage:'PROLOGUE')+'   '+(b.index+1)+'/'+stages[b.stage].rooms.length,320,17,8,aqua)
  d.talk(b.room.name.toUpperCase(),320,35,17,cream)
  if(b.room.chase){
    d.rect(189,47,262,5,ink)
    d.rect(191,48,258*b.chaseDist,3,gold)
  }else if(!b.boss){
    for(let j=0;j<b.room.waves.length;j++)d.rect(320-8*b.room.waves.length+j*16,47,13,3,j<=b.wave?gold:'#57506c')
  }
  const magic=b.activeMagic
  if(magic){
    d.stepBox(10,55,181,24,'#0c0a20e6')
    d.prop(8,30,75,17)
    d.text('MAGIC MISSILE',49,65,8,violet,'left')
    d.text(Math.ceil(magic.time)+'s',183,65,8,cream,'right')
    d.rect(49,72,134,3,'#50266c')
    d.rect(49,72,134*magic.time/magicMissile.duration,3,violet)
  }
  if(b.hits>=3&&b.hitTime>0){
    const jig=b.hitTime>1.3?2:0
    const y=magic?96:76
    d.text(b.hits+' HITS',19,y-jig,11+jig,b.hits>=10?gold:cream,'left')
    d.rect(19,y+8,b.hitTime*39,2,'#ff8157')
  }
  if(b.boss&&!b.boss.dead){
    const m=b.boss,weak=m.state==='weak'
    const inset=d.touch?42:0
    d.stepBox(128+inset,323,384-inset*2,31,'#0b071edb')
    d.text(m.name.toUpperCase(),140+inset,333,8,weak?gold:cream,'left')
    d.text(weak?'EXPOSED':m.kind==='swine'?'BOROUGH BOSS':'NEIGHBORHOOD BOSS',498-inset,333,7,weak?gold:'#ffa6a3','right')
    hpBar(d,141+inset,341,358-inset*2,7,m.hp/m.max,weak?'#ffab27':'#e9294d','#ff956d')
  }
  if((b.won||b.travel)&&!b.room.boss&&!b.room.chase){
    const x=562+5*sin(t*9)
    d.poly(ink,x-31,121,x+13,121,x+13,111,x+44,136,x+13,161,x+13,151,x-31,151)
    d.poly(gold,x-28,124,x+16,124,x+16,118,x+38,136,x+16,154,x+16,148,x-28,148)
    d.talk('GO!',x-5,135,23,ink,'center',45,false)
    if(!b.travel||b.stage===0)strip(d,'Keep moving right, Crawler.',337,aqua)
  }else if(b.banner>0&&b.room.boss){
    d.alpha(clamp(b.banner*3,0,1),()=>{
      d.rect(0,113,640,80,'#0a061cd6')
      d.rect(0,113,640,2,red);d.rect(0,191,640,2,red)
      d.text('BOSS BATTLE!',320,134,9,red)
      d.text(b.boss.name.toUpperCase(),320,164,19,gold)
    })
  }else if(b.room.chase&&!b.won){
    const crate=b.traps.some(o=>o.box&&o.x>p.x)
    const jump=d.pad?'A':'SPACE',hit=d.pad?'X':'J'
    strip(d,b.clock<4.4?(d.touch?'Steer up or down. Jump the barriers!':'RUN!   Steer up or down. Press '+jump+' to jump.'):
      crate?(d.touch?'Tap Attack to kick open crates.':'Press '+hit+' to kick open crates.'):'Dodge or jump! Here comes the '+(b.stage?'Porkchop Express!':'Murder Dozer!'),336,gold)
  }else if(b.tipTime>0&&(!b.boss||!r.notice||b.boss.dead)){
    const clue=b.boss&&!b.boss.dead&&b.tip===b.room.tip
    strip(d,(clue?'MORDECAI    ':'')+b.tip,b.boss&&!b.boss.dead?68:337,gold)
  }else if(!b.won){
    if(d.touch&&b.room.lesson===1)strip(d,t<5?'Slide on the D-pad. Hold Attack to punch.':'Move left or right and tap Attack to kick.')
    else if(d.pad&&b.room.lesson===1)strip(d,t<5?'Left stick or D-pad to move    /    Hold X to punch':'Move left or right + X to kick    /    A to jump')
    else if(b.room.lesson===2){
      const key=d.pad?'B':d.touch?'Bomb':'K'
      if(t<4)strip(d,'Hold '+key+' to aim. Release to throw.')
      else if(t<7)strip(d,'Red circle? You’re in the blast. Move!',338,gold)
      else if(d.pad)strip(d,'Press A, then X for a flying kick.')
      else strip(d,d.touch?'Slide from Jump to Attack for a flying kick.':'Press SPACE, then J for a flying kick.')
    }
    else if(b.room.lesson===1)strip(d,t<5?'WASD or arrows to move    /    Hold J to punch':'Move left or right + J to kick    /    SPACE to jump')
    else if(b.room.lesson===3&&t<6)strip(d,'See a red diamond? Dodge up or down.')
    else if(b.room.hazard&&t>2&&t<6)strip(d,'Jump the trap. Let a mob test it for you.',337,gold)
    else if(b.speech>0)strip(d,'DONUT   '+b.banter,337,gold)
    else if(b.cue>0&&!b.boss)strip(d,'WAVE '+(b.wave+1)+' / '+b.room.waves.length,337,cream)
  }
  if(r.notice&&!r.quiet){
    const a=r.notice
    const y=round(63-13*(1-clamp(a.time*4,0,1)))
    d.alpha(clamp(a.time*4,0,1),()=>{
      const x=320,w=250
      d.stepBox(x-w/2,y-6,w,47,'#130c2bee')
      d.rect(x-w/2+3,y-6,w-6,1,gold)
      d.text('NEW ACHIEVEMENT!  REWARD +250',x,y+4,7,gold)
      d.text(a.name,x,y+17,8,aqua,'center',w-8)
      d.talk(a.sub,x,y+31,13,cream,'center',w-10)
    })
  }
  if(p.hp<31&&p.hp>0)d.fade(0,0,87,360,'#d9273444','#dd233500',true)
  if(p.inv>.98)d.rect(0,0,640,360,'#bc1c3239')
  if(b.exit>0)d.alpha(b.exit/.21,()=>d.rect(0,0,640,360,ink))
  if(b.wall<.21)d.alpha(1-b.wall/.21,()=>d.rect(0,0,640,360,ink))
}

export function render(d,r){
  d.buttons.length=0
  const c=d.c
  c.setTransform(2,0,0,2,0,0)
  c.imageSmoothingEnabled=false
  d.rect(0,0,640,360,ink)
  const screen=r.screen
  switch(screen){
    case 'title':title(d,r);break
    case 'help':helpPage(d,r);break
    case 'awards':awardPage(d,r);break
    case 'select':stageSelect(d,r);break
    case 'result':case 'between':results(d,r);break
    case 'story':cinema(d,r);break
    case 'play':battlefield(d,r.battle);hud(d,r,r.battle);break
    default:
      if(r.prev==='story'&&screen!=='defeat')cinema(d,{...r,pageTime:r.prevTime})
      else battlefield(d,r.battle)
      d.buttons.length=0
      panel(d,r)
  }
  if(r.muteTip>0)strip(d,r.data.muted?'Sound off':'Sound on',307,aqua)
}
