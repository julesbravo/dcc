import {Controls} from './input.js'
import {GamepadControls} from './gamepad.js'
import {TouchControls,toggleFullscreen,preventGameZoom} from './touch.js'
import {ArcadeSound} from './audio.js'
import {Run} from './run.js'
import {Paint} from './paint.js'
import {render} from './interface.js'
import {ending} from './story.js'

const root=document.getElementById('game')
const art=window.ART
const audio=new ArcadeSound()
const step=1/60
const links={discord:'https://discord.gg/ydv2H4cYEg',site:'https://'+ending.site}

function announce(run){
  if(!run.events.length)return
  run.events.length=0
  let message=run.screen
  if(message==='story')message=run.beat.slice(2).join(' ')
  if(message==='play')message=run.battle.room.name
  if(run.floorCleared)message=`Floor One clear! ${ending.teaser} ${ending.invite} ${ending.site}`
  document.getElementById('status').textContent=message
}

class Cabinet extends Phaser.Scene {
  constructor(){super('cabinet')}
  create(){
    let store
    try{store=window.localStorage}catch{}
    this.run=new Run(audio,store)
    this.keys=new Controls(this,audio)
    this.pads=new GamepadControls(this.input.gamepad,this.keys,audio)
    this.paint=new Paint(this.game.canvas.getContext('2d'),art)
    this.paint.canPad=!!this.input.gamepad
    this.touch=new TouchControls(this.keys,audio,this.paint)
    this.game.events.on('postrender',()=>{
      if(__QA__&&this.manual)return
      this.redraw()
    })
    this.acc=0
    this.game.events.on('blur',()=>{
      this.run.pause()
      this.touch.reset()
      this.pads.rearm=true
      audio.ac?.suspend().catch(()=>{})
    })
    this.input.keyboard.on('keydown-F',ev=>{
      if(!ev.repeat&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey)toggleFullscreen()
    })
    const canvas=this.game.canvas
    const target=ev=>{
      const bounds=canvas.getBoundingClientRect()
      return this.paint.at(640*(ev.clientX-bounds.left)/bounds.width,360*(ev.clientY-bounds.top)/bounds.height)
    }
    canvas.addEventListener('pointermove',ev=>{
      if(ev.pointerType==='touch')return
      const tag=target(ev)
      canvas.style.cursor=tag===undefined?'default':'pointer'
      if(typeof tag==='number')this.run.cursor=tag
    })
    // Open links on release so touch browsers recognize the gesture.
    let linkPress
    canvas.addEventListener('pointerdown',ev=>{
      const tag=target(ev)
      if(tag===undefined||ev.button!==0)return
      if(links[tag]){
        canvas.setPointerCapture(ev.pointerId)
        linkPress={id:ev.pointerId,tag}
        return
      }
      audio.enable()
      if(tag==='back'){this.keys.edges.add('back');return}
      if((ev.pointerType==='touch'||this.paint.touch)&&this.run.screen==='story'){this.keys.edges.add('attack');return}
      this.run.cursor=tag
      this.keys.edges.add('accept')
    })
    canvas.addEventListener('pointerup',ev=>{
      if(linkPress?.id!==ev.pointerId)return
      const {tag}=linkPress
      linkPress=null
      if(target(ev)===tag)window.open(links[tag],'_blank','noopener,noreferrer')
    })
    canvas.addEventListener('pointercancel',()=>{linkPress=null})
    // Mobile audio may stay suspended until the end of the first gesture.
    canvas.addEventListener('touchend',()=>audio.enable(),{passive:true})
    if(__QA__)window.cabinet=this
    document.getElementById('loading').remove()
    this.redraw()
  }
  update(time,delta){
    if(__QA__&&this.manual)return
    // Sample Phaser once per render, even when no fixed simulation tick is due.
    if(document.hasFocus())this.pads.poll(this.run)
    this.acc+=Math.min(.09,delta/1000)
    while(this.acc>=step){
      this.run.step(step,this.keys.frame())
      this.acc-=step
    }
    announce(this.run)
    if(this.run.screen==='play'&&!this.run.quiet) audio.music(delta/1000,!!this.run.battle.boss,this.run.battle.room.area)
  }
  redraw(){
    this.paint.pad=!!this.keys.pad&&!this.touch.fingers.size
    this.touch.sync(this.run)
    render(this.paint,this.run)
  }
}
// Some browsers expose the API but throw when the page is denied access.
// Check once before Phaser starts its gamepad plugin.
function gamepadAvailable(){
  try{return !!navigator.getGamepads?.()}catch{return false}
}
async function prepare(sheet){
  // Decode the embedded WebP before play. An HTMLImageElement can defer
  // its first full rasterization until Phaser draws a newly entered room.
  if(typeof createImageBitmap==='function'){
    try{
      const encoded=sheet.src.slice(sheet.src.indexOf(',')+1)
      let bytes
      if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
      else{
        const raw=atob(encoded)
        bytes=new Uint8Array(raw.length)
        for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
      }
      return await createImageBitmap(new Blob([bytes],{type:'image/webp'}))
    }catch{ /* Keep a fallback for browsers with limited bitmap support. */ }
  }
  const img=new Image()
  img.src=sheet.src
  await img.decode()
  return img
}
async function start(){
  preventGameZoom()
  await Promise.all([
    document.fonts.load('12px Arcade'),document.fonts.load('16px Talk'),
    ...Object.values(art).map(async sheet=>{
      sheet.img=await prepare(sheet)
      delete sheet.src
    })
  ])
  new Phaser.Game({
    type:Phaser.CANVAS,width:1280,height:720,parent:'game',backgroundColor:'#070617',
    pixelArt:true,roundPixels:true,banner:false,audio:{noAudio:true},scene:Cabinet,
    disableContextMenu:true,input:{keyboard:true,mouse:false,touch:false,gamepad:gamepadAvailable()}
  })
}
start().catch(err=>{
  document.getElementById('loading').textContent='Could not load the game. Try a recent browser.'
  console.error(err)
})
