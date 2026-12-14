// Each axis gets its own binding so the same thumb can steer diagonally.
// Distances are relative to the pad radius. Keep the center neutral.
export function directions(x,y,menu=false){
  const ax=Math.abs(x),ay=Math.abs(y)
  if(Math.hypot(x,y)<.19)return []
  const horizontal=x<0?'left':'right',vertical=y<0?'up':'down'
  if(menu)return [ax>ay?horizontal:vertical]
  if(ay<ax*.48)return [horizontal]
  if(ax<ay*.48)return [vertical]
  return [horizontal,vertical]
}

export function toggleFullscreen(){
  if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{})
  else document.documentElement.requestFullscreen?.()?.catch(()=>{})
}

// Safari can ignore viewport scale limits. Gameplay uses pointer events, so
// cancel the browser's tap gestures without delaying or dropping repeated hits.
export function preventGameZoom(){
  const cancel=e=>{if(e.cancelable)e.preventDefault()}
  const tap=e=>{
    // These native buttons need the browser's click for menus and fullscreen.
    if(!e.target.closest('.tools button, #menu-keys button'))cancel(e)
  }
  for(const type of ['touchstart','touchend'])
    document.addEventListener(type,tap,{passive:false})
  for(const type of ['gesturestart','gesturechange','dblclick'])
    document.addEventListener(type,cancel,{passive:false})
}

export class TouchControls {
  constructor(keys,audio,paint){
    this.keys=keys
    this.audio=audio
    this.paint=paint
    this.fingers=new Map()
    const root=this.root=document.getElementById('touch')
    this.pad=root.querySelector('#pad')
    this.actions=root.querySelector('#actions')
    this.arrows=[...root.querySelectorAll('[data-dir]')]
    this.buttons=[...this.actions.querySelectorAll('button')]
    this.tools=[...root.querySelectorAll('.tools button')]
    this.select=root.querySelector('#menu-keys [data-action=accept]')
    this.back=root.querySelector('#menu-keys [data-action=back]')
    // Touch laptops keep the keyboard layout until the player touches the game.
    if(matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints && !matchMedia('(hover: hover)').matches))this.enable()
    else window.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'&&!paint.touch)this.enable()
    },true)
    root.addEventListener('pointerdown',e=>this.start(e))
    root.addEventListener('pointermove',e=>this.move(e))
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      root.addEventListener(event,e=>this.end(e.pointerId,event!=='pointerup'))
    }
    root.addEventListener('click',e=>{
      const button=e.target.closest('button')
      if(!button||button.hidden)return
      // Gameplay starts on contact. Allow accessibility clicks without a pointer.
      if(this.actions.contains(button)&&e.detail!==0)return
      audio.enable()
      const action=button.dataset.action
      if(action==='full')toggleFullscreen()
      else if(this.actions.contains(button)){
        keys.press('click',action)
        keys.release('click')
      }
      else keys.edges.add(action==='accept'&&button===this.select&&this.screen==='story'?'attack':action)
    })
    window.addEventListener('resize',()=>this.reset())
    window.addEventListener('pagehide',()=>this.reset())
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset()})
  }
  enable(){
    document.body.classList.add('touch')
    this.paint.touch=true
    document.getElementById('controls').textContent='Tap to start. In a cutscene, tap for the next line or tap Skip. Slide on the left pad to move. Hold Attack to punch, or move left or right and tap Attack to kick. Slide from Jump to Attack for a flying kick. Hold Bomb to aim and release to throw. Your own blast can hurt you. Tap Pause at the top right.'
  }
  sync(run){
    if(!this.paint.touch)return
    const screen=run.screen,muted=run.audio.muted,chase=!!run.battle?.room.chase
    // Let the player see Carl through the controls at either end of the arena.
    if(screen==='play'){
      const x=run.battle.player.x
      const side=x<135?'left':x>505?'right':''
      if(this.side!==side){this.side=side;this.root.dataset.near=side}
    }
    if(this.screen===screen&&this.muted===muted&&this.chase===chase)return
    if(this.screen!==screen)this.reset()
    this.screen=screen
    this.muted=muted
    this.chase=chase
    const play=screen==='play',story=screen==='story',settings=screen==='title'||screen==='pause'
    this.root.dataset.screen=screen
    this.root.toggleAttribute('data-nav',run.menuCount()>1)
    for(const button of this.tools){
      switch(button.dataset.action){
        case 'mute':
          button.hidden=!settings
          button.setAttribute('aria-pressed',String(muted))
          break
        case 'full':button.hidden=!settings||!document.fullscreenEnabled;break
        case 'back':button.hidden=!play&&!story;break
        case 'accept':button.hidden=!story;break
      }
    }
    this.select.textContent=({story:'NEXT',confirm:'LEAVE',between:'CONTINUE',help:'BACK',awards:'BACK'})[screen]||'SELECT'
    this.back.textContent=screen==='confirm'?'STAY':screen==='pause'?'RESUME':'BACK'
    this.back.hidden=!['pause','select','confirm','result','defeat'].includes(screen)
    this.actions.querySelector('[data-action=special]').hidden=chase
    this.root.hidden=false
  }
  start(e){
    if(e.button!==0)return
    const pad=this.pad.contains(e.target),button=e.target.closest('#actions button')
    if(!pad&&!button)return
    e.preventDefault()
    this.audio.enable()
    const el=pad?this.pad:button
    el.setPointerCapture(e.pointerId)
    const finger={pad,el,held:new Set(),bounds:pad?el.getBoundingClientRect():null}
    this.fingers.set(e.pointerId,finger)
    if(pad)this.steer(e,finger)
    else this.bind(e.pointerId,finger,[button.dataset.action])
  }
  move(e){
    const finger=this.fingers.get(e.pointerId)
    if(!finger)return
    if(finger.pad){
      if(this.screen==='play')this.steer(e,finger)
      return
    }
    // Roll a thumb from Jump into Attack, but never spend a bomb on a slide.
    if(finger.held.has('jump')){
      const target=document.elementFromPoint(e.clientX,e.clientY)
      if(target?.dataset.action==='attack')this.bind(e.pointerId,finger,['attack'])
    }
  }
  steer(e,finger){
    const b=finger.bounds
    const x=2*(e.clientX-b.left)/b.width-1,y=2*(e.clientY-b.top)/b.height-1
    this.bind(e.pointerId,finger,directions(x,y,this.screen!=='play'))
  }
  bind(id,finger,names,canceled=false){
    const held=finger.held
    let changed=false
    for(const name of held)if(!names.includes(name)){
      this.keys.release('touch:'+id+':'+name,canceled)
      held.delete(name)
      changed=true
    }
    for(const name of names)if(!held.has(name)){
      this.keys.press('touch:'+id+':'+name,name)
      held.add(name)
      changed=true
    }
    if(changed){
      const active=[...this.fingers.values()]
      this.pad.classList.toggle('active',active.some(f=>f.pad&&f.held.size))
      for(const arrow of this.arrows)arrow.classList.toggle('pressed',active.some(f=>f.held.has(arrow.dataset.dir)))
      for(const button of this.buttons)button.classList.toggle('pressed',active.some(f=>f.held.has(button.dataset.action)))
    }
  }
  end(id,canceled){
    const finger=this.fingers.get(id)
    if(!finger)return
    this.fingers.delete(id)
    this.bind(id,finger,[],canceled)
    if(finger.el.hasPointerCapture(id))finger.el.releasePointerCapture(id)
  }
  reset(){
    for(const id of this.fingers.keys())this.end(id,true)
  }
}
