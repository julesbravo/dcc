import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/run.js'
import {blank} from '../src/battle.js'
import {stages} from '../src/stages.js'
import {descent} from '../src/motion.js'
import {scenes} from '../src/story.js'
import {simulate} from '../qa/run.mjs'

function fresh(store={}){
  return new Run({play(){},toggle(){this.muted=!this.muted}},store)
}
function play(stage=0,index=0){
  const r=fresh()
  r.stage=stage
  r.fight(index)
  return r
}
function press(r,...actions){
  const i=blank()
  for(const a of actions){i.pressed.add(a);i[a]=true}
  r.step(1/60,i)
}
function tick(r,n,input={}){
  const i={...blank(),...input}
  for(let j=0;j<n;j++)r.step(1/60,i)
}
function releaseBomb(r,input={}){
  tick(r,1,{...input,released:new Set(['special'])})
}
function boss(n){
  const r=play(n,stages[n].rooms.length-1)
  const b=r.battle
  const e=b.boss
  e.x=353;e.y=250
  Object.assign(b.player,{x:294,y:251})
  return {r,b,e}
}

test('Carl plants alternating feet on the staircase and keeps moving downhill',()=>{
  const frames=Math.round(scenes.snow.find(([,shot])=>shot==='descend')[0]*60)
  let last=descent(0),support=0,landings=0
  for(let i=1;i<=frames;i++){
    const pose=descent(i/frames)
    assert.ok(pose.x<=last.x&&pose.y>=last.y,'the body should not bounce back up a step')
    const fixed=pose.feet.findIndex(foot=>foot.lift===0)
    assert.ok(fixed>=0,'one shoe should stay on the stairs')
    const foot=pose.feet[fixed],prior=last.feet[support]
    if(fixed===support)assert.deepEqual(foot,prior,'a planted shoe should not slide')
    else{
      assert.equal(foot.x,prior.x-21)
      assert.equal(foot.y,prior.y+8.5)
      landings++
    }
    for(let j=0;j<2;j++){
      assert.ok(Math.abs(pose.feet[j].x-last.feet[j].x)<7,'no discontinuity at a foot change')
    }
    last=pose;support=fixed
  }
  assert.equal(landings,14)
})

test('the intro can be paused, advanced with J or Space, and skipped into the prologue',()=>{
  const r=fresh()
  press(r,'accept')
  assert.equal(r.scene,'snow')
  tick(r,75)
  const before=r.local
  press(r,'back')
  tick(r,43)
  assert.equal(r.local,before)
  press(r,'accept')
  press(r,'attack')
  assert.equal(r.shot,1)
  tick(r,15)
  press(r,'jump')
  assert.equal(r.shot,2)
  tick(r,30,{jump:true})
  assert.equal(r.shot,2,'holding Space should not advance another shot')
  press(r,'accept')
  assert.equal(r.screen,'play')
  assert.equal(r.stage,0)
  assert.equal(r.battle.player.bombs,3)
  assert.ok(r.battle.cat.x<r.battle.player.x)
})

test('smash a crate with J, pick up the drop, and keep its points only once on retry',()=>{
  const r=play()
  const b=r.battle,p=b.player
  p.hp=73
  Object.assign(b.boxes[0],{x:p.x+26,y:p.y,item:'health'})
  press(r,'attack')
  tick(r,26)
  assert.equal(b.boxes.length,1)
  assert.equal(p.hp,107)
  assert.equal(r.points,50)
  assert.equal(b.loot.length,0)
  p.bombs=0
  b.hurt(null,200,-1)
  tick(r,72)
  assert.equal(r.screen,'defeat')
  press(r,'accept')
  assert.equal(r.retries,1)
  const b2=r.battle
  assert.equal(b2.player.hp,120)
  assert.equal(b2.player.bombs,3)
  b2.breakBox(b2.boxes[0])
  assert.equal(r.points,50)
  b2.points('0-0',100,200,220)
  r.retry()
  r.battle.points('0-0',100,200,220)
  assert.equal(r.points,150)
})

test('holding sweeps the target out and back, then release locks it through windup and scrolling',()=>{
  for(const dir of [1,-1]){
    const r=play(1),b=r.battle,p=b.player
    b.timer=60
    Object.assign(p,{x:247,dir})
    press(r,'special')
    const near=p.aim.target.tx
    tick(r,53,{special:true})
    const far=p.aim.target.tx
    assert.ok((far-near)*dir>0)
    assert.ok(Math.abs(far-(dir===1?587:17))<.001)
    tick(r,27,{special:true})
    const {tx,ty}=p.aim.target
    assert.ok((far-tx)*dir>0&&(tx-near)*dir>0)
    assert.equal(b.shots.length,0)
    assert.equal(p.bombs,3)
    const marker=tx+b.scroll
    releaseBomb(r,{x:1,y:-1})
    assert.equal(p.dir,dir)
    tick(r,12,{x:1,y:-1})
    assert.ok(b.scroll>0)
    assert.equal(b.shots.length,1)
    assert.ok(Math.abs(b.shots[0].tx+b.scroll-marker)<.001)
    assert.equal(b.shots[0].ty,ty)
    assert.equal(p.bombs,2)
    tick(r,40)
    assert.equal(p.bombs,2)
  }
})

test('a tap between ticks throws once, breaks crates and leaves a stationary player safe',()=>{
  const r=play(1)
  const b=r.battle
  Object.assign(b.boxes[1],{x:246,y:b.player.y,item:'bomb'})
  releaseBomb(r,{pressed:new Set(['special']),special:true})
  assert.equal(b.player.bombs,3)
  tick(r,10)
  assert.equal(b.shots.length,1)
  assert.equal(b.player.bombs,2)
  tick(r,32)
  assert.equal(b.player.hp,120)
  assert.deepEqual(b.loot.map(o=>o.item).sort(),['bomb','health'])
  tick(r,32,{x:1})
  assert.equal(b.player.bombs,3)
})

test('blast damage uses the player position at impact, including a throw into a wall',()=>{
  for(const escape of [false,true]){
    const r=play(),b=r.battle,p=b.player
    Object.assign(p,{x:90,dir:-1})
    press(r,'special')
    assert.equal(p.aim.target.tx,17)
    releaseBomb(r)
    tick(r,10)
    assert.equal(p.hp,120)
    tick(r,30,{x:escape?1:0})
    assert.equal(p.hp,escape?120:108)
    assert.equal(b.unhurt,escape)
    if(!escape)assert.ok(p.vx>0)
  }
  const r=play(),p=r.battle.player
  press(r,'special')
  releaseBomb(r)
  tick(r,42,{x:1})
  assert.equal(p.hp,108)
  assert.equal(p.bombs,2)
})

test('hit stop preserves a release, but taking a hit or pausing cancels a hold',()=>{
  const r=play(),b=r.battle,p=b.player
  press(r,'special')
  b.hurt(null,7,-1)
  releaseBomb(r)
  tick(r,30)
  press(r,'special')
  press(r,'back')
  press(r,'back')
  releaseBomb(r)
  tick(r,12)
  assert.equal(p.bombs,3)
  press(r,'special')
  b.pause=.05
  releaseBomb(r)
  tick(r,15)
  assert.equal(p.bombs,2)
  assert.equal(b.shots.length,1)
})

test('empty inventory and chases never start an aim or spend a bomb',()=>{
  for(const index of [0,2]){
    const r=play(0,index),b=r.battle,p=b.player
    if(!index)p.bombs=0
    press(r,'special')
    tick(r,26,{special:true})
    assert.equal(p.aim,null)
    if(!index)assert.match(b.tip,/Out of bombs/)
    releaseBomb(r)
    tick(r,16)
    assert.equal(p.bombs,index?3:0)
    assert.equal(b.shots.length,0)
  }
})

test('during the boss announcement, pressing K cannot burn a bomb',()=>{
  const {r,b}=boss(2)
  press(r,'special');tick(r,120,{special:true})
  releaseBomb(r);tick(r,16)
  assert.equal(b.player.bombs,3)
  assert.equal(b.shots.length,0)
})

test('Donut crosses to the trailing side after reversing and clears the ground on a jump',()=>{
  const r=play(1)
  r.battle.timer=60
  const {cat,player}=r.battle
  tick(r,140,{x:1})
  assert.ok(cat.x<player.x-23)
  tick(r,53,{x:-1})
  tick(r,32)
  assert.ok(cat.x>player.x+28)
  assert.equal(cat.dir,-1)
  press(r,'jump')
  tick(r,23)
  assert.ok(cat.z>15&&player.z>50)
  tick(r,62)
  assert.equal(cat.z,0)
})

test('a rare tiara drops once after the guild without displacing health or bombs',()=>{
  for(const stage of [0,1]){
    const r=play(stage),b=r.battle,p=b.player
    b.wave=0
    b.lootRoll=()=>0
    for(let n=0;n<8;n++)b.hit(b.spawn('g',p.x,p.y,'mob'+n),99,1,0,'jab')
    assert.deepEqual(b.loot.map(o=>o.item),stage?['magic','bomb','health']:['bomb','health'])
    tick(r,20)
    assert.equal(!!b.cat.magic,!!stage)
    assert.deepEqual(b.loot.map(o=>o.item),['bomb','health'])
    assert.equal(p.hp,120)
    assert.equal(p.bombs,3)
    r.retry()
    assert.equal(r.battle.cat.magic,null)
  }
})

test('Magic Missile lasts ten seconds of combat across pauses and room changes',()=>{
  const r=play(1),b=r.battle
  b.timer=60
  let casts=0
  r.audio.play=key=>{if(key==='missile')casts++}
  b.drop(b.player.x,b.player.y,'magic')
  tick(r,20)
  assert.equal(b.cat.magic.time,10)
  tick(r,60)
  const remaining=b.cat.magic.time,x=b.shots[0].x
  press(r,'back')
  tick(r,120)
  assert.equal(b.cat.magic.time,remaining)
  assert.equal(b.shots[0].x,x)
  press(r,'back')
  b.win()
  tick(r,30)
  assert.equal(b.activeMagic,null)
  assert.equal(b.shots.length,0)
  r.advance()
  r.battle.timer=60
  assert.equal(r.battle.activeMagic.time,remaining)
  tick(r,539)
  assert.ok(r.battle.cat.magic)
  tick(r,1)
  assert.equal(r.battle.cat.magic,null)
  tick(r,100)
  assert.equal(casts,25)
  assert.equal(r.battle.shots.length,0)
})

test('missiles fly straight from Donut’s eyes and only hit the first monster in her lane',()=>{
  for(const dir of [1,-1]){
    const r=play(1),b=r.battle,p=b.player,c=b.cat
    b.gate=0;b.timer=60
    Object.assign(p,{x:320,y:281,dir})
    Object.assign(c,{x:p.x-dir*54,y:p.y,dir,trail:dir,still:2})
    b.drop(p.x,p.y,'magic')
    tick(r,20)
    // Carl has turned, but Donut is still looking along her original trail.
    p.dir=-dir
    tick(r,1)
    const q=b.shots[0]
    assert.equal(q.dir,dir)
    assert.equal(q.x,c.x+5*dir)
    assert.equal(q.y-q.z,c.y-25)
    const far=b.spawn('g',c.x+dir*188,c.y,'far')
    const side=b.spawn('g',c.x+dir*54,c.y-44,'side')
    const near=b.spawn('s',c.x+dir*142,c.y,'near')
    const back=b.spawn('g',c.x-dir*91,c.y,'back')
    back.hp=16
    for(const e of b.mobs)b.enter(e,'recover',2)
    tick(r,20)
    assert.equal(c.dir,-dir)
    assert.equal(near.hp,near.max-16)
    assert.equal(far.hp,far.max)
    assert.equal(side.hp,side.max)
    assert.equal(back.hp,16)
    assert.equal(b.shots.length,0)
    tick(r,20)
    assert.ok(back.dead)
    assert.equal(r.points,back.points)
    assert.equal(b.hits,2)
    assert.equal(p.hp,120)
    assert.equal(p.bombs,3)
  }
})

test('an airborne missile keeps its height through scrolling and can pass above a Scatterer',()=>{
  const r=play(1),b=r.battle,c=b.cat
  b.drop(b.player.x,b.player.y,'magic')
  tick(r,20)
  c.z=48
  tick(r,1)
  const q=b.shots[0]
  const far=b.spawn('e',c.x+194,c.y,'far')
  const tall=b.spawn('e',c.x+170,c.y,'tall')
  const low=b.spawn('s',c.x+64,c.y,'low')
  const height=q.y-q.z
  c.z=0
  b.pan(25)
  b.projectiles(.4)
  assert.equal(low.hp,low.max)
  assert.equal(tall.hp,tall.max-16)
  assert.equal(far.hp,far.max)
  assert.equal(b.fx.find(e=>e.type==='impact').y,height)
  assert.equal(b.shots.length,0)
})

test('a close rising kick interrupts the Hoarder and a normal punch cannot',()=>{
  const {r,b,e}=boss(1)
  b.enter(e,'spew',1.4)
  press(r,'jump','attack')
  tick(r,11)
  assert.equal(e.state,'weak')
  assert.ok(e.hp<e.max-80)
  assert.equal(r.trophies.has('READ THE ROOM'),true)
  const other=boss(1)
  other.b.enter(other.e,'spew',1.4)
  press(other.r,'attack')
  tick(other.r,11)
  assert.equal(other.e.state,'spew')
  assert.equal(other.e.hp,other.e.max-16)
})

test('the Juicer exposes his vein after a missed charge',()=>{
  const {r,b,e}=boss(2)
  e.x=545;e.dir=1;e.speedX=365
  b.player.y=201
  b.enter(e,'rush',1)
  tick(r,10)
  assert.equal(e.state,'flex')
  assert.equal(b.player.hp,120)
  b.player.y=e.y;b.player.x=e.x-48
  press(r,'attack')
  tick(r,9)
  assert.equal(e.state,'weak')
  assert.ok(e.hp<e.max-38)
})

test('a charge into the ramp staggers the ball and damage releases a separate pack',()=>{
  const {r,b,e}=boss(3)
  e.x=190;e.y=b.ramp.y;e.dir=-1;e.speedX=327
  b.enter(e,'rush',1.3)
  tick(r,18)
  assert.equal(e.state,'weak')
  assert.equal(e.hp,e.max-240)
  assert.ok(b.ramp.x>320)
  b.hit(e,2000,1,0,'jab')
  assert.equal(e.state,'split')
  tick(r,82)
  assert.ok(b.boss.dead)
  assert.equal(b.won,false)
  const pigs=b.mobs.filter(m=>!m.dead&&m.kind==='p')
  assert.equal(pigs.length,7)
  for(const pig of pigs)b.hit(pig,555,-1,0,'kick')
  tick(r,1)
  assert.ok(b.won)
  tick(r,125)
  assert.equal(r.scene,'finish')
  press(r,'accept')
  assert.equal(r.screen,'result')
})

test('the Floor Two teaser follows a full run even when the last scene is skipped',()=>{
  const last=stages.length-1
  for(const single of [false,true]){
    for(const skip of [false,true]){
      const r=play(last,stages[last].rooms.length-1)
      r.single=single
      r.advance()
      assert.equal(r.scene,'finish')
      assert.equal(r.floorCleared,false)
      if(skip)press(r,'accept')
      else tick(r,60*10)
      assert.equal(r.screen,'result')
      assert.equal(r.floorCleared,!single)
    }
  }
})

test('retries in the maze and the ballroom start at separate checkpoints',()=>{
  const r=play(3,4)
  tick(r,185)
  assert.ok(r.battle.scroll>0)
  r.retry()
  assert.equal(r.battle.scroll,0)
  assert.equal(r.battle.room.chase,25)
  r.battle.win()
  tick(r,67)
  assert.equal(r.index,5)
  r.retry()
  assert.equal(r.battle.boss.kind,'swine')
  assert.equal(r.battle.player.bombs,3)
})

test('saves unlock only the next stage and keep full run and individual records separate',()=>{
  let saved
  const store={getItem(){return saved},setItem(k,v){saved=v}}
  const r=fresh(store)
  press(r,'down')
  press(r,'accept')
  press(r,'down')
  press(r,'accept')
  assert.equal(r.screen,'select')
  assert.ok(r.locked>0)
  r.start(0,true)
  r.fight(2)
  r.points=2310;r.advance()
  assert.equal(r.screen,'result')
  const next=fresh(store)
  assert.equal(next.data.unlocked,1)
  assert.equal(next.data.records[0],3310)
  assert.equal(next.data.best,0)
  next.start(0,true);next.fight(2);next.advance()
  assert.equal(fresh(store).data.records[0],3310)
})

test('blocked or malformed browser storage leaves a working in-memory game',()=>{
  for(const val of ['not json','{"unlocked":-3,"best":"very high","records":null}',null]){
    const r=fresh({getItem(){if(val==null)throw Error('blocked');return val},setItem(){throw Error('blocked')}})
    assert.equal(r.data.best,0)
    assert.equal(r.data.unlocked,0)
    r.start(1)
    assert.equal(r.data.unlocked,1)
    assert.equal(r.saved,false)
  }
})

test('both melee-only and mixed-input pilots can finish a full run',()=>{
  for(const opts of [{},{bombs:true}]){
    const result=simulate({silent:true,...opts})
    assert.equal(result.screen,'result')
    assert.equal(result.fail,0)
    assert.ok(result.high>50000&&result.kills>300)
  }
})

test('a dropkick passes over a short target at the apex, connects descending and only hits once',()=>{
  for(const dir of [1,-1]){
    const r=play(1),b=r.battle,p=b.player
    b.timer=60;b.gate=0;b.boxes=[]
    Object.assign(p,{x:330,dir})
    const e=b.spawn('g',p.x+52*dir,p.y,'test')
    b.enter(e,'recover',2)
    press(r,'jump')
    tick(r,22)
    press(r,'attack')
    tick(r,3)
    assert.ok(p.z>64)
    assert.equal(e.hp,e.max)
    tick(r,4)
    assert.equal(e.hp,e.max-33)
    const hit=b.fx.find(o=>o.type==='impact')
    assert.ok(Math.abs(hit.x-e.x)<22)
    assert.ok(hit.y>=e.y-e.size&&hit.y<e.y-32)
    tick(r,18)
    assert.equal(e.hp,e.max-33)
    assert.equal(p.air,false)
  }
})

test('J adapts to low targets and a buffered jump cancels recovery',()=>{
  const r=play(1),b=r.battle,p=b.player
  b.timer=60
  const e=b.spawn('s',p.x+45,p.y,'test')
  press(r,'attack')
  assert.ok(p.move.low)
  tick(r,4)
  assert.equal(e.hp,e.max-16)
  assert.ok(b.fx.find(f=>f.type==='impact').y>=e.y-e.size)
  press(r,'jump')
  tick(r,10)
  assert.ok(p.air&&p.z>0)
})

test('the chase scrolls on entry and clears landed jumps for Carl and Donut',()=>{
  for(const stage of [0,3]){
    const r=play(stage,stage===0?2:4),b=r.battle,p=b.player,c=b.cat
    tick(r,4)
    assert.ok(b.scroll>0)
    let near=0
    for(let i=0;i<1800&&!b.won;i++){
      const obs=b.traps.find(o=>o.x-p.x<90&&o.x>p.x+4&&Math.abs(o.y-p.y)<23)
      if(obs&&!p.air)press(r,'jump')
      else tick(r,1)
      for(const o of b.traps)if(Math.abs(o.x-c.x)<26&&Math.abs(o.y-c.y)<22){
        near++
        assert.ok(c.z>=(o.box?28:42))
      }
    }
    assert.ok(near>10)
    assert.equal(p.hp,120)
    assert.ok(b.won)
  }
})

test('the pack emerges before player damage resumes, with no bombs lost during the split',()=>{
  const {r,b,e}=boss(3)
  b.enter(e,'walk',1)
  b.hit(e,2000,1,0,'jab')
  press(r,'special')
  releaseBomb(r)
  tick(r,34)
  assert.equal(b.hurt(e,10,1),false)
  assert.equal(b.player.bombs,3)
  tick(r,45)
  assert.equal(b.cracking,false)
  assert.equal(b.hurt(e,10,1),true)
})

test('concurrent achievement messages queue, pause for menus and survive the next room',()=>{
  const r=play(1)
  tick(r,30)
  r.achievement('GROUP THERAPY')
  r.achievement('GOBLIN BOWLING')
  r.achievement('GROUP THERAPY')
  tick(r,1)
  const current=r.notice
  assert.equal(r.points,500)
  assert.equal(r.trophies.size,2)
  assert.equal(current.name,'GROUP THERAPY')
  press(r,'back')
  press(r,'down');press(r,'down');press(r,'accept')
  assert.equal(r.screen,'awards')
  tick(r,210)
  assert.equal(current.time,2.83)
  press(r,'back')
  assert.equal(r.cursor,2)
  press(r,'back')
  assert.equal(r.screen,'play')
  r.advance()
  assert.equal(r.notice,current)
  tick(r,184)
  assert.equal(r.notice.name,'GOBLIN BOWLING')
  assert.ok(r.notice.sub.length>0)
})

test('the Hoarder speaks before the fight, retries skip her opening and the aftermath stays quiet',()=>{
  const r=play(1,4)
  const sounds=[]
  r.audio.play=n=>sounds.push(n)
  r.advance()
  assert.equal(r.scene,'stockpile')
  press(r,'accept')
  r.retry()
  assert.equal(r.screen,'play')
  const b=r.battle,e=b.boss
  b.enter(e,'recover',1)
  sounds.length=0
  r.achievement('GROUP THERAPY')
  b.hit(e,e.max,1,200,'fly')
  for(let n=0;n<150&&r.screen==='play';n++)tick(r,1)
  assert.equal(r.screen,'story')
  assert.ok(r.quiet)
  assert.equal(r.notice,null)
  assert.equal(r.pending.length,0)
  assert.equal(r.scene,'mercy')
  assert.equal(sounds.some(s=>['achievement','room','clear','cat','speak'].includes(s)),false)
  press(r,'accept')
  assert.equal(r.screen,'between')
  assert.equal(r.quiet,false)
})

test('a food rescue and untouched hazard room award scores once, and can be reviewed on results',()=>{
  const r=play(1,2)
  const b=r.battle
  b.player.hp=24
  b.drop(b.player.x,b.player.y,'health')
  tick(r,24)
  assert.equal(b.player.hp,58)
  b.win()
  assert.equal(r.points,500)
  assert.equal(r.trophies.has('SQUEAKY CLEAN'),true)
  assert.equal(r.trophies.has('FIVE-SECOND RULE'),true)
  r.page('result')
  press(r,'down');press(r,'down');press(r,'accept')
  assert.equal(r.screen,'awards')
  press(r,'accept')
  assert.equal(r.screen,'result')
  assert.equal(r.cursor,2)
  assert.equal(r.points,500)
})
