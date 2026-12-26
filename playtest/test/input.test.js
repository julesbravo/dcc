import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {Controls,directions} from '../src/input.js'
import {GamepadControls} from '../src/gamepad.js'
import {Run} from '../src/run.js'

function setup(){
  const keyboard = new EventEmitter()
  keyboard.addCapture = () => {}
  const events = new EventEmitter()
  const controls = new Controls({input:{keyboard}, game:{events}}, {enable(){}})
  return {keyboard, events, controls}
}

test('taps between frames count once, and repeated keydown does not re-trigger an action', ()=>{
  const {keyboard, controls} = setup()
  keyboard.emit('keydown',{code:'KeyJ'})
  keyboard.emit('keyup',{code:'KeyJ'})
  const tap = controls.frame()
  assert.ok(tap.attack && tap.pressed.has('attack') && tap.released.has('attack'))
  assert.equal(controls.frame().attack, false)
  keyboard.emit('keydown',{code:'Enter'})
  assert.ok(controls.frame().pressed.has('accept'))
  keyboard.emit('keydown',{code:'Enter', repeat:true})
  assert.equal(controls.frame().pressed.has('accept'),false)
})

test('alternate bindings do not cancel each other, and losing focus clears movement',()=>{
  const {keyboard, controls, events}=setup()
  keyboard.emit('keydown',{code:'KeyD'})
  keyboard.emit('keydown',{code:'ArrowRight'})
  keyboard.emit('keyup',{code:'KeyD'})
  assert.equal(controls.frame().x,1)
  keyboard.emit('keydown',{code:'KeyW'})
  assert.equal(controls.frame().y,-1)
  events.emit('blur')
  assert.equal(controls.frame().x,0)
  assert.equal(controls.frame().y,0)
})

test('a thumb can rest, move diagonally or overshoot the D-pad',()=>{
  assert.deepEqual(directions(.04,-.13),[])
  assert.deepEqual(directions(.6,-.15),['right'])
  assert.deepEqual(directions(.6,-.5),['right','up'])
  assert.deepEqual(directions(-.5,.5),['left','down'])
  assert.deepEqual(directions(-.2,2),['down'])
  assert.deepEqual(directions(.6,-.5,true),['right'])
})

test('movement and an attack coexist, and releasing one thumb preserves other sources',()=>{
  const {controls,keyboard}=setup()
  controls.press('touch:1:right','right')
  controls.press('touch:2:attack','attack')
  const kick=controls.frame()
  assert.equal(kick.x,1)
  assert.ok(kick.pressed.has('attack'))
  keyboard.emit('keydown',{code:'KeyJ'})
  controls.release('touch:2:attack')
  const held=controls.frame()
  assert.equal(held.attack,true)
  assert.equal(held.pressed.size+held.released.size,0)
  controls.release('touch:1:right')
  keyboard.emit('keyup',{code:'KeyJ'})
  const released=controls.frame()
  assert.equal(released.x,0)
  assert.ok(released.released.has('attack'))
})

function withPad(){
  const bindings=setup(),{controls}=bindings
  const plugin=new EventEmitter()
  const pad={index:2,connected:true,leftStick:{x:0,y:0},buttons:[],left:false,right:false,up:false,down:false}
  plugin.getAll=()=>[pad]
  const audio={enable(){},play(){},toggle(){this.muted=!this.muted}}
  const pads=new GamepadControls(plugin,controls,audio)
  const run=new Run(audio)
  const poll=()=>pads.poll(run)
  function step(n=1){
    for(let i=0;i<n;i++){
      poll()
      run.step(1/60,controls.frame())
    }
  }
  return {...bindings,pad,plugin,pads,run,poll,step}
}

test('keyboard and controller can reverse immediately at both map edges',()=>{
  const {pad,keyboard,run,step}=withPad()
  run.fight(0)
  const b=run.battle,p=b.player
  b.scroll=b.gate
  p.x=612
  keyboard.emit('keydown',{code:'ArrowRight'})
  step(3)
  assert.equal(p.x,612)
  keyboard.emit('keyup',{code:'ArrowRight'})
  keyboard.emit('keydown',{code:'ArrowLeft'})
  step(3)
  assert.ok(p.x<612)
  keyboard.emit('keyup',{code:'ArrowLeft'})
  p.x=28
  pad.left=true
  step(3)
  assert.equal(p.x,28)
  pad.left=false;pad.right=true
  step(3)
  assert.ok(p.x>28)
  assert.equal(run.screen,'play')
})

test('controller stick ignores drift, moves once per menu tilt and steers diagonally in play',()=>{
  const {pad,run,step,controls}=withPad()
  pad.leftStick={x:.17,y:.19}
  step()
  assert.equal(controls.pad,null)
  pad.leftStick={x:.5,y:.7}
  step(6)
  assert.equal(run.cursor,1)
  pad.leftStick={x:.7,y:.5}
  step()
  pad.leftStick={x:0,y:.3}
  step()
  pad.leftStick={x:0,y:.6}
  step()
  assert.equal(run.cursor,1)
  pad.leftStick={x:0,y:0}
  step()
  pad.up=true
  step()
  assert.equal(run.cursor,0)
  pad.up=false
  run.fight(0)
  const {player}=run.battle,{x,y}=player
  pad.leftStick={x:.7,y:-.7}
  step(5)
  assert.ok(player.x>x&&player.y<y)
  pad.left=true
  pad.down=true
  step()
  const frame=controls.frame()
  assert.deepEqual([frame.x,frame.y],[-1,1])
})

test('select, next, skip, bomb, pause and retry each fire once per controller press',()=>{
  const {pad,run,step}=withPad()
  pad.A=true
  step(18)
  assert.equal(run.screen,'story')
  assert.equal(run.shot,0)
  pad.A=false
  step()
  pad.A=true
  step(17)
  assert.equal(run.shot,1)
  pad.A=false
  pad.B=true
  step(30)
  assert.equal(run.screen,'play')
  assert.equal(run.battle.player.bombs,3)
  pad.B=false
  step()
  pad.B=true
  step(42)
  assert.ok(run.battle.player.aim?.target)
  assert.equal(run.battle.player.bombs,3)
  assert.equal(run.battle.shots.length,0)
  pad.B=false
  step(12)
  assert.equal(run.battle.player.bombs,2)
  assert.equal(run.battle.shots.length,1)
  pad.buttons[9]={pressed:true}
  step(8)
  assert.equal(run.screen,'pause')
  pad.buttons[9].pressed=false
  pad.Y=true
  step(5)
  assert.equal(run.audio.muted,true)
  pad.B=true
  step(10)
  assert.equal(run.screen,'play')
  assert.equal(run.battle.player.bombs,2)
  pad.B=false
  run.lost()
  pad.A=true
  step(5)
  assert.equal(run.retries,1)
  assert.equal(run.battle.player.air,false)
})

test('controller taps survive a render without a tick and a held attack chains punches',()=>{
  const {pad,poll,run,step,controls}=withPad()
  run.fight(0)
  pad.A=true
  poll()
  pad.A=false
  poll()
  const tap=controls.frame()
  assert.ok(tap.pressed.has('jump')&&tap.released.has('jump'))
  assert.equal(controls.frame().jump,false)
  pad.X=true
  step(34)
  assert.equal(run.battle.player.move.kind,'upper')
  pad.X=false
  step(30)
  pad.A=true
  step(5)
  pad.X=true
  step()
  assert.equal(run.battle.player.move.kind,'fly')
})

test('unplugging drops only pad bindings, pauses play and allows the same slot to reconnect',()=>{
  const {pad,plugin,controls,keyboard,run,poll}=withPad()
  run.fight(0)
  keyboard.emit('keydown',{code:'KeyJ'})
  controls.press('touch:1:up','up')
  pad.right=pad.X=true
  poll()
  assert.equal(controls.frame().x,1)
  plugin.emit('disconnected',pad)
  poll()
  assert.equal(run.screen,'pause')
  const frame=controls.frame()
  assert.ok(frame.attack&&frame.up&&!frame.right)
  assert.deepEqual([...frame.released],['right'])
  assert.equal(controls.pad,null)
  pad.connected=pad.right=pad.X=false
  plugin.emit('connected',pad)
  pad.B=true
  poll()
  assert.ok(controls.frame().pressed.has('back'))
  keyboard.emit('keydown',{code:'KeyA'})
  assert.equal(controls.pad,null)
})

test('disconnecting a controller mid-aim after switching to keyboard cancels the throw',()=>{
  const {pad,plugin,keyboard,run,step}=withPad()
  run.fight(0)
  pad.B=true
  step(20)
  assert.ok(run.battle.player.aim?.target)
  keyboard.emit('keydown',{code:'KeyD'})
  plugin.emit('disconnected',pad)
  step(15)
  assert.equal(run.screen,'play')
  assert.equal(run.battle.player.aim,null)
  assert.equal(run.battle.player.bombs,3)
  assert.equal(run.battle.shots.length,0)
})

test('buttons held on refocus stay neutral until released',()=>{
  const {pad,pads,events,run,step}=withPad()
  run.fight(0)
  pad.A=true
  step()
  events.emit('blur')
  run.pause()
  pads.rearm=true
  pad.buttons[9]={pressed:true}
  step(3)
  assert.equal(run.screen,'pause')
  pad.buttons[9].pressed=false
  step()
  pad.buttons[9].pressed=true
  step()
  assert.equal(run.screen,'play')
})

test('unplugging between ticks cancels a queued jump instead of selecting Resume',()=>{
  const {pad,plugin,run,poll,step}=withPad()
  run.fight(0)
  pad.A=true
  poll()
  plugin.emit('disconnected',pad)
  step()
  assert.equal(run.screen,'pause')
})

test('a first press works when a controller connects after returning to the tab',()=>{
  const {pad,plugin,pads,run,step}=withPad()
  plugin.getAll=()=>[]
  pads.rearm=true
  step()
  plugin.getAll=()=>[pad]
  pad.buttons[9]={pressed:true}
  plugin.emit('connected',pad)
  step()
  assert.equal(run.screen,'story')
})
