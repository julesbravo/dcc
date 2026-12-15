import {clamp} from './stages.js'

// The aiming dots and the moving projectile trace the same arc.
export function shotHeight(t,height=73,type='bomb'){
  return (1-t)*height+Math.sin(t*Math.PI)*(type==='lava'?16:43)
}

// Height and near-eye offsets from the foot anchor in each trimmed court cel.
const catFrames=[
  [31,7,19],[24,9,13],[27,7,16],[29,7,25],
  [31,7,21],[31,10,22],[34,5,25],[35,4,27],
  [24,12,16],[26,12,17],[26,10,17],[28,9,20]
]
export function catPose(c,t,crowned,speak=false,scale=1){
  let index=0,y=c.y-(c.z||0)
  if(c.z>5){
    index=crowned?(c.vz>85?11:8):c.vz>85?3:1
  }else if(c.walk){
    const f=Math.floor(c.step)%4
    index=crowned?8+f:[1,2,2,3][f]
    if(f===0||f===3)y-=scale*3
  }else if(crowned){
    index=c.still<.11?4:c.still<1.2?5:6
    if(speak)index=Math.floor(t*6)%2?7:6
  }
  const [height,dx,dz]=catFrames[index]
  return {index,y,height:height*scale,eyeX:c.x+c.dir*dx*scale,eyeY:y-dz*scale}
}

// In both outfits cel 14 is 71 units tall. The toe sits 56 units in
// front of the pelvis, almost on its horizontal axis. Rotate around that
// joint. Rendering and collision must use the same pose on the same tick.
export function flyingKick(p){
  const high=p.move.high
  const extend=clamp(p.move.t/.115,0,1)
  const angle=high?-.13:extend*(.28+.4*clamp((230-(p.vz||0))/365,0,1))
  const lift=high?11:0
  return {angle,lift,reach:56*Math.cos(angle),height:p.z+lift+36-56*Math.sin(angle)}
}

// The standing low kick uses the same reach and active frames as the
// requested attack. Its heel arcs down from the hip, past the knee.
export function lowKick(m){
  const swing=clamp((m.t-m.connect+.04)/.04,0,1)
  const angle=swing*(.73+.062*clamp((m.t-m.connect)/.064,0,1))
  return {angle,reach:7+56*Math.cos(angle)+11*Math.sin(angle),height:49+11*Math.cos(angle)-56*Math.sin(angle)}
}

// Point the fist (or raised foot) at head height for shorter opponents.
export function strikePoint(m){
  if(m.low)return lowKick(m)
  const angle=m.pitch||0
  if(m.kind==='kick')return {
    angle,reach:7+56*Math.cos(angle)+11*Math.sin(angle),height:49+11*Math.cos(angle)-56*Math.sin(angle)
  }
  if(m.kind==='upper')return {angle:0,reach:38,height:64}
  return {angle,reach:16+35*Math.cos(angle),height:(m.kind==='jab'?66:62)-35*Math.sin(angle)}
}

// Match Carl's footsteps to the snow-covered ground, including the
// acceleration out of the doorway and the stop under the tree.
export function pursuit(t){
  const u=clamp((t-.39)/1.72,0,1)
  const distance=263*u*u*(3-2*u)
  return {x:88+distance,step:Math.floor(distance/11.4)}
}

// The gold edges in winter[2] cross the walking line every 21 x 8.5
// world units. Lift the trailing shoe past the planted one before lowering
// it. Phase is derived from the shot clock so even a skipped frame stays
// on the same tread, and pausing doesn't restart the stride.
export function descent(f){
  const u=clamp(f*1.12,0,1)
  const steps=14*(u<.1?u*u*5:u-.05)/.95
  const n=Math.floor(steps),p=steps-n
  const ease=t=>t*t*(3-2*t)
  const x=504-21*n,y=192+8.5*n
  const planted={x,y,lift:0}
  const lift=Math.sin(p*Math.PI)**2
  const swing={
    x:x+21-42*ease(p),
    y:y-8.5+17*ease(clamp((p-.12)/.88,0,1)),
    lift
  }
  const scale=(118-2.45*steps)/270
  return {
    u,scale,x:x+11-21*p,
    y:y-4.25+8.5*p-(99+6*lift)*scale,
    feet:n%2?[swing,planted]:[planted,swing]
  }
}
