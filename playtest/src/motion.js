import {clamp} from './stages.js'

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
