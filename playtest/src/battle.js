import { enemies, lanes, clamp, approach, sign, generator, W, FRONT, BACK } from './stages.js'
import {bossBrain} from './bosses.js'
import {catPose,flyingKick,strikePoint,shotHeight} from './motion.js'

const {abs,max,min,round}=Math
const behind=(a,b)=> (b.x-a.x)*a.dir
const striped=(a,b,d)=>abs(a.y-b.y)<d
const inside=(a,b,r)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.5)<=r
export const bombRadius=100
export const inBlast=(p,x,y)=>p.z<34&&inside(p,{x,y},bombRadius)
function bombTarget(p,time){
  // Sweep out and back. A quick tap clears Carl's feet in open space.
  const far=min(340,p.dir>0?W-17-p.x:p.x-17),near=min(135,far)
  const charge=1-abs((time/.9)%2-1)
  const reach=near+(far-near)*charge
  return {tx:p.x+p.dir*reach,ty:p.y}
}
const widthOf=e=>e.boss?e.size*.27:e.kind==='crate'?19:e.kind==='s'?15:e.size*.22
export const magicMissile={duration:10,interval:.4,speed:480,power:16,chance:.035}
export const moves={
  jab:   {span:.225,connect:.078, end:.16, reach:55,band:23,power:16,step:9},
  cross: {span:.245,connect:.09,  end:.18, reach:61,band:25,power:19,step:14},
  upper: {span:.39, connect:.125, end:.27, reach:66,band:32,power:34,step:22,launch:296},
  kick:  {span:.365,connect:.113, end:.238,reach:74,band:27,power:24,step:32,launch:164},
  fly:   {span:.72, connect:.035, end:.68, reach:56,band:30,power:33,step:0, launch:280},
  toss:  {span:.36, connect:.128, end:.21, reach:0,band:0,power:0,step:0}
}
export const blank=()=>({x:0,y:0,pressed:new Set(),released:new Set()})

export class Battle {
  constructor(run,stage,index,room,{hp=120,bombs=3,magic=null,base=0,retry=false}={}){
    this.run=run
    this.stage=stage
    this.index=index
    this.room=room
    this.id=stage+'/'+index+'/'
    const seed=123+stage*1069+index*41
    this.random=generator(seed)
    // Loot rolls must not change wave placement, attack timing or hazards.
    this.lootRoll=generator(seed+7)
    this.magicDropped=false
    this.clock=0
    this.wall=0
    this.gate=room.boss||room.chase?0:index?365:185
    this.travel=false
    this.exit=0
    this.scroll=0
    this.base=base
    this.player={x:room.chase?230:115,y:264,z:0,vz:0,dir:1,hp,bombs,inv:0,stun:0,vx:0,step:0,walk:false,
      move:null,combo:0,chain:0,aim:null,jumpBuf:0,attackBuf:0,air:false,ko:0}
    this.cat={x:this.player.x-63,y:248,z:0,dir:1,step:0,walk:false,still:0,path:[],trail:1,reverse:0,magic}
    this.mobs=[]
    this.queue=[]
    this.wave=-1
    this.timer=room.boss?1.1:.55
    this.won=false
    this.end=false
    this.shots=[]
    this.fx=[]
    this.boxes=[]
    this.loot=[]
    this.traps=[]
    this.sparks=[]
    this.pause=0
    this.shake=0
    this.flash=0
    this.hits=0
    this.best=0
    this.hitTime=0
    this.speech=0
    this.banter=''
    this.spoke=retry
    this.elim=0
    this.unhurt=true
    this.cue=0
    this.banner=retry?.55:room.boss?1.95:1.32
    this.tip=retry?room.tip:''
    this.tipTime=this.tip?5:0
    this.hazardClock=3
    this.active=0
    this.spawnClock=.1
    this.nextStrike=0
    this.chaseGap=0
    this.chaseDist=0
    this.chaseNext=1.8
    this.chaseCount=0
    this.cracking=false
    if(room.boss){
      this.boss=this.spawn(room.boss,490,255,'boss')
      this.boss.state='intro'
      this.boss.wait=this.banner
      this.boss.turns=0
      this.boss.hits=0
      this.boss.phase=0
      if(room.boss==='swine')this.ramp={x:84,y:214,cool:0}
    } else if(!room.chase){
      this.boxes.push({x:343,y:307,kind:'crate',item:bombs<3?'bomb':'health',id:'box0'})
      this.boxes.push({x:555+this.gate,y:216,kind:'crate',item:index%2?'health':'bomb',id:'box1'})
    }
  }
  rnd(a,b){return a+this.random()*(b-a)}
  sound(key){this.run.sound(key)}
  points(id,value,x,y){
    if(this.run.award(this.id+id,value)) this.effect('value',x,y,.54,{text:'+'+value})
  }
  effect(type,x,y,duration,extra={}){
    this.fx.push({type,x,y,time:duration,life:duration,...extra})
  }
  burst(x,y,n,color='gold',dir=0){
    for(let i=0;i<n;i++) this.sparks.push({x,y,vx:Math.random()*190-95+dir*58,vy:-Math.random()*151-12,
      color,size:Math.floor(Math.random()*3+1),t:Math.random()*.25+.12})
  }
  boom(x,y,scale=1){
    this.sound('blast')
    this.effect('blast',x,y,.34,{scale})
    this.burst(x,y,20,'fire')
    this.shake=max(this.shake,5*scale)
    this.flash=.055
  }
  say(line,time=3.15){
    this.banter=line
    this.speech=time
    this.sound('cat')
  }
  react(id,line){
    if(!this.stage||this.room.boss||this.room.chase||this.won||this.travel||this.spokeReaction)return
    if(this.run.remarks.has(id)||this.tipTime>0||this.speech>-4)return
    if((this.room.lesson||this.room.hazard)&&this.clock<7)return
    this.run.remarks.add(id)
    this.spokeReaction=true
    this.say(line)
  }
  spawn(type,x,y,key){
    const kind=type.toLowerCase(), elite=kind!==type, stats=enemies[kind]
    const hp=round(stats.hp*(elite?1.45:1)),boss=!!stats.boss
    const e={...stats,kind,id:key,x,y,hp,max:hp,boss,elite,dir:sign(this.player.x-x),
      size:stats.size*(elite?1.12:1),speed:stats.speed*(elite?1.13:1),
      state:'walk',time:0,step:0,wait:0,cool:this.rnd(.3,.95),flash:0,moving:false,
      vx:0,vz:0,z:0,down:0,stagger:0,angle:0,dead:false,marked:false,
      orbit:this.random()>.5?1:-1,personality:this.rnd(.86,1.14),ticks:0}
    this.mobs.push(e)
    return e
  }
  enter(e,state,wait){
    e.state=state
    e.time=0
    e.wait=wait
    e.marked=false
    e.moving=false
  }
  award(name){this.run.achievement(name)}
  // All game durations use seconds. Hit stop pauses combat but not wall-clock FX.
  tick(dt,input){
    const p=this.player
    this.wall+=dt
    this.shake=max(0,this.shake-dt*26)
    this.flash=max(0,this.flash-dt)
    this.fx=this.fx.filter(f=>(f.time-=dt)>0)
    this.sparks=this.sparks.filter(f=>{
      f.x+=f.vx*dt; f.y+=f.vy*dt; f.vy+=570*dt
      return (f.t-=dt)>0
    })
    if(this.exit>0){
      this.exit+=dt
      if(this.exit>=.21)this.end=true
      return
    }
    if(input.pressed.has('jump'))p.jumpBuf=.19
    // Keep both edges through hit stop, including taps between simulation ticks.
    if(input.pressed.has('special')&&!this.room.chase&&!this.cracking&&!this.knockout&&this.boss?.state!=='intro'){
      p.aim={time:0,buffer:.22,released:false}
    }
    if(p.aim){
      if(input.released?.has('special'))p.aim.released=true
      else if(!input.special&&!p.aim.released)p.aim=null
    }
    if(input.pressed.has('attack'))p.attackBuf=.14
    if(this.pause>0){this.pause-=dt;return}
    this.clock+=dt
    if(this.knockout){
      p.ko+=dt
      p.x=clamp(p.x+p.vx*dt,26,614)
      p.vx*=.9
      p.z=max(0,p.z+(p.vz-=920*dt)*dt)
      if(p.ko>.88)this.run.lost()
      return
    }
    this.banner-=dt
    this.speech-=dt
    this.tipTime-=dt
    this.hitTime-=dt
    if(this.hitTime<=0)this.hits=0
    if(this.room.talk && !this.spoke && this.clock>2.1){
      this.say(this.room.talk);this.spoke=true
    }
    this.playerStep(dt,input)
    this.follow(dt)
    if(this.room.chase)this.chase(dt)
    else {
      this.updateMobs(dt)
      this.projectiles(dt)
      this.environment(dt)
      this.progress(dt)
      if(this.activeMagic)this.cast(dt)
    }
    if(p.hp>0)this.pickups(dt)
    if(p.hp<=0&&!this.knockout){
      this.exit=0;this.end=false
      this.knockout=true
      p.vz=163
      p.vx=-p.dir*154
      this.sound('ko')
    }
  }
  get runSpeed(){
    return (this.stage===3?211:183)+clamp(this.clock-1.4,0,this.room.chase)*1.6
  }
  playerStep(dt,i){
    const p=this.player
    p.inv=max(0,p.inv-dt);p.stun=max(0,p.stun-dt)
    p.vx=approach(p.vx,0,730*dt)
    p.x+=p.vx*dt
    p.jumpBuf-=dt;p.attackBuf-=dt
    if(p.aim?.released&&(p.aim.buffer-=dt)<=0)p.aim=null
    p.chain-=dt
    if(p.chain<=0)p.combo=0
    const sprint=!!this.room.chase
    const dx=sprint&&this.won?1:i.x,dy=sprint&&this.won?0:i.y,norm=dx&&dy?.78:1
    if(!p.stun){
      if(!p.move&&dx)p.dir=dx
      if(sprint)p.dir=1
      if(p.jumpBuf>0 && !p.air && (!p.move||p.move.t>=p.move.end)){
        p.aim=null
        p.jumpBuf=0;p.air=true;p.vz=404;p.move=null;p.canFly=true
        if(dx&&!sprint)p.dir=dx
        this.effect('dust',p.x,p.y,.2)
        this.sound('jump')
      }
      if(p.aim&&p.bombs&&!p.air&&p.move&&p.move.kind!=='toss'&&p.move.t>=p.move.end){
        p.move=null
        if(dx)p.dir=dx
      }
      if(!p.move&&!this.cracking&&this.boss?.state!=='intro'){
        if(p.aim&&!p.air)this.readyBomb()
        if(!p.move&&(!p.aim||p.air)&&(p.attackBuf>0||i.attack)){
          p.attackBuf=0
          if(p.air){
            if(p.canFly){this.attack('fly');p.canFly=false}
          } else if(sprint||dx) this.attack('kick')
          else {
            // Face a nearby attacker when punching from neutral.
            const target=this.nearTarget()
            if(target)p.dir=sign(target.x-p.x)
            this.attack(['jab','cross','upper'][p.combo])
            p.combo=(p.combo+1)%3;p.chain=.68
          }
        }
      }
      const move=p.move
      if(move){
        move.t+=dt
        if(move.t<move.connect+.02)p.x+=move.step*p.dir*dt/(move.connect+.02)
        if(move.t>=move.connect&&move.t<=move.end){
          if(move.kind==='toss'){
            if(move.target)this.throwBomb(move.target)
            move.target=null
          } else if(move.kind!=='fly')this.strike(move)
        }
        if(move.t>=move.span)p.move=null
      }
      const factor=sprint||!p.move?1:p.air?.93:p.move.kind==='kick'?.48:.35
      const speed=sprint?168:218
      const vx=dx*speed*factor*norm
      const vy=dy*(sprint?191:139)*factor*norm
      const lastX=p.x
      p.x+=vx*dt
      p.y+=vy*dt
      p.walk=!!(dx||dy||sprint)
      if(p.walk&&!p.air&&!p.move){
        const old=p.step
        const ground=sprint?this.runSpeed+(clamp(p.x,108,this.won?612:413)-lastX)/dt:vx
        p.step+=dt*(sprint?clamp(Math.hypot(ground,vy*.46)/12.6,9,21):Math.hypot(vx,vy)/12.6)
        if((old>>2)!==(p.step>>2)){
          this.effect('dust',p.x-p.dir*13,p.y,.19)
          this.sound('foot')
        }
      }
    } else p.walk=false
    if(p.air){
      p.vz-=1110*dt
      p.z=max(0,p.z+p.vz*dt)
      if(!p.z){
        p.air=false
        p.move=null
        this.effect('dust',p.x,p.y,.23)
        this.sound('land')
      }
    }
    p.x=clamp(p.x,sprint?108:28,sprint&&!this.won?413:612)
    p.y=clamp(p.y,BACK,FRONT)
    const m=p.move
    if(m?.kind==='fly'&&m.t>=m.connect&&m.t<=m.end&&(p.vz>0||p.z>=20))this.strike(m)
    if(p.x>247&&this.scroll<this.gate&&!this.room.chase){
      this.pan(min(this.gate-this.scroll,p.x-247,dt*300))
    }
    if(p.aim&&!p.aim.released&&p.bombs&&!p.stun&&!p.move&&!p.air){
      p.aim.time+=dt
      p.aim.target=bombTarget(p,p.aim.time)
    }
  }
  follow(dt){
    const p=this.player,c=this.cat
    c.path.push([p.x,p.y,p.z,p.dir])
    if(c.path.length>13)c.path.shift()
    const [x,y,z,dir]=c.path[0]
    // Follow the trail, not Carl's facing. A quick jab behind him shouldn't
    // send Donut galloping through his legs. A real reversal should.
    const travel=x+this.scroll
    const dx=travel-(c.lastX??travel)
    c.lastX=travel
    c.reverse=max(0,c.reverse-dx*c.trail)
    if(c.reverse>24){c.trail*=-1;c.reverse=0}
    const sprint=!!this.room.chase
    const safe=136+this.chaseGap
    const tx=sprint?max(p.x-65,safe):clamp(x-c.trail*54,23,617)
    const alongside=sprint?clamp((safe+65-p.x)/50,0,1):0
    const ty=clamp(y+clamp((281-y)*.67,-16,13)*(sprint?.35:1)+(p.y>260?-1:1)*alongside*34,BACK-4,FRONT+6)
    const dist=Math.hypot(tx-c.x,ty-c.y)
    const step=min(327,dist*9)*dt
    c.walk=dist>(c.walk?2:11)||sprint
    // In a chase Donut is half a stride behind. Clear a rising gate even
    // when Carl changed lanes at the last second or took a hit himself.
    let hop=z*.78
    if(sprint)for(const o of this.traps){
      const d=abs(o.x-c.x)
      if(!o.dead&&d<79&&abs(o.y-c.y)<31)
        hop=max(hop,56*(1-(d/79)**2))
    }
    const previous=c.z
    c.z=approach(c.z,hop,340*dt)
    c.vz=(c.z-previous)/dt
    if(c.walk){
      if(abs(tx-c.x)>6)c.dir=sign(tx-c.x)
      c.x+=(tx-c.x)*step/max(1,dist)
      c.y+=(ty-c.y)*step/max(1,dist)
      c.step+=max(sprint?this.runSpeed/19:0,step/dt/21)*dt
      c.still=0
    } else if((c.still+=dt)>.17)c.dir=dir
    if(sprint)c.dir=1
    c.x=clamp(c.x,20,620)
  }
  pan(delta){
    this.scroll+=delta
    this.player.x-=delta
    if(this.player.move?.target)this.player.move.target.tx-=delta
    this.cat.x-=delta
    for(const a of this.cat.path)a[0]-=delta
    for(const group of [this.boxes,this.fx,this.sparks,this.mobs,this.shots,this.traps,this.loot]){
      for(const o of group){o.x-=delta;if(o.tx!==undefined)o.tx-=delta;if(o.from!==undefined)o.from-=delta}
    }
  }
  nearTarget(){
    const p=this.player
    let best=null,score=100
    for(const e of this.mobs){
      if(e.dead||!striped(p,e,24))continue
      const d=abs(p.x-e.x)-widthOf(e)+(behind(p,e)<0?26:0)
      if(d<score&&d<58){best=e;score=d}
    }
    return best
  }
  attack(kind){
    const p=this.player
    const m=p.move={kind,...moves[kind],t:0,hit:new Set()}
    if(kind==='fly')m.high=this.boss?.kind==='hoarder'&&['gasp','spew'].includes(this.boss.state)
    else if(kind!=='toss'){
      // A low obstacle or Scatterer gets a shin-height kick without a new
      // input. Aim at the first target along Carl's path through the crowd.
      let nearest=m.reach+m.step+12
      for(const e of [...this.mobs,...this.boxes,...this.traps]){
        if(e.dead||!e.kind||!striped(p,e,m.band))continue
        const dx=behind(p,e)
        if(dx < -8||dx>=nearest)continue
        nearest=dx
        m.low=e.kind==='crate'||e.kind==='s'&&e.z<14
        const height=e.size*.84+e.z+clamp(p.y-e.y,-7,7)
        m.pitch=m.low?0:kind==='kick'?clamp((60-height)/56,0,.28):clamp(((kind==='jab'?66:62)-height)/35,0,.43)
      }
    }
    this.sound(kind==='toss'?'throw':'swing')
  }
  readyBomb(){
    const p=this.player
    if(!p.bombs){
      this.sound('empty')
      this.tip=this.boss?'Out of bombs? Try feet.':'Out of bombs? Try crates.'
      this.tipTime=1.3
    }else if(p.aim.released){
      // Commit the last visible marker, even if the player turns on release.
      const target=p.aim.target??bombTarget(p,0)
      p.dir=sign(target.tx-p.x)
      this.attack('toss')
      p.move.target=target
    }else return
    p.aim=null
  }
  throwBomb({tx,ty}){
    const p=this.player
    p.bombs--
    this.launch(p.x+p.dir*25,p.y,tx,ty,.45,'bomb',true)
  }
  launch(x,y,tx,ty,span,type,friend=false,height=73){
    this.shots.push({x,y,from:x,fromY:y,tx,ty,span,type,friend,height,time:0,z:height})
  }
  strike(m){
    const p=this.player
    const foot=m.kind==='fly'?flyingKick(p):null
    const reach=foot?foot.reach+5:m.reach
    const inRange=e=>striped(p,e,m.band+(e.boss?11:0))&&behind(p,e)>-widthOf(e)-6&&behind(p,e)<reach+widthOf(e)
    const contact=e=>{
      if(!inRange(e))return false
      if(!foot)return true
      const h=foot.height+clamp(e.y-p.y,-10,10)-(e.z||0)
      return h>=-3&&h<=(e.size||37)+2
    }
    for(const box of this.boxes)if(!box.dead&&contact(box))this.breakBox(box)
    if(this.room.chase){
      for(const t of this.traps)if(t.box&&!t.dead&&contact(t))this.breakBox(t)
      return
    }
    let total=0
    for(const e of this.mobs){
      if(e.dead||m.hit.has(e)||!contact(e)||e.z>p.z+70||e.state==='split'||e.state==='intro')continue
      const mouth=e.kind==='hoarder'&&e.state==='spew'&&foot
      if(mouth&&p.vz>0&&foot.height<106)continue
      m.hit.add(e)
      const weak=(mouth&&foot.height>=106)||
        (e.kind==='juicer'&&e.state==='flex')
      if(weak)this.stagger(e)
      const point=foot||strikePoint(m)
      this.hit(e,m.power,p.dir,m.launch||0,m.kind,{x:p.x+p.dir*point.reach,y:p.y-point.height})
      total++
    }
    if(total){
      this.pause=max(this.pause,m.launch?.049:.024)
      this.shake=max(this.shake,m.launch?3:1.5)
      if(total>=3)this.award('GROUP THERAPY')
    }
  }
  stagger(e){
    this.tipTime=0
    this.enter(e,'weak',3.1)
    e.vx=0
    this.sound('break')
    this.burst(e.x,e.y-e.size*.55,22,'gold')
    this.effect('shout',e.x,e.y-e.size,.79,{text:'EXPOSED!'})
    this.award('READ THE ROOM')
    this.shake=5
  }
  hit(e,dmg,dir,launch,kind,point=null){
    if(e.dead||e.state==='intro'||e.state==='split')return
    const weak=e.state==='weak'
    const armored=e.boss||((e.elite||e.kind==='e')&&e.state==='wind'&&!launch)
    const amount=round(dmg*(weak?2.65:1))
    e.hp=max(0,e.hp-amount)
    e.flash=.095
    if(kind!=='bowl'){
      this.hits++
      this.hitTime=1.44
      this.best=max(this.best,this.hits)
      this.run.maxCombo=max(this.run.maxCombo,this.hits)
      if(this.hits>=12)this.award('UNPAID OVERTIME')
      if(this.hits===18)this.react('combo','That had better make the recap.')
    }
    const w=widthOf(e)
    const px=point?clamp(point.x,e.x-w,e.x+w):e.x-dir*w
    const py=point?clamp(point.y,e.y-e.z-e.size+4,e.y-e.z-5):e.y-e.z-min(e.size*.72,46)
    this.effect('impact',px,py,.155,{dir,big:!!launch||weak,magic:kind==='missile'})
    this.burst(px,py,launch?9:4,kind==='missile'?'magic':'red',dir)
    this.sound(launch||weak?'smack':'hit')
    if(e.hp===0){
      if(e.kind==='swine'){
        this.split(e)
      }else this.kill(e,dir,kind)
      return
    }
    if(!armored){
      e.vx=dir*(launch||83)
      e.vz=launch?155:0
      this.enter(e,'hit',launch?.45:.295)
      e.bowl=launch>=260
      e.bowled=new Set()
    } else if(e.boss&&e.state==='walk')e.vx=dir*40
  }
  kill(e,dir,kind){
    e.dead=true
    e.time=0
    e.vx=dir*(e.boss?0:235)
    e.vz=e.boss?0:161
    this.elim++
    this.points(e.id,e.points,e.x,e.y-e.size)
    if(!e.boss&&!e.summon){
      if(this.elim%8===0)this.drop(e.x,e.y,'health')
      else if(this.elim%5===0)this.drop(e.x,e.y,'bomb')
      // Leave at least one wave for Donut to fight after the drop.
      else if(this.stage&&!this.magicDropped&&this.wave<this.room.waves.length-1&&this.lootRoll()<magicMissile.chance){
        this.magicDropped=true
        this.drop(e.x,e.y,'magic')
      }
    }
    if(kind==='trap')this.award('WORKPLACE INCIDENT')
    if(kind==='fly')this.award('EXPRESS DELIVERY')
    if(e.boss){
      this.shake=7;this.pause=.12;this.sound('break')
      for(const a of this.mobs)if(!a.dead){a.dead=true;a.time=0;a.vz=124;a.vx=180*a.dir}
      this.shots=[];this.traps=[]
      if(e.kind==='hoarder'){this.run.quiet=true;this.speech=0;this.tipTime=0;this.hits=0}
    }
  }
  split(e){
    this.cracking=true
    this.player.aim=null
    if(this.player.move?.kind==='toss')this.player.move=null
    this.enter(e,'split',1.05)
    e.z=e.vx=e.vz=0
    this.boom(e.x,e.y-70,1.35)
    this.pause=.09
    this.ramp=null
    this.shots=[];this.traps=[]
  }
  hurt(src,amount,dir,strength=144){
    const p=this.player
    if(p.inv>0||this.won||this.knockout||p.hp<=0||this.cracking)return false
    this.unhurt=false
    p.hp=max(0,p.hp-amount)
    if(p.hp>0&&p.hp<=29)this.react('hurt','Carl? I don’t want to be alone.')
    p.inv=1.06;p.stun=.235;p.vx=dir*strength
    p.move=null;p.aim=null;p.combo=0
    if(p.air)p.vz=min(p.vz,28)
    this.shake=4.3;this.pause=.044;this.hitTime=0
    this.effect('hurt',p.x-dir*12,p.y-p.z-45,.19)
    this.burst(p.x,p.y-p.z-45,7,'red',dir)
    this.sound('hurt')
    return true
  }

  updateMobs(dt){
    const p=this.player
    this.nextStrike-=dt
    this.active=this.mobs.filter(e=>!e.dead&&['wind','lunging','swing'].includes(e.state)).length
    for(const e of this.mobs){
      e.time+=dt;e.wait-=dt;e.cool-=dt;e.flash-=dt
      e.moving=false
      if(e.dead){
        e.x+=e.vx*dt;e.vx*=.958
        e.z=max(0,e.z+(e.vz-=650*dt)*dt)
        continue
      }
      if(e.vx){
        e.x+=e.vx*dt
        e.vx=approach(e.vx,0,560*dt)
        if(e.bowl&&abs(e.vx)>97){
          for(const next of this.mobs){
            if(next===e||next.dead||next.boss||e.bowled.has(next)||!inside(e,next,37))continue
            e.bowled.add(next)
            this.hit(next,19,sign(e.vx),138,'bowl')
            this.award('GOBLIN BOWLING')
            this.react('bowl','Oh, do use that one again.')
          }
        }
      }
      if(e.vz||e.z>0){
        e.z=max(0,e.z+(e.vz-=752*dt)*dt)
        if(!e.z)e.vz=0
      }
      if(e.boss)bossBrain(this,e,dt)
      else if(e.state==='hit'){
        if(e.wait<=0){this.enter(e,'walk',0);e.cool=.14;e.bowl=false}
      }else this.ai(e,p,dt)
      if(e.x>19&&e.x<W-19)e.inside=true
      if(!e.inside&&e.x<-58)e.x=-58
      if(e.inside){
        const margin=e.boss?max(44,e.size*.36):19
        e.x=clamp(e.x,margin,W-margin)
      }
      e.y=clamp(e.y,BACK,FRONT)
    }
    // Soft separation keeps the fighters in readable lanes even during a rush.
    const living=this.mobs.filter(e=>!e.dead)
    for(let i=0;i<living.length;i++){
      const a=living[i]
      if(a.state==='split')continue
      if(a.state==='walk'&&a.inside){
        const minX=widthOf(a)+11
        if(abs(a.y-p.y)<16&&abs(p.x-a.x)<minX&&p.z<20){
          a.x=approach(a.x,clamp(p.x+sign(a.x-p.x)*minX,19,621),dt*102)
        }
      }
      for(let j=i+1;j<living.length;j++){
        const b=living[j],x=a.x-b.x,y=a.y-b.y
        const d=Math.hypot(x,y*1.44),minD=widthOf(a)+widthOf(b)+8
        if(d>=minD||!a.inside||!b.inside)continue
        const push=(minD-d)*dt*4.2
        for(const e of [a,b]){
          if(e.state!=='walk'||e.boss)continue
          const adj=e===a?1:-1
          e.x=clamp(e.x+push*sign(x)*adj,19,621)
          e.y=clamp(e.y+push*sign(y)*adj,BACK,FRONT)
        }
      }
    }
    this.mobs=this.mobs.filter(e=>!e.dead||e.time<(e.boss?1.17:.52))
  }
  ai(e,p,dt){
    const d=abs(e.x-p.x),dy=p.y-e.y
    const k=e.kind,range=k==='b'||k==='l'||k==='v'
    const leap=k==='t'||k==='s'||k==='p'
    if(e.state==='walk'){
      e.dir=sign(p.x-e.x)
      const speed=e.speed*e.personality*(e.elite?1.12:1)
      const pad=range?0:7
      const chase=!e.inside||d>e.reach-pad
      const crowded=this.active>=(this.stage<2?2:3)
      let move=chase?e.dir:0
      if(range&&d<94&&e.x>68&&e.x<572)move=-e.dir
      if(!e.inside)move=e.dir
      const step=speed*dt
      const y0=e.y
      if(abs(dy)>7)e.y=approach(e.y,p.y,step*.81)
      e.x+=move*step
      e.moving=!!move||y0!==e.y
      if(e.moving)e.step+=step*.103
      if(!crowded&&e.inside&&this.nextStrike<=0&&e.cool<=0&&abs(dy)<(k==='b'?54:16)&&d<e.reach+6&&p.hp>0){
        this.enter(e,'wind',e.wind*(e.elite?.85:1))
        e.tx=p.x;e.ty=p.y;e.ticks++
        this.active++
        this.nextStrike=.14
      }
    } else if(e.state==='wind'&&e.wait<=0){
      if(k==='b'||k==='l'){
        const height=k==='l'?47:53
        this.launch(e.x+e.dir*(k==='l'?37:16),e.y,e.tx,e.ty,k==='l'?.51:.84,k==='b'?'fuse':'lava',false,height)
        this.sound('throw')
        this.enter(e,'recover',.45)
      }else if(k==='v'){
        this.enter(e,'tongue',.26)
        this.sound('swing')
      }else if(k==='e'){
        this.effect('ring',e.x+e.dir*25,e.y,.33,{size:60})
        this.shake=3
        this.sound('land')
        if(inside(p,{x:e.x+e.dir*25,y:e.y},63)&&p.z<22)this.hurt(e,e.damage,e.dir)
        this.enter(e,'swing',.43)
      }else{
        this.enter(e,'lunging',leap?.26:.17)
        this.sound('swing')
      }
    }else if(e.state==='lunging'||e.state==='tongue'){
      const tongue=e.state==='tongue'
      if(!tongue)e.x+=e.dir*(leap?242:78)*dt
      const reach=tongue?184:k==='s'?31:43
      if(!e.marked&&striped(e,p,18)&&behind(e,p)>-13&&behind(e,p)<reach&&p.z<(k==='s'?22:41)){
        e.marked=this.hurt(e,e.damage,e.dir*(tongue?-1:1),tongue?284:145)
      }
      if(e.wait<=0)this.enter(e,'recover',.32)
    }else if((e.state==='swing'||e.state==='recover')&&e.wait<=0){
      this.enter(e,'walk',0)
      e.cool=this.rnd(.4,.87)+(range?.45:0)
    }
  }
  // Save unused time for the next fight during room clears, chases and boss intros.
  get activeMagic(){
    if(this.won||this.room.chase||this.player.hp<=0||this.cracking||this.boss?.state==='intro')return null
    return this.cat.magic
  }
  cast(dt){
    const c=this.cat,magic=c.magic
    if((magic.cool-=dt)<=0){
      const {eyeX,eyeY}=catPose(c,this.clock,this.stage>0,this.speech>0)
      this.shots.push({type:'missile',friend:true,x:eyeX,y:c.y,z:c.y-eyeY,dir:c.dir,time:0})
      magic.cool+=magicMissile.interval
      this.sound('missile')
    }
    if((magic.time-=dt)<=0)c.magic=null
  }
  missileStep(q,dt){
    // Sweep to the first edge crossed, regardless of monster spawn order.
    let target=null,nearest=min(magicMissile.speed*dt,q.dir>0?W-q.x:q.x)
    for(const e of this.mobs){
      if(e.dead||e.state==='intro'||e.state==='split'||!striped(q,e,e.boss?32:22))continue
      if(q.z<e.z-3||q.z>e.z+e.size+3)continue
      const dx=behind(q,e),distance=max(0,dx-widthOf(e))
      if(dx<0||distance>nearest)continue
      target=e
      nearest=distance
    }
    q.x+=q.dir*nearest
    if(target){
      this.hit(target,magicMissile.power,q.dir,0,'missile',{x:q.x,y:q.y-q.z})
      q.dead=true
    }else if(q.x<=0||q.x>=W)q.dead=true
  }
  projectiles(dt){
    for(const q of this.shots){
      q.time+=dt
      if(q.type==='missile'){
        this.missileStep(q,dt)
        continue
      }
      const t=min(1,q.time/q.span)
      q.x=q.from+(q.tx-q.from)*t
      q.y=q.fromY+(q.ty-q.fromY)*t
      q.z=shotHeight(t,q.height,q.type)
      if(t<1)continue
      q.dead=true
      if(q.friend){
        this.boom(q.tx,q.ty-12)
        if(inBlast(this.player,q.tx,q.ty))this.hurt(q,12,sign(this.player.x-q.tx))
        let count=0
        for(const e of this.mobs){
          if(!e.dead&&inside(q,e,bombRadius+widthOf(e))){
            this.hit(e,e.boss?91:82,sign(e.x-q.x),279,'bomb')
            count++
          }
        }
        for(const box of this.boxes)if(!box.dead&&inside(q,box,115))this.breakBox(box)
        if(count>=3){
          this.award('PERCUSSIVE MAINTENANCE')
          this.react('blast','I do like it when you blow stuff up.')
        }
      } else {
        const burning=q.type==='lava'
        if(burning)this.traps.push({x:q.x,y:q.y,t:0,delay:0,duration:2.15,r:35,type:'lava'})
        else this.boom(q.x,q.y-9,.72)
        if(this.player.z<34&&inside(q,this.player,burning?41:60))this.hurt(q,12,sign(this.player.x-q.x))
      }
    }
    this.shots=this.shots.filter(q=>!q.dead)
  }
  environment(dt){
    const h=this.room.hazard,p=this.player
    if(h&&!this.won&&!this.travel&&(this.hazardClock-=dt)<=0){
      this.hazardClock=this.rnd(4.8,6.4)
      const x=clamp(p.x+this.rnd(-25,25),65,570)
      const y=clamp(p.y+this.rnd(-12,12),210,310)
      this.traps.push({x,y,t:0,delay:1.12,duration:1.24,r:52,type:h})
      if(this.stage>1)this.traps.push({x:clamp(x+sign(320-x)*125,63,577),y,t:0,delay:1.42,duration:1,r:41,type:h})
    }
    for(const o of this.traps){
      o.t+=dt
      if(o.t<o.delay)continue
      if(!o.live){
        o.live=true
        this.sound('steam')
      }
      if(inside(o,p,o.r)&&p.z<24)this.hurt(o,9,sign(p.x-o.x))
      if(!o.hit)o.hit=new Set()
      if(o.type!=='lava')for(const e of this.mobs){
        if(e.boss||e.dead||o.hit.has(e)||!inside(o,e,o.r+5))continue
        o.hit.add(e)
        this.hit(e,32,sign(e.x-o.x),120,'trap')
      }
    }
    this.traps=this.traps.filter(o=>o.t<o.delay+o.duration)
    this.boxes=this.boxes.filter(o=>!o.dead&&o.x>-40)
    if(this.ramp)this.ramp.cool-=dt
  }
  breakBox(b){
    b.dead=true
    this.burst(b.x,b.y-12,13,'wood')
    this.effect('impact',b.x-this.player.dir*12,b.y-22,.11)
    this.sound('crate')
    this.drop(b.x,b.y,b.item)
    this.points(b.id,50,b.x,b.y-41)
  }
  drop(x,y,item){
    this.loot.push({item,x:clamp(x,22,620),y:clamp(y,BACK,FRONT),time:0})
  }
  pickups(dt){
    const p=this.player
    this.loot=this.loot.filter(o=>{
      o.time+=dt
      if(o.x<-30)return false
      if(o.time<(this.room.chase?.13:.32)||p.z>34||!inside(o,p,39))return true
      if(o.item==='health'&&p.hp<120){
        if(p.hp<30)this.award('FIVE-SECOND RULE')
        this.react('food','And you won’t let me on the counter.')
        p.hp=min(120,p.hp+34)
      }
      else if(o.item==='bomb'&&p.bombs<3)p.bombs++
      else if(o.item==='magic')this.cat.magic={time:magicMissile.duration,cool:0}
      else return true
      this.sound('pick')
      const magic=o.item==='magic'
      if(magic)this.effect('gain',this.cat.x,this.cat.y-this.cat.z-40,.72,{text:'MAGIC MISSILE!',magic})
      else this.effect('gain',o.x,o.y-25,.72,{text:o.item==='health'?'+ HP':'+ BOMB'})
      this.burst(o.x,o.y-15,7,magic?'magic':'mint')
      return false
    })
  }
  // Let the next part of a corridor scroll into view between groups.
  openPath(){
    this.travel=true
    const distance=this.stage===0?380:490+((this.index+this.stage+this.wave)%4)*59
    this.gate+=distance
    this.boxes.push({x:this.gate-this.scroll+208,y:lanes[(this.wave+this.index+2)%3],
      kind:'crate',item:this.player.hp<61?'health':'bomb',id:'supply'+this.wave})
    this.hazardClock=3
    this.sound('bolt')
  }
  waveStart(){
    const arriving=this.travel
    this.travel=false
    const row=this.room.waves[++this.wave]
    this.queue=Array.from(row,(type,i)=>({
      type,key:this.wave+'-'+i,
      side:(arriving||this.wave===0&&this.index===0)&&i<3?1:(i+this.wave)%3?1:-1,
      y:lanes[(i+this.wave)%3]+this.rnd(-7,7)
    }))
    this.cue=.93
    this.spawnClock=0
  }
  progress(dt){
    const p=this.player
    if(this.won){
      this.timer+=dt
      if(this.room.boss){
        if(this.timer>1.67)this.exit=dt
      } else if(this.scroll>=this.gate-.1&&p.x>578&&this.timer>.37)this.exit=dt
      return
    }
    this.cue-=dt
    if(this.room.boss){
      if(this.boss.dead&&!this.mobs.some(e=>!e.dead))this.win()
      return
    }
    if(this.travel){
      if(this.scroll>=this.gate-118)this.waveStart()
      return
    }
    if(this.queue.length){
      this.spawnClock-=dt
      if(this.spawnClock<=0){
        const q=this.queue.shift()
        this.spawn(q.type,q.side===1?665:-28,q.y,q.key)
        this.spawnClock=this.rnd(.26,.52)
      }
    }else if(!this.mobs.some(e=>!e.dead)){
      this.timer-=dt
      if(this.timer<=0){
        if(this.wave===this.room.waves.length-1)this.win()
        else if(this.wave>=0&&(this.room.advance||[]).includes(this.wave+1))this.openPath()
        else this.waveStart()
      }
    }else this.timer=.67
  }
  win(){
    this.won=true
    this.shots=[];this.traps=[]
    this.timer=0
    if(!this.run.quiet)this.sound('room')
    if(this.unhurt&&this.room.hazard)this.award('SQUEAKY CLEAN')
    if(!this.room.boss&&this.stage===0&&this.index===0)this.award('STILL BREATHING')
  }
  chase(dt){
    const p=this.player
    const step=this.runSpeed*dt
    this.scroll+=step
    for(const group of [this.loot,this.fx,this.sparks])for(const o of group)o.x-=step
    if(this.won){
      if((this.timer+=dt)>(this.finishTime||.74))this.exit=dt
      return
    }
    const t=this.clock-1.4
    if(t<0)return
    const final=this.stage===3,period=this.room.chase
    this.chaseDist=clamp(t/period,0,1)
    this.chaseGap=max(0,this.chaseGap-dt*20)
    if(t>=this.chaseNext && t<period-2.3){
      const n=this.chaseCount++
      const blocked=final?[0,2,1,0,1,2,0,1,2,1,0,2,0,1][n%14]:[1,2,0,2,1,0][n%6]
      const dual=final&&n%4===2
      const box=n%3===1
      for(let lane=0;lane<3;lane++){
        if(dual?lane===blocked:lane!==blocked)continue
        this.traps.push({x:700,y:lanes[lane],r:20,box,kind:'crate',item:'health',t:0,id:'run'+n})
      }
      this.chaseNext+=final?1.45:1.88
    }
    for(const o of this.traps){
      o.x-=step;o.t+=dt
      if(!o.dead&&o.x<95+this.chaseGap){
        o.dead=true
        this.burst(o.x,o.y-20,10,o.box?'wood':'rock',1)
        this.sound('crate')
      }
      if(o.dead||o.passed)continue
      // Once Carl's center has passed a gate, landing behind it is safe.
      if(o.x<p.x-4){o.passed=true;continue}
      if(o.x-p.x<34&&abs(p.y-o.y)<21&&p.z<(o.box?28:42)){
        if(this.hurt(o,final?16:12,-1,202))this.chaseGap+=43
        o.passed=true
      }
    }
    this.traps=this.traps.filter(o=>o.x>-70&&!o.dead)
    if(p.x<119+this.chaseGap&&p.z<44&&this.hurt(null,16,1,311)){
      this.chaseGap=0
      this.shake=6
    }
    if(t>period){
      this.award(final?'NOT TODAY, BACON':'PEDESTRIAN RIGHT OF WAY')
      this.finishTime=2.24
      this.win()
    }
  }
}
