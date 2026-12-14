import {approach, sign, clamp, BACK,FRONT} from './stages.js'
const {abs,hypot,min,max}=Math
const stateTime=(e)=>e.hp/e.max<.46?.83:1
function face(e,p){e.dir=sign(p.x-e.x)}
function chase(e,p,dt,speed=e.speed){
  face(e,p)
  const x=p.x-e.x,y=p.y-e.y
  const step=dt*speed
  const length=max(1,hypot(x,y))
  if(length>46){
    e.x+=x/length*step
    e.y+=y/length*step
    e.step+=step*.072
    e.moving=true
  } else e.y=approach(e.y,p.y,step*.73)
}

function summon(b,e,type,count){
  count=min(count,4-b.mobs.filter(a=>!a.dead&&!a.boss).length)
  if(count<=0)return
  for(let n=0;n<count;n++){
    const a=b.spawn(type,clamp(e.x+e.dir*53+n*18,44,575),clamp(e.y-23+n*22,202,318),'minion'+e.turns+'-'+n)
    a.summon=true
    a.points=0
    a.vz=187
    a.vx=e.dir*(107+n*50)
    b.enter(a,'hit',.46)
  }
}
function slam(b,e,p){
  e.tx=clamp(e.x+e.dir*36,36,602);e.ty=e.y
  e.radius=e.kind==='hoarder'?105:118
  b.enter(e,'lift',.82*stateTime(e))
  b.sound('warn')
}
function startRush(b,e,p){
  if(abs(p.x-e.x)<85)e.dir=sign(320-e.x)
  e.ty=clamp(p.y,BACK+2,FRONT-2)
  b.enter(e,'aim',.84*stateTime(e))
  b.sound('warn')
}

export function bossBrain(b,e,dt){
  const p=b.player, s=e.state, expired=e.wait<=0
  const hoard=e.kind==='hoarder',ball=e.kind==='swine'
  if(ball&&s!=='split'&&s!=='weak')e.angle+=e.dir*dt*(s==='rush'?e.speedX/70:s==='bounce'?2.14:s==='walk'?(e.x<320?-1:1)*e.dir*.8:.18)
  if(s==='intro'||s==='weak'||s==='recover'){
    if(expired){
      b.enter(e,'walk',e.turns?1.12*stateTime(e):1.25)
      if(ball&&s==='intro'){b.tip=b.room.tip;b.tipTime=4}
    }
    return
  }
  if(s==='walk'){
    const dx=abs(p.x-e.x)
    if(ball){
      face(e,p)
      e.y=approach(e.y,p.y,dt*84)
      e.x=approach(e.x,e.x<320?70:570,dt*56)
    }else chase(e,p,dt,e.speed/stateTime(e))
    if(!expired&&!(dx<88&&abs(p.y-e.y)<36&&e.time>.42))return
    e.turns++
    if(hoard){
      if(e.turns%3===1){
        b.enter(e,'gasp',.65)
        b.sound('warn')
      } else if(e.turns%3===2)slam(b,e,p)
      else{
        b.enter(e,'heave',.77)
        e.tx=p.x;e.ty=p.y
        b.sound('warn')
      }
    }else if(ball||e.turns%3!==2)startRush(b,e,p)
    else slam(b,e,p)
    return
  }
  if(s==='lift'){
    if(expired){
      b.enter(e,'slam',.49)
      b.shake=7
      b.effect('ring',e.tx,e.ty,.43,{size:e.radius})
      b.burst(e.tx,e.ty,19,'rock')
      b.sound('crash')
      if(hypot(p.x-e.tx,(p.y-e.ty)*1.5)<e.radius&&p.z<28)b.hurt(e,e.damage,sign(p.x-e.tx),207)
    }
  } else if(s==='slam'&&expired){
    b.enter(e,'recover',.63)
  } else if(s==='gasp'&&expired){
    b.enter(e,'spew',1.46*stateTime(e))
    if(e.turns===1){b.tip=b.room.tip;b.tipTime=2.9}
  } else if(s==='spew'&&expired){
    summon(b,e,'s',e.hp<e.max*.46?4:3)
    b.sound('slime')
    b.enter(e,'recover',.55)
  } else if(s==='heave'&&expired){
    for(const shift of [-95,0,95])b.launch(e.x+e.dir*35,e.y,clamp(e.tx+shift,35,605),clamp(e.ty+shift*.18,BACK,FRONT),.77,'trash',false,132)
    b.enter(e,'recover',.96)
    b.sound('throw')
  } else if(s==='aim'){
    e.y=approach(e.y,e.ty,dt*191)
    if(expired){
      b.enter(e,'rush',1.67)
      e.speedX=(ball?327:365)/stateTime(e)
      b.shake=2;b.sound('rush')
    }
  }else if(s==='rush'){
    e.x+=e.dir*e.speedX*dt
    e.step+=dt*12
    if(!e.marked&&abs(p.x-e.x)<(ball?66:57)&&abs(p.y-e.y)<(ball?33:26)&&p.z<(ball?100:61)){
      e.marked=b.hurt(e,e.damage,e.dir,244)
    }
    if(ball&&b.ramp&&b.ramp.cool<=0&&e.dir*(b.ramp.x-320)>0&&abs(e.y-b.ramp.y)<31&&abs(e.x-b.ramp.x)<65){
      b.stagger(e)
      b.boom(e.x,e.y-23,.76)
      b.ramp.cool=3.12
      b.ramp.x=b.ramp.x>320?84:556
      b.ramp.y=b.ramp.y>260?214:305
      e.hp=max(1,e.hp-240)
      return
    }
    const limit=e.size*.36+2
    if(expired||(e.dir>0?e.x>640-limit:e.x<limit)){
      b.shake=6;b.sound('crash')
      b.burst(e.x+e.dir*33,e.y-31,21,'rock')
      e.dir*=-1
      if(ball){
        // Every third missed charge leaves the ball jammed briefly. Players
        // who missed the trap can still attack, without the exposed multiplier.
        const jam=e.turns%3===0
        b.enter(e,jam?'recover':'bounce',jam?2.65:.72)
        if(jam)summon(b,e,'p',1)
        if(e.turns===1){b.tip=b.room.tip;b.tipTime=4.2}
      }else{
        b.enter(e,'flex',1.47*stateTime(e))
        if(e.turns===1){b.tip=b.room.tip;b.tipTime=3.1}
        if(e.turns%4===0)summon(b,e,'t',1)
      }
    }
  }else if(s==='bounce'){
    e.x+=e.dir*151*dt
    e.y=approach(e.y,260,dt*34)
    if(expired)b.enter(e,'walk',.96)
  }else if(s==='flex'&&expired){
    b.enter(e,'recover',.41)
  }else if(s==='split'&&expired){
    e.dead=true;e.time=0
    b.points(e.id,e.points,e.x,e.y-105)
    b.boom(e.x,e.y-56,1.38)
    for(let i=0;i<7;i++){
      const a=b.spawn(i%3===0?'P':'p',clamp(e.x+(i-3)*45,40,600),204+17*i,'pack'+i)
      a.vx=(i-3)*100;a.vz=163+i*22
      b.enter(a,'hit',.85)
    }
    b.cracking=false
    b.tip='Kill the Tusklings. They’re blocking the stairs!'
    b.tipTime=4
  }
}
