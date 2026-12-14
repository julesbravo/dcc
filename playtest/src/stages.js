// Ordered encounters. Lowercase = standard, uppercase = elite with a gold marker.
// g goblin, b bomb bard, e engineer, s scatterer, l llama, t basher,
// v virtuoso, p tuskling. Strings are waves, not spawn coordinates.
export const enemies = {
  g: {name:'Goblin',      hp:46, speed:86,  reach:43, wind:.43, damage:7, size:62, points:100},
  b: {name:'Bomb Bard',   hp:44, speed:82,  reach:210,wind:.77, damage:12,size:58, points:200},
  e: {name:'Engineer',    hp:108,speed:62,  reach:59, wind:.75, damage:14,size:83, points:300},
  s: {name:'Scatterer',   hp:27, speed:117, reach:63, wind:.38, damage:6, size:32, points:75},
  l: {name:'Bad Llama',   hp:90, speed:68,  reach:234,wind:.75, damage:12,size:90, points:250},
  t: {name:'Basher',      hp:64, speed:108, reach:83, wind:.50, damage:10,size:61, points:170},
  v: {name:'Virtuoso',    hp:75, speed:86,  reach:168,wind:.58, damage:10,size:69, points:250},
  p: {name:'Tuskling',    hp:80, speed:89,  reach:66, wind:.44, damage:11,size:76, points:225},
  hoarder:{boss:true,name:'The Hoarder',hp:1490,speed:48,reach:97,wind:.84,damage:17,size:166,points:2500},
  juicer:{boss:true,name:'The Juicer',hp:1460,speed:82,reach:85,wind:.67,damage:19,size:133,points:4000},
  swine:{boss:true,name:'Ball of Swine',hp:1620,speed:90,reach:81,wind:.77,damage:17,size:148,points:6000}
}

const room=(name,area,waves,extra={})=>({name,area,waves:waves.split(' '),advance:[2],...extra})
const boss=(name,area,kind,tip,before)=>({name,area,boss:kind,tip,before,waves:[]})
const chase=(name,area,duration)=>({name,area,chase:duration,waves:[]})

export const floors=[{
  name:'Floor One',
  stages:[
    {name:'Wrong Turn',subtitle:'Prologue',scene:'snow',rooms:[
      room('The false sign',0,'gg ggg',{lesson:1,advance:[]}),
      room('Goblin ambush',0,'ggg bgg gggb',{lesson:2,advance:[1]}),
      chase('Murder Dozer',0,12)
    ]},
    {name:'The Warrens',subtitle:'Stage 1',scene:'guild',rooms:[
      room('Torchlight',0,'gggg ggbgg egGg',{lesson:3,advance:[1]}),
      room('Spit take',1,'lggg glggs gglgl',{talk:"CARL, THAT LLAMA IS ON FIRE."}),
      room('Tally’s underpass',1,'ssgsg slssgg lglgG ssGsss',{hazard:'acid',advance:[1,3]}),
      room('The nest',2,'ssssss sgsls sgGsgs eLsss',{talk:"I can hear the walls chewing.",advance:[2]}),
      room('No entrar',2,'gssbgs sssEsss GsLgsbs',{hazard:'acid',advance:[1,3]}),
      boss('Stockpile',2,'hoarder','Flying kick the bug as it leaves her mouth.','stockpile')
    ]},
    {name:'Heavy Industry',subtitle:'Stage 2',scene:'pass',rooms:[
      room('Goblin workshop',3,'ggbbg eggbg Egbbg gBeGg',{talk:"That toolbox just winked at me."}),
      room('Steam pressure',3,'bebgg gbEgG eebbb Begge',{hazard:'steam',advance:[1,3]}),
      room('The crucible',4,'ggeggb egbeg bEgbG ebBgE',{hazard:'fire'}),
      room('Chopper lane',4,'gGbgt ttegGb bbEBg',{hazard:'fire',advance:[1]}),
      room('Gym rats',5,'tttg vtett tvvtt EtVt',{before:'chopper',advance:[1,3]}),
      room('Leg day',5,'ttvtt etTvT tvtvet vTVet',{talk:"CAN WE GO? IT SMELLS LIKE WET DOG IN HERE.",advance:[2]}),
      boss('The pump room',5,'juicer','Sidestep his rush. Hit the red vein as he flexes.','gym')
    ]},
    {name:'The Last Stair',subtitle:'Stage 3',scene:'meadow',rooms:[
      room('Meadow Lark',7,'ttgGv vtetg gtEeV VtTbg',{talk:"We're clearing a path. No detours, Carl.",advance:[1,3]}),
      room('The long hall',7,'vstsst gttlbs tevEt sgGlsV',{hazard:'spikes'}),
      room('Closing time',7,'Vtgtv sgEltv ttveEv EBtsvt',{hazard:'spikes',advance:[1,3]}),
      room('Borough gate',8,'etvTg tvtvtg eGgEvt TtEVt',{talk:"I smell truffles. And fear."}),
      chase('The shifting maze',7,25),
      boss('Borough ballroom',8,'swine','Stand in the trap lane. Dodge when the arrows appear.')
    ]}
  ]
}]
export const stages=floors[0].stages
export const W=640,H=360, FRONT=318, BACK=201
export const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
export const approach=(x,y,step)=>x+clamp(y-x,-step,step)
export const mod=(x,y)=>(x%y+y)%y
export const lanes=[216,259,303]
export const sign=x=>x<0?-1:1
export function generator(seed){
  let s=seed>>>0
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
