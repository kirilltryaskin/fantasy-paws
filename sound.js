'use strict';
// Buffer whole clips so looping works offline without HTTP range requests.
const sound = (() => {
  let context, music, musicGain, noise, enabled=true, playing=false;
  let lastStar=-1, chain=0, stepAt=0;
  const clips={};
  function musicLevel(){
    if(!musicGain)return;
    const gain=musicGain.gain;
    gain.cancelScheduledValues(context.currentTime);
    gain.setTargetAtTime(enabled && playing ? .21 : 0,context.currentTime,.045);
  }
  async function load(name){
    try{
      const response=await fetch('audio/'+name+'.mp3');
      if(!response.ok)throw Error(response.status);
      clips[name]=await context.decodeAudioData(await response.arrayBuffer());
      if(name==='meadow'){
        music=context.createBufferSource();
        music.buffer=clips.meadow;
        music.loop=true;
        musicGain=context.createGain();
        musicGain.gain.value=0;
        music.connect(musicGain).connect(context.destination);
        music.start();
        musicLevel();
      }
    }catch(error){console.warn('Звук недоступен',name,error)}
  }
  function unlock(){
    if(!window.AudioContext)return;
    if(!context){
      context=new AudioContext();
      noise=context.createBuffer(1,Math.ceil(context.sampleRate*.25),context.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      load('bark');load('meadow');
    }
    if(context.state==='suspended')context.resume().catch(()=>{});
  }
  function envelope(source,volume,start,duration){
    const gain=context.createGain();
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.linearRampToValueAtTime(volume,start+.007);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(gain).connect(context.destination);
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
  function effect(name){
    if(!context||!enabled)return;
    const now=context.currentTime;
    switch(name){
      case 'tick':slide(580,940,.069,.083,0,'triangle');break;
      case 'stamp':rustle(1100,.11,.21);slide(236,120,.122,.115);break;
      case 'step':
        if(now>=stepAt){rustle(1350,.075,.09);stepAt=now+.19}
        break;
      case 'bounce':slide(155,740,.21,.095,0,'triangle');slide(540,980,.12,.045,.12);break;
      case 'stun':slide(690,270,.14,.08);slide(435,300,.12,.05,.1);break;
      case 'land':rustle(890,.16,.29);slide(150,56,.115,.083);stepAt=now+.16;break;
      case 'jump':slide(245,645,.19,.09);rustle(1600,.13,.09);break;
      case 'paw': {
        rustle(2100,.18,.15);
        if(!clips.bark){slide(260,97,.14,.08,0,'triangle');break}
        const src=context.createBufferSource(),gain=context.createGain();
        src.buffer=clips.bark;gain.gain.value=.54;
        src.connect(gain).connect(context.destination);
        src.start(now+.08);
        break;
      }
      case 'star': {
        chain=now-lastStar<.68?(chain+1)%3:0;lastStar=now;
        const hz=[795,1000,1190][chain];
        slide(hz,hz*1.04,.26,.092);slide(hz*2,hz*2.02,.16,.034,.04);break;
      }
      case 'alert':slide(135,258,.22,.07,0,'triangle');break;
      case 'hop':slide(155,430,.16,.071,0,'triangle');break;
      case 'thunder':rustle(410,.24,.55);slide(118,39,.32,.11,0,'triangle');break;
      case 'rush':rustle(2400,.24,.21);break;
      case 'hit':rustle(1400,.19,.31);slide(280,52,.36,.15,0,'triangle');break;
      case 'defeat':slide(380,75,.14,.115);slide(625,1150,.16,.07,.07);break;
      case 'won':slide(450,1650,.64,.09);slide(895,1990,.51,.045,.12);break;
      case 'lost':slide(335,69,.65,.085,0,'triangle');break;
    }
  }
  return {unlock,effect,
    setPlaying(value){playing=value;musicLevel()},
    setEnabled(value){enabled=value;musicLevel()}
  };
})();
