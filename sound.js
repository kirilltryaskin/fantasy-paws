'use strict';
// У каждого противника своя запись. События и варианты описаны в docs/enemy-audio.md.
const enemyClips={
  blob:'rush',       // Ворчун — низкий рывок
  spike:'roll',      // Колючка — перекат иголок
  cloud:'thunder',   // Туча — гром при разряде
  pin:'sneeze',      // Пыхтя — вдох и чих
  cat:'cat-meow',    // Путаник — мяуканье перед прыжком
  wind:'wind-gust',  // Вжух — свист порыва
  bee:'bee-dive'     // Жужа — жужжание в выпаде
};

// Buffer whole clips so looping works offline without HTTP range requests.
const sound = (() => {
  let context, music, pending, noise, enabled=true, playing=false, effectsRequested=false;
  const themes=['meadow','forest','tower','yarn','amber','wind','honey'];
  let theme=themes[0];
  let lastStar=-1, chain=0, stepAt=0, effects;
  const motionState=new WeakMap();
  const active=new Set();
  const clips={};
  const audioChanged=()=>document.dispatchEvent(new Event('gameaudiochange'));
  async function decode(name,signal){
    const response=await fetch('audio/'+name+'.mp3',{signal});
    if(!response.ok)throw Error(response.status);
    return context.decodeAudioData(await response.arrayBuffer());
  }
  async function load(name){
    try{clips[name]=await decode(name)}
    catch(error){console.warn('Звук недоступен',name,error)}
  }
  function musicLevel(){
    if(context?.state!=='running')return;
    const audible=enabled && playing;
    if(!music){
      if(audible && !pending)loadMusic(theme);
      return;
    }
    const gain=music.output.gain;
    gain.cancelScheduledValues(context.currentTime);
    gain.setTargetAtTime(audible ? .21 : 0,context.currentTime,.045);
  }
  async function loadMusic(name){
    const request=pending=new AbortController();
    try{
      const buffer=await decode(name,request.signal);
      // Changing chapters can also happen while decodeAudioData is running.
      if(request.signal.aborted)return;
      const source=context.createBufferSource(),output=context.createGain();
      source.buffer=buffer;
      source.loop=true;
      output.gain.value=0;
      source.connect(output).connect(context.destination);
      source.onended=()=>{source.disconnect();output.disconnect()};
      source.start();
      music={source,output};
      musicLevel();
      audioChanged();
    }catch(error){
      if(request.signal.aborted)return;
      console.warn('Музыка недоступна',name,error);
      if(name!==themes[0])loadMusic(themes[0]);
    }finally{
      if(pending===request)pending=null;
    }
  }
  function setLevel(index){
    const next=themes[index]||themes[0];
    if(next===theme)return;
    theme=next;
    pending?.abort();
    pending=null;
    if(music){
      const now=context.currentTime,gain=music.output.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(0,now,.03);
      music.source.stop(now+.18);
      music=null;
    }
    musicLevel();
  }
  function unlock(withEffects=true){
    if(!window.AudioContext)return;
    if(!context){
      context=new AudioContext();
      context.addEventListener('statechange',()=>{
        musicLevel();
        audioChanged();
      });
      noise=context.createBuffer(1,Math.ceil(context.sampleRate*.25),context.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      effects=context.createGain();
      effects.connect(context.destination);
      effects.gain.value=enabled?1:0;
      musicLevel();
    }
    if(withEffects && !effectsRequested){
      effectsRequested=true;
      for(const name of ['whistle','clap','snap','bell','kiss','bark','paws','boots','drift','sneakers','needles','tunnel','puppy',...Object.values(enemyClips)])load(name);
    }
    if(withEffects && context.state!=='running')context.resume().catch(()=>{});
  }
  function envelope(source,volume,start,duration){
    const gain=context.createGain();
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.linearRampToValueAtTime(volume,start+.007);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(gain).connect(effects);
  }
  function slide(a,b,d,v,delay=0,type='sine'){
    const osc=context.createOscillator(),t=context.currentTime+delay;
    osc.type=type;
    osc.frequency.setValueAtTime(a,t);
    osc.frequency.exponentialRampToValueAtTime(b,t+d);
    envelope(osc,v,t,d);
    osc.start(t);osc.stop(t+d);
  }
  function rustle(hz,d,v){
    const src=context.createBufferSource(),filter=context.createBiquadFilter(),t=context.currentTime;
    src.buffer=noise;filter.type='lowpass';filter.frequency.value=hz;
    src.connect(filter);envelope(filter,v,t,d);
    src.start(t);src.stop(t+d);
  }
  function sample(name,volume,rate=1,delay=0,offset=0,duration){
    const clip=clips[name];
    if(!clip)return;
    const src=context.createBufferSource(), gain=context.createGain();
    src.buffer=clip;
    src.playbackRate.value=rate;
    const at=context.currentTime+delay;
    const length=Math.min(duration??Infinity,(clip.duration-offset)/rate);
    gain.gain.setValueAtTime(volume,at);
    gain.gain.setValueAtTime(volume,at+Math.max(0,length-.03));
    gain.gain.linearRampToValueAtTime(0,at+length);
    src.connect(gain).connect(effects);
    active.add(src);
    src.onended=()=>active.delete(src);
    src.start(at,offset);
    src.stop(at+length);
    return gain;
  }
  // Pace the steps by actual travel. A stopped character never generates footsteps.
  function motion(g){
    if(!context||!playing||!enabled)return;
    const {p,dog}=g;
    const now=context.currentTime;
    function state(actor){
      if(!motionState.has(actor))motionState.set(actor,{x:actor.x,travel:0,next:0});
      return motionState.get(actor);
    }
    const hero=state(p), friend=state(dog);
    // Match the four stitches and the pause in render.knitting.
    const stitch=g.rest>=2.8 && !g.canChoose && !g.weave && !g.question
      ? Math.floor((g.rest-2.8)/.63) : -1;
    if(stitch!==hero.stitch && stitch>=0 && stitch%5<4)
      sample('needles',.12,stitch%2?1.12:1,0,0,.14);
    hero.stitch=stitch;
    if(g.dad){
      const d=g.dad, m=state(d);
      // Cross the pose boundary once, even on a slow frame.
      const previous=m.pose===d.action?m.age:-1;
      const at=t=>previous<t && d.t>=t;
      if(d.action==='run'){
        if(Math.floor(previous*5)!==Math.floor(d.t*5) && d.opacity>.15)
          sample('boots',.19*d.opacity,m.left ? .86 : .95);
        m.left=Math.floor(d.t*5)%2;
      }else if(d.action==='wink' && at(.46)){
        sample('snap',.36,1.3,0,0,.105);
        sample('bell',.23,1.34,.04);
      }else if(d.action==='kiss' && at(.72))sample('kiss',.48);
      else if(d.action==='thumb' && at(.12))sample('bell',.34);
      else if(d.action==='wave' && at(.12))sample('drift',.15,1.45);
      else if(d.action==='pet' && (at(.16)||at(.64)||at(1.12)))rustle(1350,.17,.14);
      else if(d.action==='assist' && at(.03))sample('boots',.15,.74);
      m.pose=d.action;m.age=d.t;
    }
    const step=Math.floor(p.stride/Game.agnesStepDistance);
    if(p.ground && p.vx && now>=stepAt && step>(hero.step??0)){
      stepAt=now+.14;
      sample('sneakers',.14,step%2?.93:1.06);
      rustle(1400,.07,.07);
    }
    hero.step=step;
    const proximity=!g.hasDog||dog.away?0:dog.chasing?Math.max(0,1-Math.abs(dog.x-p.x)/620):1;
    if(proximity && dog.leap && !friend.leap)sample('drift',.095*proximity,1.55);
    if(proximity && !dog.leap && friend.leap && dog.ground)sample('paws',.16*proximity,.85,0,0,.12);
    friend.leap=proximity && dog.leap;
    if(proximity && dog.ground && Math.abs(dog.vx)>26 && dog.stride-friend.travel>=39 && now>=friend.next){
      friend.travel=dog.stride;
      friend.next=now+.15;
      sample('paws',.105*proximity,1.12,0,friend.left ? .2 : 0,.14);
      friend.left=!friend.left;
    }
    for(const e of g.enemies){
      const m=state(e);
      const volume=Math.max(0,1-Math.abs(e.x-p.x)/420);
      const distance=Math.abs(e.x-m.x);
      m.x=e.x;
      if(e.dead||e.stun||!volume||e.action!=='roll'){
        if(m.roll){
          m.roll.gain.cancelScheduledValues(now);
          m.roll.gain.setTargetAtTime(0,now,.012);
          m.roll=null;
        }
      }
      if(e.dead||e.stun||!volume)continue;
      if(e.type==='cloud'){
        // A passing breeze follows the idle bob, independent of the attack clock.
        const bob=Math.floor((g.time*3+Math.PI/2)/(2*Math.PI));
        if(m.bob!==undefined && m.bob!==bob && !e.bolt)sample('drift',.085*volume,.62);
        m.bob=bob;
      }else if(e.action==='roll'){
        if(!m.roll && clips[enemyClips.spike]){
          m.roll=sample(enemyClips.spike,.52*volume,.47/Math.max(.35,e.timer));
          slide(171,65,.2,.04*volume);
        }
      }else if(e.action==='patrol'||e.action==='chase'){
        m.travel+=distance;
        if(m.travel>=25 && now>=m.next){
          m.next=now+.19;
          m.travel=0;
          if(e.type==='cat')sample('paws',.1*volume,1.3,0,m.left?.2:0,.14);
          else if(e.type==='spike')sample('boots',.16*volume,m.left?1.12:.94);
          else sample('sneakers',.15*volume,m.left ? .64 : .55);
          m.left=!m.left;
        }
      }
    }
  }
  function effect(name){
    if(!context||!enabled)return;
    const now=context.currentTime;
    switch(name){
      case 'needles':sample('needles',.42);break;
      case 'rollAway':sample(enemyClips.spike,.38,.8);break;
      case 'patter':sample('paws',.23);break;
      case 'plop':slide(360,85,.18,.1);rustle(740,.2,.24);break;
      case 'barkBelow':sample('bark',.31,.76);break;
      case 'chaseBark':sample('bark',.38,1.09);break;
      case 'farBark':sample('bark',.17,.9);break;
      case 'backBark':sample('bark',.43,1.03);break;
      case 'tunnel':sample('tunnel',.79,.96);sample('drift',.18,.74);break;
      case 'drizzle':slide(770,2300,.48,.036);slide(1050,2620,.39,.026,.13);break;
      case 'puppy':sample('puppy',.33);break;
      case 'stitch':sample('needles',.27,1.25,0,0,.24);slide(420,930,.12,.064);break;
      case 'unravel':sample('roll',.34,1.32);slide(360,145,.31,.069);break;
      // The clip contains two separate sounds. Trigger the burst on the
      // same frame as the retracting pins, including an early bark.
      case 'inhale':sample(enemyClips.pin,.38,1,0,.035,.205);break;
      case 'sneeze':sample(enemyClips.pin,.5,1,0,.465);break;
      case 'refuse':sample('bark',.23,1.2,0,0,.25);break;
      case 'meow':sample(enemyClips.cat,.37,1.08);break;
      case 'tick':slide(580,940,.069,.083,0,'triangle');break;
      case 'stamp':rustle(1100,.11,.21);slide(236,120,.122,.115);break;
      case 'dadWave':sample('drift',.15,1.45);break;
      case 'dadKiss':sample('kiss',.48);break;
      case 'dad':
        if(clips.clap)sample('clap',.46);
        else slide(480,740,.15,.058);
        break;
      case 'boost':rustle(1100,.18,.14);slide(180,980,.3,.085,0,'triangle');break;
      case 'bounce':slide(155,740,.21,.095,0,'triangle');slide(540,980,.12,.045,.12);break;
      case 'stun':slide(690,270,.14,.08);slide(435,300,.12,.05,.1);break;
      case 'land':rustle(890,.16,.29);slide(150,56,.115,.083);stepAt=now+.16;break;
      case 'jump':slide(245,645,.19,.09);rustle(1600,.13,.09);break;
      case 'paw':
        sample('whistle',.38);
        sample('drift',.13,1.3);
        if(clips.bark)sample('bark',.54,1,clips.whistle ? .45 : .08);
        else slide(260,97,.14,.08,0,'triangle');
        break;
      case 'star': {
        chain=now-lastStar<.68?(chain+1)%3:0;lastStar=now;
        const hz=[795,1000,1190][chain];
        slide(hz,hz*1.04,.26,.092);slide(hz*2,hz*2.02,.16,.034,.04);break;
      }
      case 'hop':slide(155,430,.16,.071,0,'triangle');break;
      case 'thunder':
        sample(enemyClips.cloud,.87,.91);
        rustle(3700,.085,.29);
        rustle(490,.24,.58);
        slide(173,46,.42,.16,0,'triangle');
        slide(99,43,.4,.085,.14,'triangle');
        break;
      case 'blobRush':
        sample(enemyClips.blob,.42,.86);
        slide(185,69,.23,.09,0,'triangle');
        break;
      case 'windInhale':rustle(1600,.23,.17);slide(435,820,.31,.026);break;
      case 'windGust':
        sample(enemyClips.wind,.51,.73);
        rustle(3200,.24,.22);
        break;
      // Falling drops accelerate over the 0.6 s pour. The lunge is a separate attack.
      case 'honeyPour':
        slide(340,750,.13,.057);
        slide(285,610,.15,.07,.24);
        slide(210,480,.16,.076,.42);
        break;
      case 'honeyPlop':slide(245,78,.2,.13);slide(185,365,.1,.065,.09);break;
      case 'beeDive':sample(enemyClips.bee,.57,1.08);break;
      case 'hit':rustle(1400,.19,.31);slide(280,52,.36,.15,0,'triangle');break;
      case 'stomp':sample('sneakers',.27,.68);slide(178,72,.14,.12);break;
      case 'defeat':slide(380,75,.14,.115);slide(625,1150,.16,.07,.07);break;
      case 'won':slide(450,1650,.64,.09);slide(895,1990,.51,.045,.12);break;
      case 'lost':slide(335,69,.65,.085,0,'triangle');break;
      case 'wipe':rustle(1100,.22,.13);break;
      case 'run':sample('sneakers',.19,1.08,0,0,.14);break;
    }
  }
  return {unlock,effect,motion,setLevel,
    get running(){return context?.state==='running'},
    get musicPlaying(){return enabled && playing && !!music && context?.state==='running'},
    setPlaying(value){
      if(!value && playing)for(const src of active)src.stop();
      playing=value;musicLevel();
    },
    setEnabled(value){
      enabled=value;
      if(effects)effects.gain.setTargetAtTime(value?1:0,context.currentTime,.008);
      musicLevel();
    }
  };
})();
