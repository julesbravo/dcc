// Keyboard, touch and controllers share one action state. Each source has its own ID.
export const layout = {
  left: ['KeyA','ArrowLeft'], right: ['KeyD','ArrowRight'],
  up: ['KeyW','ArrowUp'], down: ['KeyS','ArrowDown'],
  attack: ['KeyJ'], special: ['KeyK'], jump: ['Space'],
  accept: ['Enter','NumpadEnter'], back: ['Escape','KeyP'], mute: ['KeyM'],
  restart: ['KeyR'], help: ['KeyC'], full: ['KeyF']
}
export class Controls {
  pad = null
  held = new Map()
  edges = new Set()
  released = new Set()
  constructor(scene, audio) {
    const keys = new Map()
    for (const [name, codes] of Object.entries(layout))
      for (const code of codes) keys.set(code, name)
    const kb = scene.input.keyboard
    kb.addCapture('UP,DOWN,LEFT,RIGHT,SPACE,ENTER')
    kb.on('keydown', e => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || !keys.has(e.code)) return
      this.pad = null
      audio.enable()
      this.press(e.code, keys.get(e.code))
    })
    kb.on('keyup', e => this.release(e.code))
    scene.game.events.on('blur', () => this.clear())
  }
  press(source, name) {
    if (this.held.get(source) === name) return
    this.release(source)
    if (!this.down(name)) this.edges.add(name)
    this.held.set(source, name)
  }
  release(source, cancel = false) {
    const name = this.held.get(source)
    this.held.delete(source)
    if (name && !this.down(name)) {
      if (cancel) this.edges.delete(name)
      // Losing a touch or controller during a hold must not trigger a throw.
      if (!cancel || name !== 'special') this.released.add(name)
    }
  }
  down(name) {
    for (const value of this.held.values()) if (value === name) return true
    return false
  }
  frame() {
    const pressed = this.edges, released = this.released
    this.edges = new Set()
    this.released = new Set()
    const input = { pressed, released }
    for (const name of Object.keys(layout)) input[name] = this.down(name) || pressed.has(name)
    input.x = Number(input.right) - Number(input.left)
    input.y = Number(input.down) - Number(input.up)
    return input
  }
  clear() {
    this.held.clear()
    this.edges.clear()
    this.released.clear()
  }
}

// Both thumb controls steer in eight directions, or one at a time in menus.
export function directions(x,y,menu=false,deadZone=.19){
  const ax=Math.abs(x),ay=Math.abs(y)
  if(Math.hypot(x,y)<deadZone)return []
  const horizontal=x<0?'left':'right',vertical=y<0?'up':'down'
  if(menu)return [ax>ay?horizontal:vertical]
  if(ay<ax*.48)return [horizontal]
  if(ax<ay*.48)return [vertical]
  return [horizontal,vertical]
}
