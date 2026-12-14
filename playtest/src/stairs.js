import {surface} from './paint.js'
import {clamp} from './stages.js'
import {descent} from './motion.js'

// Trace just the near section of winter[2] at the canvas's native 1280 x 720.
// The post and handrail are solid. Between them keep the wrought iron, but
// leave the purple openings transparent. The far rail stays behind the actors.
function foreground(d){
  const tile=surface(308,356),c=tile.getContext('2d',{willReadFrequently:true})
  c.imageSmoothingEnabled=false
  c.translate(-820,-208)
  function layer(path){
    c.save()
    c.clip(new Path2D(path),'evenodd')
    c.scale(2,2)
    d.winter(2,c)
    c.restore()
  }
  layer('M876 343 L972 273 1054 230 1114 228 V391 L876 483Z')
  const pixels=c.getImageData(0,0,tile.width,tile.height),p=pixels.data
  for(let i=0;i<p.length;i+=4){
    const r=p[i],b=p[i+2]
    if(b>40&&r<160)p[i+3]*=clamp((r-b+6)/23,0,1)
  }
  c.putImageData(pixels,0,0)
  layer(`M821 560 V430 H829 V413 H837 V343 L832 338 V331 L824 328 V311
    H835 L844 297 H853 V291 L846 286 V277 H848 V254 L841 251 V242
    H848 L854 232 L861 229 V223 L858 219 L863 211 H866 L871 219
    L868 224 V229 L877 233 L883 242 H889 V251 L883 254 V285
    L875 293 V297 H885 L894 309 L904 313
    L931 293 965 260 983 250 1005 234 1018 230 1046 223 1054 216
    H1100 V210 H1126 V409 L879 558Z
    M879 356 L935 315 975 278 1019 251 1056 240 1102 236
    V347 L1025 370 957 405 880 456Z`)
  return tile
}

// Pivots in the third 314px cell of rescue.png, facing right. Keep Carl's
// grip on Donut still. His calf pivots at the knee, his shoe at the ankle.
function carry(d,pose){
  const {scale,x,y,feet}=pose
  const c=d.c,img=d.art.rescue.img,cell=img.width/4
  const part=path=>{
    c.save()
    c.clip(new Path2D(path))
    c.drawImage(img,cell*2,0,cell,img.height,-144,-179,314,314)
    c.restore()
  }
  for(const foot of feet)d.shadow(foot.x,foot.y,scale*34,.55*(1-foot.lift))
  c.save()
  c.translate(x,y)
  c.scale(-scale,scale)
  for(let i=0;i<2;i++){
    const foot=feet[i],hip=i?-12:12
    const ax=(x-foot.x)/scale-11,ay=(foot.y-y)/scale-31-12*foot.lift
    // Intersect the thigh and shin arcs. Bend the knee in the walking
    // direction, without moving the planted foot along with the hips.
    const dx=ax-hip,len=Math.hypot(dx,ay),nx=dx/len,ny=ay/len
    const along=(len*len+45**2-46**2)/(2*len)
    const bend=Math.sqrt(Math.max(0,45**2-along**2))
    const kx=hip+nx*along+ny*bend,ky=ny*along-nx*bend
    c.save()
    c.translate(hip,0)
    c.rotate(-Math.atan2(kx-hip,ky))
    c.fillStyle='#100914'
    c.beginPath()
    c.moveTo(-18,-2);c.lineTo(-15,45);c.arc(0,45,15,Math.PI,0,true)
    c.lineTo(18,-2);c.fill()
    c.save()
    c.translate(0,45)
    c.rotate(Math.atan2(kx-hip,ky)+Math.atan2(4,46)-Math.atan2(ax-kx,ay-ky))
    c.translate(-44,-27)
    part('M24 27 L33 17 H63 V75 H27Z')
    c.restore()
    c.fillStyle='#ee965f'
    c.beginPath()
    c.moveTo(-15,-4);c.lineTo(-12,45);c.arc(0,45,12,Math.PI,0,true)
    c.lineTo(15,-4);c.fill()
    d.poly('#fcc084',-11,4,14,4,12,45,6,54,-8,48)
    d.poly('#ffe3b2',7,37,11,38,10,44,8,45)
    // Turn the cuffs with the hips. The shirt and the waist cover the join.
    d.poly('#100914',-20,-7,20,-7,20,19,12,16,-6,16,-20,21)
    d.poly('#fff6d9',-17,-7,17,-7,17,15,11,13,-6,13,-17,17)
    d.poly('#f5d3a2',-17,-6,-10,-6,-7,13,-17,17)
    c.restore()
    c.save()
    c.translate(ax,ay)
    c.rotate(.24*foot.lift)
    c.translate(-48,-73)
    part('M24 71 L45 71 55 69 60 65 H100 V108 H24Z')
    c.restore()
  }
  part('M-144 -179 H170 V-4 H39 L32 -5 25 -8 6 4 -14 4 -31 -6 -39 -6 H-144Z')
  c.restore()
}

let nearRail
export function staircase(d,f){
  const pose=descent(f)
  carry(d,pose)
  const {x,u}=pose
  if(x>350){
    nearRail??=foreground(d)
    d.c.drawImage(nearRail,410,104,nearRail.width/2,nearRail.height/2)
  }
  return u
}
