import {directions} from './input.js'

const START=9 // Start / Menu / Options in the standard mapping

// Phaser's face buttons follow the standard layout, regardless of their labels.
// Choose the action on press. Holding Skip into the fight must never throw a bomb.
function action(button,screen){
  switch(button){
    case 'A':return screen==='play'?'jump':screen==='story'?'attack':'accept'
    case 'B':return screen==='play'?'special':screen==='story'?'accept':'back'
    case 'X':return screen==='play'?'attack':null
    case 'Y':return screen==='title'||screen==='pause'?'mute':null
    case 'start':
      if(screen==='title')return 'accept'
      return ['story','play','pause'].includes(screen)?'back':null
    default:return button
  }
}

function read(pad,previous,screen){
  const {x,y}=pad.leftStick
  const menu=screen!=='play'
  // Require a deliberate tilt, then allow a little play on the way back to center.
  const digital=pad.left||pad.right||pad.up||pad.down
  let move=digital
    ? directions(Number(pad.right)-Number(pad.left),Number(pad.down)-Number(pad.up),menu)
    : directions(x,y,menu,previous.length ? .25 : .4)
  // A thumb rolling across a diagonal should only move the cursor once.
  if(menu&&!digital&&move.length&&previous.length)move=previous
  const down=new Set(move)
  for(const button of ['A','B','X','Y'])if(pad[button])down.add(button)
  if(pad.buttons[START]?.pressed)down.add('start')
  return {move,down,screen}
}

export class GamepadControls {
  states=new Map()
  connections=new WeakMap()
  constructor(plugin,keys,audio){
    this.plugin=plugin
    this.keys=keys
    this.audio=audio
    // Phaser keeps disconnected slots, and can reuse the same wrapper after
    // reconnecting the same model. Prefer its events over a stale connected flag.
    plugin?.on('connected',pad=>{if(pad)this.connections.set(pad,true)})
    plugin?.on('disconnected',pad=>{if(pad)this.connections.set(pad,false)})
  }
  poll(run){
    if(!this.plugin)return
    const pads=this.plugin.getAll().filter(pad=>this.connections.get(pad)??pad.connected)
    for(const [pad,state] of this.states){
      if(pads.includes(pad))continue
      for(const button of state.down)this.keys.release('pad:'+pad.index+':'+button,true)
      this.states.delete(pad)
      if(this.keys.pad===pad){
        this.keys.pad=null
        run.pause()
      }
    }
    for(const pad of pads){
      const prev=this.states.get(pad)??{move:[],down:new Set()}
      const next=read(pad,prev.move,run.screen)
      const prefix='pad:'+pad.index+':'
      for(const button of prev.down){
        if(!next.down.has(button)||action(button,prev.screen)!==action(button,run.screen))
          this.keys.release(prefix+button)
      }
      for(const button of next.down){
        if(this.rearm||prev.down.has(button))continue
        this.keys.pad=pad
        this.audio.enable()
        const name=action(button,run.screen)
        // Next is a tap, so holding it through the last line can't start a punch.
        if(button==='A'&&run.screen==='story')this.keys.edges.add(name)
        else if(name)this.keys.press(prefix+button,name)
      }
      this.states.set(pad,next)
    }
    // Capture held inputs on refocus without letting them select Resume.
    this.rearm=false
  }
}
