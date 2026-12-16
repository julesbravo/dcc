import {stages,clamp} from './stages.js'
import {scenes} from './story.js'
import {Battle} from './battle.js'
import {announcements} from './awards.js'
import {pursuit} from './motion.js'
const SAVE_KEY='dcc.floorOne.v1'
function read(store){
  let data
  try{data=JSON.parse(store?.getItem(SAVE_KEY))}catch{}
  const num=v=>Number.isSafeInteger(v)&&v>=0?v:0
  return {unlocked:clamp(num(data?.unlocked),0,3),best:num(data?.best),
    records:stages.map((_,i)=>num(data?.records?.[i])),muted:!!data?.muted}
}
export class Run {
  constructor(audio,store){
    this.store=store
    this.data=read(store)
    this.audio=audio
    audio.muted=this.data.muted
    this.saved=!!store
    this.time=0
    this.events=[]
    this.reset()
    this.page('title')
  }
  reset(){
    this.points=0
    this.earned=new Set()
    this.trophies=new Set()
    this.pending=[]
    this.remarks=new Set()
    this.notice=null
    this.maxCombo=0
    this.retries=0
    this.elapsed=0
    this.stageScore=0
    this.bestChanged=false
    this.quiet=false
    this.battle=null
    this.stage=0;this.index=0
    this.single=false
  }
  sound(name){this.audio.play(name)}
  storeNow(){
    try{
      this.store.setItem(SAVE_KEY,JSON.stringify(this.data))
      this.saved=true
    }catch{this.saved=false}
  }
  page(screen,cursor=0){
    this.screen=screen;this.pageTime=0;this.cursor=cursor
    this.events.push({screen,cursor})
  }
  title(){
    this.audio.hush?.()
    this.reset()
    this.page('title')
  }
  award(id,points){
    if(!points||this.earned.has(id))return false
    this.earned.add(id)
    this.points+=points
    return true
  }
  achievement(name){
    if(this.trophies.has(name)||this.quiet)return
    this.trophies.add(name)
    this.award('ach/'+name,250)
    this.pending.push(name)
  }
  updateNotices(dt){
    const b=this.battle
    if(this.quiet){
      this.notice=null
      this.pending.length=0
      return
    }
    if(b.wall<.21||b.exit||b.knockout)return
    if(this.notice&&(this.notice.time-=dt)<=0)this.notice=null
    if(!this.notice&&this.pending.length&&!(b.boss&&(b.banner>0||b.tipTime>0))){
      const name=this.pending.shift()
      this.notice={name,sub:announcements.get(name),time:2.83}
      this.sound('achievement')
    }
  }
  playScene(name,next){
    this.scene=name;this.shot=0;this.local=0;this.nextScene=next
    this.page('story')
    this.beginShot()
  }
  beginShot(){
    this.beat=scenes[this.scene][this.shot]
    this.local=0
    if(this.shot>0)this.events.push({screen:'story',shot:this.shot})
    const speaker=this.beat[2]
    if(this.beat[1]==='room')this.sound('wind')
    else if(speaker&&this.beat[1]!=='quiet'){
      const voice={'System AI':'ai','Princess Donut':'cat','The Hoarder':'plea','The Juicer':'growl',Mordecai:'guide'}
      this.sound(voice[speaker]||'speak')
    }
    if(this.beat[1]==='magic')this.sound('achievement')
    if(this.beat[1]==='ride')this.sound('rush')
  }
  storyStep(dt,i){
    const asset=this.beat[1]
    this.local+=dt
    if(i.pressed.has('accept')){
      this.audio.hush?.()
      this.nextScene()
      return
    }
    if(asset==='tree'){
      const step=pursuit(this.local).step
      if(step%4===1&&pursuit(this.local-dt).step!==step)this.sound('foot')
    }
    if(asset==='catch'&&this.local>=.83&&this.local-dt<.83)this.sound('cat')
    if(asset==='collapse'&&this.local>=.19&&this.local-dt<.19)this.sound('collapse')
    if(asset==='portal'&&this.local>=.12&&this.local-dt<.12)this.sound('portal')
    if(asset==='room'&&this.local>=1.3&&this.local-dt<1.3)this.sound('cat')
    const next=i.pressed.has('jump')||i.pressed.has('attack')
    if(this.local>=this.beat[0]||(next&&this.local>.19)){
      if(++this.shot===scenes[this.scene].length)this.nextScene()
      else this.beginShot()
    }
  }
  start(stage=0,single=false){
    this.reset()
    this.single=single
    this.sound('start')
    this.startStage(stage)
  }
  startStage(n){
    this.quiet=false
    this.stage=n
    this.index=0
    this.stageScore=this.points
    if(n>this.data.unlocked){
      this.data.unlocked=n
      this.storeNow()
    }
    this.playScene(stages[n].scene,()=>this.fight(0))
  }
  fight(index,opts={}){
    this.index=index
    const room=stages[this.stage].rooms[index]
    this.quiet=false
    this.battle=new Battle(this,this.stage,index,room,opts)
    this.page('play')
    if(room.boss)this.sound('boss')
  }
  lost(){
    this.page('defeat')
  }
  retry(){
    this.retries++
    this.fight(this.index,{retry:true,base:this.battle.base})
  }
  advance(){
    const b=this.battle, st=stages[this.stage],n=this.index+1
    if(n<st.rooms.length){
      const room=st.rooms[n]
      const go=()=>this.fight(n,{base:b.base+b.scroll+503,magic:b.cat.magic,
        hp:Math.min(120,b.player.hp+(room.boss?42:5)),bombs:Math.min(3,b.player.bombs+(room.boss?1:0))})
      if(room.before)this.playScene(room.before,go)
      else go()
      return
    }
    this.points+=1000
    const score=this.points-this.stageScore
    const end=this.stage===stages.length-1
    if(this.single)this.bestChanged=score>this.data.records[this.stage]
    if(end&&!this.single){
      this.bestChanged=this.points>this.data.best
      this.data.best=Math.max(this.data.best,this.points)
    }
    this.data.records[this.stage]=Math.max(this.data.records[this.stage],score)
    this.data.unlocked=Math.max(this.data.unlocked,Math.min(3,this.stage+1))
    this.storeNow()
    this.notice=null;this.pending.length=0
    const summary=()=>{
      this.quiet=false
      this.page(end||this.single?'result':'between')
      this.sound('clear')
    }
    if(this.stage===1)this.playScene('mercy',summary)
    else if(end)this.playScene('finish',summary)
    else if(this.stage===0&&!this.single)this.startStage(1)
    else summary()
  }
  pause(){
    if(this.screen==='story'||this.screen==='play'){
      if(this.screen==='play')this.battle.player.aim=null
      this.prev=this.screen;this.prevTime=this.pageTime
      this.page('pause')
    }
  }
  resume(){this.page(this.prev);this.pageTime=this.prevTime}
  get floorCleared(){return this.screen==='result'&&!this.single}
  menuCount(){
    return ({title:3,select:5,pause:4,result:4,defeat:2,between:1})[this.screen]||0
  }
  menuStep(i){
    const has=k=>i.pressed.has(k)
    const ok=has('accept')||has('attack')||has('jump')
    const leave=has('back')
    const count=this.menuCount()
    const up=has('up')||has('left'),down=has('down')||has('right')
    if(count&&(up||down)){
      this.cursor=(this.cursor+(down?1:count-1))%count
      this.sound('menu')
    }
    const choice=this.cursor
    switch(this.screen){
      case 'title':
        if(has('help')||ok&&choice===2){this.helpFrom='title';this.page('help')}
        else if(ok&&choice===0)this.start()
        else if(ok)this.page('select',this.data.unlocked)
        break
      case 'select':
        if(leave||ok&&choice===4)this.title()
        else if(ok){
          if(choice>this.data.unlocked){this.sound('empty');this.locked=1}
          else this.start(choice,true)
        }
        break
      case 'between':
        if(ok||this.pageTime>4.2)this.startStage(this.stage+1)
        break
      case 'pause':
        if(leave||ok&&choice===0)this.resume()
        else if(ok&&choice===1||has('help')){this.helpFrom='pause';this.page('help')}
        else if(ok&&choice===2){this.awardsFrom='pause';this.page('awards')}
        else if(ok)this.page('confirm',0)
        break
      case 'confirm':
        if(leave)this.page('pause')
        else if(ok)this.title()
        break
      case 'awards':
        if(leave||ok)this.page(this.awardsFrom,2)
        break
      case 'help':
        if(leave||ok||has('help'))this.page(this.helpFrom,this.helpFrom==='pause'?1:2)
        break
      case 'defeat':
        if(ok&&choice===0||has('restart'))this.retry()
        else if(ok||leave)this.title()
        break
      case 'result':
        if(leave||ok&&choice===3)this.title()
        else if(ok&&choice===2){this.awardsFrom='result';this.page('awards')}
        else if(ok&&choice===1)this.page('select',this.data.unlocked)
        else if(ok)this.start(this.single?this.stage:0,this.single)
        break
    }
  }
  step(dt,i){
    this.time+=dt;this.pageTime+=dt
    this.locked=Math.max(0,(this.locked||0)-dt)
    if(i.pressed.has('mute')){
      this.audio.toggle()
      this.data.muted=this.audio.muted
      this.storeNow()
      this.muteTip=1.4
    }
    this.muteTip=Math.max(0,(this.muteTip||0)-dt)
    if(this.screen==='play'||this.screen==='story'){
      if(i.pressed.has('back')||i.pressed.has('help')){
        this.pause()
        if(i.pressed.has('help')){this.helpFrom='pause';this.page('help')}
        return
      }
      this.elapsed+=dt
    }
    if(this.screen==='play'){
      this.battle.tick(dt,i)
      this.updateNotices(dt)
      if(this.battle.end&&this.screen==='play')this.advance()
    }else if(this.screen==='story')this.storyStep(dt,i)
    else this.menuStep(i)
  }
}
