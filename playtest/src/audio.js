// Small original Web Audio score. Nothing plays before the first keypress.
export class ArcadeSound {
  muted = false
  step = 0
  voices = new Set()
  enable() {
    if (!window.AudioContext) return
    if (!this.ac) {
      this.ac = new AudioContext()
      this.bus = this.ac.createGain()
      this.bus.gain.value = 0.23
      this.limit = this.ac.createDynamicsCompressor()
      this.limit.threshold.value=-12
      this.limit.knee.value=12
      this.limit.ratio.value=5
      this.limit.attack.value=.003
      this.limit.release.value=.15
      this.bus.connect(this.limit).connect(this.ac.destination)
      this.last = {}
      this.noise = this.ac.createBuffer(1, this.ac.sampleRate / 3, this.ac.sampleRate)
      const data = this.noise.getChannelData(0)
      for(let i=0; i<data.length; ++i) data[i] = Math.random()*2-1
    }
    if (this.ac.state==='suspended') this.ac.resume().catch(()=>{})
  }
  hush() {
    // Cancel delayed wind, reverb and fanfare notes on a scene skip.
    if(!this.ac)return
    const end=(this.stamp??this.ac.currentTime)+.016
    for(const voice of this.voices)voice.stop(end)
    this.voices.clear()
  }
  toggle() {
    this.muted = !this.muted
    if (this.bus) this.bus.gain.value = this.muted ? 0 : 0.23
    this.play('menu')
  }
  tone(f, to, d, kind='square', level=0.18, delay=0) {
    if(!this.ac || this.muted) return
    const t = (this.stamp ?? this.ac.currentTime) + delay
    const gain = this.ac.createGain()
    const whoosh=kind==='whoosh'
    const noise=kind==='noise'||whoosh
    const s = noise ? this.ac.createBufferSource() : this.ac.createOscillator()
    if(noise) s.buffer=this.noise
    else {
      s.type=kind
      s.frequency.setValueAtTime(f,t)
      s.frequency.exponentialRampToValueAtTime(to,t+d)
    }
    gain.gain.setValueAtTime(0.001,t)
    if(whoosh){
      // Swell into the launch, then sweep the air down as the bolt passes.
      const filter=this.ac.createBiquadFilter()
      const peak=t+d*.16
      filter.type='bandpass'
      filter.Q.value=1.4
      filter.frequency.setValueAtTime(f*.4,t)
      filter.frequency.exponentialRampToValueAtTime(f,peak)
      filter.frequency.exponentialRampToValueAtTime(to,t+d)
      gain.gain.linearRampToValueAtTime(level,peak)
      gain.gain.linearRampToValueAtTime(level*.4,t+d*.53)
      s.connect(filter).connect(gain)
    }else{
      gain.gain.linearRampToValueAtTime(level,t+.004)
      s.connect(gain)
    }
    gain.gain.exponentialRampToValueAtTime(0.001,t+d)
    gain.connect(this.bus)
    this.voices.add(s)
    s.onended=()=>this.voices.delete(s)
    s.start(t)
    s.stop(t+d+0.01)
  }
  play(name) {
    if(!this.ac || this.muted)return
    if((this.stamp??this.ac.currentTime)-(this.last[name]??-1)<.036)return
    this.last[name]=this.stamp??this.ac.currentTime
    const b = (...args)=>this.tone(...args)
    const noise=(duration,strength,delay=0)=>b(1,1,duration,'noise',strength,delay)
    switch(name) {
      case 'speak':
        for(let i=0;i<4;i++)b([214,260,227,180][i],186,.087,'triangle',.32,i*.075)
        break
      case 'guide':
        for(let i=0;i<5;i++)b([327,388,291,386,270][i],245,.074,'sawtooth',.083,i*.059)
        break
      case 'growl':
        b(94,121,.19,'sawtooth',.17);b(113,73,.23,'sawtooth',.17,.2)
        break
      case 'plea':
        b(252,336,.24,'triangle',.31);b(288,190,.55,'triangle',.24,.26)
        break
      case 'ai':
        for(let i=0;i<5;i++)b([412,545,412,655,820][i],472,.097,'square',.087,i*.081)
        break
      case 'cat':
        b(630,974,.106,'triangle',.44);b(920,486,.21,'triangle',.36,.088)
        b(1070,648,.17,'sine',.13,.093)
        break
      case 'wind':
        for(let i=0;i<39;i++){
          noise(.4,.027,.18*i)
          if(!(i%3))b(365+11*Math.sin(i),314,.79,'sine',.036,i*.18)
        }
        break
      case 'collapse':
        for(let i=0;i<13;i++){
          b(97+i*5,26,.53,'sine',.91-i*.05,.058*i)
          noise(.39,.64-.04*i,.067*i)
          b(51,24,1.41,'triangle',.095,.07*i)
        }
        break
      case 'portal':
        for(let i=0;i<14;i++){
          const note=[147,220,294,370,440,587,740][i%7]*(i<7?1:2)
          b(note,note,1.62,'sine',.44,i*.093)
          b(note*1.005,note*1.004,1.36,'triangle',.23,i*.093)
        }
        break
      case 'warn': b(145,486,.15,'sawtooth',.14);b(348,530,.23,'triangle',.18,.09);break
      case 'rush': noise(.34,.36);b(84,385,.41,'sawtooth',.25);break
      case 'slime': for(let i=0;i<5;i++)b(240-i*25,432,.072,'sine',.38,.063*i);break
      case 'steam':noise(.39,.22);b(540,803,.23,'sine',.15);break
      case 'room':[392,493,587].forEach((n,i)=>b(n,n,.24,'triangle',.38,i*.057));break
      case 'boss':[65,98,123,130].forEach((n,i)=>b(n,n*.96,.88,'sawtooth',.26,i*.17));break
      case 'empty':b(139,120,.18,'square',.17);break
      case 'break':b(365,1220,.12,'square',.18);b(850,177,.33,'triangle',.31,.082);noise(.24,.42);break
      case 'achievement':[659,988,784,1175].forEach((n,i)=>b(n,n,.21,'square',.12,i*.075));break
      case 'smack': b(246,40,.138,'triangle',.99);b(120,38,.19,'sine',.68);noise(.109,.46);break
      case 'throw':b(291,651,.14,'triangle',.28);noise(.14,.16);break
      case 'missile':
        b(1020,130,.29,'whoosh',.68)
        b(830,277,.18,'triangle',.22)
        b(1109,554,.1,'sine',.06,.018)
        break
      case 'crash':b(162,38,.49,'triangle',.93);noise(.36,.55);break
      case 'foot': noise(.03,.038);b(130,44,.05,'sine',.2);break
      case 'land': noise(.075,.13);b(119,33,.12,'sine',.46);break
      case 'crate':noise(.17,.41);b(147,62,.105,'square',.28);break
      case 'menu': b(590,800,.09); break
      case 'start': case 'clear': [294,440,587,740,880].forEach((n,i)=>b(n,n,.24,'square',.17,i*.075));break
      case 'hit': b(170,34,.12,'triangle',.85);b(1,1,.065,'noise',.3);break
      case 'hurt': b(250,47,.21,'sawtooth',.35);break
      case 'blast': b(115,21,.33,'triangle',.99);b(1,1,.33,'noise',.62);break
      case 'bolt': b(1100,280,.10,'square',.115); break
      case 'jump': b(230,680,.14,'triangle',.42);break
      case 'swing': b(1,1,.06,'noise',.08);break
      case 'pick': b(659,659,.1);b(988,988,.2,'square',.18,.07);break
      case 'ko': [370,277,207,147].forEach((n,i)=>b(n,n/2,.42,'triangle',.6,i*.145));break
    }
  }
  // Schedule a few milliseconds ahead on the audio clock, so percussion stays
  // on time even when a heavy animation frame runs late.
  music(dt,boss,area=0) {
    if(!this.ac||this.muted)return
    const now=this.stamp??this.ac.currentTime
    const theme=boss?3:area<3?0:area<6?1:2
    if(this.theme!==theme){
      this.theme=theme
      this.step=0
      this.next=now
    }
    if(!this.next||this.next<now-.18)this.next=now
    const beat=15/[124,133,139,149][theme]
    while(this.next<now+.07){
      const delay=Math.max(0,this.next-now)
      this.note(this.step++,theme,delay,beat)
      this.next+=beat
    }
  }
  note(step,theme,delay,beat){
    const n=step%16, bar=(step>>4)%32,part=bar>>3
    const b=(a,z,d,kind,vol,dt=0)=>this.tone(a,z,d,kind,vol,delay+dt)
    const midi=m=>440*Math.pow(2,(m-69)/12)
    const tonic=[38,40,36,37][theme]
    const chords=[
      [0,0,8,10,0,3,10,-2],
      [0,0,3,5,0,0,-2,-4],
      [0,5,3,10,8,5,3,-2],
      [0,1,0,-2,0,6,5,1]
    ][theme]
    const root=tonic+chords[(bar+(part===2?4:0))%8]
    const riff=[
      [0,7,12,10,7,3,5,7], [0,12,7,3,0,10,12,7],
      [12,10,7,5,7,3,0,7], [0,1,0,7,6,7,12,1]
    ][theme]
    const pulse=bar%8===7
    const kick=[0,6,10,theme===1?11:14].includes(n)||theme===3&&n===8
    if(kick){
      b(146,40,.139,'sine',.67)
      b(1,1,.026,'noise',.132)
    }
    if(n===4||n===12||pulse&&[13,14,15].includes(n)){
      b(205,90,.105,'triangle',.48)
      b(1,1,.154,'noise',.155)
    }else if(n%2===0||theme===3){
      b(1,1,n%8===2?.076:.046,'noise',n%2?.025:.063)
    }
    if(!n&&bar%8===0)b(1,1,.33,'noise',.117)
    if([0,3,5,6,8,10,11,14].includes(n)){
      const f=midi(root+([3,11].includes(n)?12:n===14?7:0))
      b(f,f,beat*1.84,'triangle',.51)
      b(f*1.006,f*1.006,beat*1.38,'sawtooth',.078)
    }
    if(n===0||n===(theme===1?7:8)){
      const chord=midi(root+12)
      b(chord,chord,beat*4.2,'sawtooth',.054)
      b(chord*1.5,chord*1.5,beat*4.2,'square',.034)
    }
    // Alternating melodic phrases and an eight-bar half-time break.
    const pick=[0,2,3,6,8,11,12,14].indexOf(n)
    if(pick<0||part===2&&pick%2===1||bar%4===0&&n>7)return
    const interval=riff[(pick+(bar%2===0?0:3))%8]
    const pitch=midi(root+24+interval+(part===1?12:0))
    const span=[0,6,12].includes(n)?2.29:1.08
    b(pitch,pitch*(pulse&&n===14?.75:1),span*beat,part===2?'sine':'square',part===1?.041:.066)
    b(pitch*1.004,pitch,span*beat,'triangle',.127)
    b(pitch,pitch,beat*1.43,'triangle',.057,beat*3)
  }
}
