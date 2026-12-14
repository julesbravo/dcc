import {Run} from '../src/run.js'
import {pilot} from './pilot.js'
const audio={play(){}}
export function simulate(opts={}){
  const game=new Run(audio,{getItem(){},setItem(){}})
  game.start()
  let last=null,report=[],i,fail=0,checkpoint=0,bestHp=0
  const frames=opts.reaction||6
  for(let n=0;n<60*2400;n++){
    if(game.screen==='result'||game.retries>10)break
    if(game.screen==='play'&&last!==game.battle){
      last=game.battle
      checkpoint=0;bestHp=last.boss?.hp??0
      report.push({name:last.room.name,time:0,hp:0,start:last.player.hp,kill:0})
    }
    if(!i||n%frames===0||game.screen!=='play')i=pilot(game,opts)
    else {i.pressed.clear();i.released.clear()}
    game.step(1/60,i)
    const line=report.at(-1)
    if(last){
      line.time=+last.clock.toFixed(1);line.hp=last.player.hp;line.kill=last.elim
      if(last.boss&&last.boss.hp<bestHp){
        bestHp=last.boss.hp
        checkpoint=last.clock
      }
      // A slow but damaging boss attempt is distinct from a stalled fight.
      if(last.clock-checkpoint>(last.boss?65:175)||last.clock>330){
        fail++
        if(!opts.silent)console.log('STUCK',last.room.name,last.player.x,last.player.y,last.mobs.map(e=>[e.kind,e.state,e.x,e.y,e.hp]))
        break
      }
    }
  }
  if(!opts.silent)console.table(report)
  return {screen:game.screen,seconds:Math.round(game.elapsed),retries:game.retries,high:game.points,kills:report.reduce((a,b)=>a+b.kill,0),fail}
}
if(process.argv[1]?.endsWith('run.mjs')){
  for(const opts of [{bombs:true},{},{reckless:true},{reaction:14,bombs:true},{reaction:10,kicks:true}]){
    console.log(opts,simulate({...opts,silent:!!opts.bombs||!!opts.kicks||!!opts.reckless}))
  }
}
