// Pack the original sheets for offline use. The chroma key is evaluated before
// encoding, keeping pink props opaque and avoiding halos from JPEG-like codecs.
import sharp from 'sharp'
import { readFile,writeFile,stat,mkdir } from 'node:fs/promises'

export const sheets = ['carl','strikes','jacket','leather','court','gang','beasts','boss','props','steps','intro','rescue','apartment']
export const plates = ['title','winter','halls','forge','palace']
export const coverPath='assets/title-v2.png'
async function pack(key) {
  const dest = '.cache/'+key+'.json'
  const path=key==='title'?coverPath:'assets/'+key+'.png'
  const version = Math.max((await stat(path)).mtimeMs,(await stat(new URL(import.meta.url))).mtimeMs)
  try { if ((await stat(dest)).mtimeMs>version) return JSON.parse(await readFile(dest,'utf8')) } catch {}
  const frames = []
  let buffer
  if (plates.includes(key)) {
    buffer = await sharp(path).webp({quality:93,effort:5,smartSubsample:true}).toBuffer()
  } else {
    const {data,info:{width:w,height:h}}=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    // Trim by visible pixel bounds. Ignore isolated compression specks.
    for(let p=0;p<data.length;p+=4) {
      const [r,g,b]=[data[p],data[p+1],data[p+2]]
      if(Math.min(r,b)>g*1.23+26 && Math.max(r,b)-Math.min(r,b)<80 && g<76){
        data[p+3]=0
      } else if (r>g+19 && b>g+22 && g<44) {
        data[p]=Math.max(0,r-19)
        data[p+2]=Math.max(0,b-19)
      }
    }
    if (key==='apartment') frames.push([0,0,w,h])
    const rowCount=key==='rescue'?1:4
    for(let i=0;key!=='apartment'&&i<4*rowCount;i++) {
      const col=i%4,row=Math.floor(i/4)
      const left=Math.round(col*w/4), right=Math.round((col+1)*w/4)
      const top=Math.round(row*h/rowCount), bottom=Math.round((row+1)*h/rowCount)
      let l=right,r=left,t=bottom,b=top
      const cols=new Uint16Array(w),rows=new Uint16Array(h)
      for (let y=top;y<bottom;y++) for(let x=left;x<right;x++){
        if(data[(y*w+x)*4+3]){cols[x]++;rows[y]++}
      }
      for(let x=left;x<right;x++)if(cols[x]>2){l=Math.min(l,x);r=x}
      for(let y=top;y<bottom;y++)if(rows[y]>2){t=Math.min(t,y);b=y}
      if(r-l<45||b-t<45) throw new Error(key+' frame '+i+' failed')
      frames.push([l,t,r-l+1,b-t+1])
    }
    buffer = await sharp(data,{raw:{width:w,height:h,channels:4}}).webp({nearLossless:true,quality:66,effort:4}).toBuffer()
  }
  const result={frames,src:'data:image/webp;base64,'+buffer.toString('base64')}
  await writeFile(dest,JSON.stringify(result))
  return result
}
export async function art() {
  await mkdir('.cache',{recursive:true})
  const files={}
  for (const key of [...sheets,...plates]) files[key]=await pack(key)
  return files
}
