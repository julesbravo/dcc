import {clamp} from './stages.js'
const {round,sin,cos,PI}=Math
export const ink='#0e0b22',cream='#fff5cc',gold='#ffcf44',red='#ff4c49',aqua='#59f3ed',lav='#bdb6e4',violet='#e59bff'
export const score=value=>String(value).padStart(7,'0')
export function surface(w,h){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el
}
// Native sprites are rendered at integer device pixels inside a 640 x 360 view.
export class Paint {
  constructor(canvas,art){
    this.c=canvas
    this.art=art
    this.buttons=[]
    this.tints={}
    this.lights=new Map()
    this.c.imageSmoothingEnabled=false
  }
  rect(x,y,w,h,color){
    this.c.fillStyle=color
    this.c.fillRect(round(x),round(y),round(w),round(h))
  }
  alpha(n,fn){
    const c=this.c,old=c.globalAlpha
    c.globalAlpha=old*clamp(n,0,1)
    fn()
    c.globalAlpha=old
  }
  line(x1,y1,x2,y2,col,w=1){
    const c=this.c
    c.beginPath();c.moveTo(round(x1),round(y1));c.lineTo(round(x2),round(y2))
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  poly(color,...xy){
    const c=this.c
    c.fillStyle=color;c.beginPath()
    for(let i=0;i<xy.length;i+=2)c.lineTo(round(xy[i]),round(xy[i+1]))
    c.closePath();c.fill()
  }
  // Keep the glow and fade ramps as small reusable bitmaps. The renderer
  // can then use one sprite path for the scenery, light and moving actors.
  fade(x,y,w,h,a,b,horizontal=false){
    const length=2*(horizontal?w:h),key=a+b+length+horizontal
    let tile=this.lights.get(key)
    if(!tile){
      tile=surface(horizontal?length:1,horizontal?1:length)
      const c=tile.getContext('2d',{willReadFrequently:true})
      const g=c.createLinearGradient(0,0,horizontal?length:0,horizontal?0:length)
      g.addColorStop(0,a);g.addColorStop(1,b)
      c.fillStyle=g
      c.fillRect(0,0,tile.width,tile.height)
      this.lights.set(key,tile)
    }
    this.c.drawImage(tile,x,y,w,h)
  }
  glow(x,y,color){
    let tile=this.lights.get(color)
    if(!tile){
      tile=surface(258,233)
      const c=tile.getContext('2d',{willReadFrequently:true})
      const g=c.createRadialGradient(129,105,0,129,105,128)
      g.addColorStop(0,color+'3c');g.addColorStop(1,color+'00')
      c.fillStyle=g
      c.fillRect(0,0,tile.width,tile.height)
      this.lights.set(color,tile)
    }
    this.c.drawImage(tile,round(x)-129,round(y)-105)
  }
  oval(x,y,rx,ry,col,stroke=0){
    const c=this.c
    c.beginPath();c.ellipse(round(x),round(y),rx,ry,0,0,2*PI)
    if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}
    else {c.fillStyle=col;c.fill()}
  }
  shadow(x,y,width,alpha=.56){
    this.alpha(alpha,()=>{
      this.oval(x,y,width,.18*width,'#08051e')
      this.oval(x,y,width*.67,.11*width,'#060414')
    })
  }
  stepBox(x,y,w,h,col,r=4){
    this.rect(x+r,y,w-2*r,h,col);this.rect(x,y+r,w,h-r*2,col)
    this.rect(x+r*.5,y+r*.5,w-r,h-r,col)
  }
  panel(x,y,w,h,border='#6f5999'){
    this.stepBox(x-2,y-2,w+4,h+6,'#080417',6)
    this.stepBox(x,y,w,h,border,5)
    this.stepBox(x+2,y+2,w-4,h-4,'#16112e',4)
    this.rect(x+8,y,w*.19,2,'#ffedbd')
    this.rect(x+w-16,y+h-2,9,2,'#dcb385')
  }
  text(t,x,y,size=8,col=cream,align='center',limit=625,font='Arcade',shade=true){
    const c=this.c
    c.font=size+'px '+font+', monospace'
    c.textAlign=align;c.textBaseline='middle'
    x=round(x);y=round(y)
    if(shade){
      c.fillStyle='#09051a'
      const o=size>=18?2:1
      c.fillText(t,x+o,y+o,limit)
      c.lineJoin='round';c.lineWidth=size>=13?2.5:1.6;c.strokeStyle='#09051a'
      c.strokeText(t,x,y,limit)
    }
    c.fillStyle=col
    c.fillText(t,x,y,limit)
  }
  talk(t,x,y,size=16,col=cream,align='center',limit=616,shade=true){
    this.text(t,x,y,size,col,align,limit,'Talk',shade)
  }
  star(x,y,r,color=cream){
    if(r<.5)return
    this.rect(x-r,y-1,r*2,2,color)
    this.rect(x-1,y-r,2,r*2,color)
    if(r>=4)this.rect(x-2,y-2,4,4,'#fff')
  }
  arrow(x,y,size,col=gold,d=1){
    this.poly(ink,x-5*d,y-size-2,x+size*d,y,x-5*d,y+size+3)
    this.poly(col,x-3*d,y-size,x+(size-1)*d,y,x-3*d,y+size)
  }
  glint(x,y,size,time){
    this.star(x,y,size*Math.max(0,Math.sin(time*2.15))**8)
  }
  plate(key,x=0,y=0,w=640,h=360){
    this.c.drawImage(this.art[key].img,round(x),round(y),w,h)
  }
  winter(n,ctx=this.c){
    const img=this.art.winter.img
    const w=img.width/2,h=img.height/2
    ctx.drawImage(img,(n%2)*w+2,(n>>1)*h+2,w-4,h-4,0,0,640,360)
  }
  // Color flashes use a cached silhouette to keep the surrounding art untouched.
  tint(key,index,color){
    const tag=key+'-'+index+color
    if(!this.tints[tag]){
      const a=this.art[key],[x,y,w,h]=a.frames[index]
      const temp=surface(w,h)
      const ctx=temp.getContext('2d')
      ctx.drawImage(a.img,x,y,w,h,0,0,w,h)
      ctx.globalCompositeOperation='source-atop'
      ctx.fillStyle=color;ctx.fillRect(0,0,w,h)
      this.tints[tag]=temp
    }
    return this.tints[tag]
  }
  sprite(key,index,x,y,h,dir=1,anchor=.5,angle=0,tone='',strength=1){
    const a=this.art[key],[sx,sy,sw,sh]=a.frames[index]
    const w=round(h*sw/sh),c=this.c
    h=round(h)
    c.save()
    c.translate(round(x),round(y)-round(h/2))
    if(angle)c.rotate(angle)
    if(dir<0)c.scale(-1,1)
    const left=-round(w*anchor),top=-round(h/2)
    c.drawImage(a.img,sx,sy,sw,sh,left,top,w,h)
    if(tone){
      c.globalAlpha*=strength
      c.drawImage(this.tint(key,index,tone),left,top,w,h)
    }
    c.restore()
  }
  prop(i,x,y,h,d=1,a=0){this.sprite('props',i,x,y,h,d,.5,a)}
  impact(x,y,r,t,col){
    const spikes=8
    const pts=[]
    for(let j=0;j<spikes*2;j++){
      const len=(j%2?.24:(j%4?.64:1.04))*r*(1+t)
      pts.push(x+cos(j*PI/spikes+.3)*len,y+sin(j*PI/spikes+.3)*len)
    }
    this.poly(col,...pts)
    this.star(x,y,r*.63,'white')
  }
  button(id,x,y,w,h){this.buttons.push({id,x,y,w,h})}
  at(x,y){return this.buttons.find(o=>x>=o.x&&y>=o.y&&x<=o.x+o.w&&y<=o.y+o.h)?.id}
}
