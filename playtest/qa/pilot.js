import {blank} from '../src/battle.js'
import {sign} from '../src/stages.js'

export function pilot(game,opts={}){
  const i=blank()
  const push=k=>{i.pressed.add(k);i[k]=true}
  if(game.screen!=='play'){
    if(game.screen==='defeat'||game.screen==='title'||(game.screen==='story'&&opts.skip))push('accept')
    return i
  }
  const b=game.battle,p=b.player
  if(b.won){i.x=1;return i}
  if(b.room.chase){
    i.x=p.x<283?1:0
    const obs=b.traps.find(o=>o.x-p.x<90&&o.x>p.x+4&&Math.abs(o.y-p.y)<23)
    if(obs&&!p.air)push('jump')
    return i
  }
  const dist=e=>Math.hypot(e.x-p.x,1.48*(e.y-p.y))
  const targets=b.mobs.filter(e=>!e.dead&&e.state!=='split').sort((a,b)=>dist(a)-dist(b))
  const a=targets[0]
  let goal=a
  if(!a){i.x=1;return i}
  if(p.hp<72&&!opts.reckless){
    const food=b.loot.find(o=>o.item==='health'&&o.time>.15&&dist(o)<225)
    if(food)goal=food
  }
  const face=sign(goal.x-p.x)
  const dx=Math.abs(goal.x-p.x),vy=goal.y-p.y
  const reach=goal.boss?82:52
  i.y=Math.abs(vy)>10?sign(vy):0
  if(goal!==a){
    i.x=dx>10?face:0
  }else if(!opts.reckless&&((a.state==='aim'&&a.time>.04)||a.state==='rush')){
    i.y=Math.abs(a.ty-p.y)<44?(a.ty>259?-1:1):0
  }else if(!opts.reckless&&a.state==='lift'&&a.wait<.35&&!p.air){
    push('jump')
  }else{
    if(dx>reach)i.x=face
    if(dx<reach+19&&Math.abs(vy)<23){
      if(a.boss&&p.dir!==face||opts.kicks)i.x=face
      i.attack=true
    }
    if(opts.bombs&&p.bombs>0&&Math.abs(vy)<19&&dx<151&&p.dir===face&&
        !p.move&&!p.air&&(a.boss||targets.filter(e=>dist(e)<128).length>=3)){
      push('special')
      i.released.add('special')
    }
  }
  return i
}
