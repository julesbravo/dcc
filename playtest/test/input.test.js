import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {Controls} from '../src/input.js'
import {directions} from '../src/touch.js'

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
