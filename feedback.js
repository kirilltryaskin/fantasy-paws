'use strict';
class MeadowFeedback {
  constructor(vibrate) {
    this.vibrate=vibrate;
    this.nextStep=0;
    this.actionEnd=0;
  }
  pulse(pattern){
    try { return this.vibrate(pattern)!==false; } catch { return false; }
  }
  stop(){
    this.actionEnd=this.nextStep=0;
    this.pulse(0);
  }
  press(key,now){
    // Calling vibrate again interrupts the current pattern, even on the next frame.
    if(now<this.actionEnd)return;
    const paw=key==='paw',jump=key==='jump';
    const pattern=paw?[45,50,45]:jump?65:32;
    if(!this.pulse(pattern))return;
    if(paw||jump)this.actionEnd=now+(paw?140:65);
    this.nextStep=now+(paw?205:jump?150:285);
  }
  tick(game,now){
    if(game.events.includes('paw')){
      this.press('paw',now);
    }else if(game.events.some(event=>event==='jump'||event==='bounce'||event==='boost')){
      this.press('jump',now);
    }else if(game.p.ground && game.p.vx && !game.recoil && !game.question && now>=this.nextStep){
      this.pulse(24);
      this.nextStep=now+285;
    }
  }
}
const recordKeys=['meadowRecords','forestRecords','skyRecords','yarnRecords','amberRecords','windRecords','honeyRecords'];
function readRecords(storage,level=0){
  try{
    const old=level===0?Number(storage.meadowStars):0;
    const saved=JSON.parse(storage[recordKeys[level]]||'{}');
    const duration=v=>Number.isSafeInteger(v)&&v>0?v:null;
    const stars=v=>Number.isInteger(v)&&v>=0&&v<=12?v:0;
    // Preserve completed short routes (including wins with zero stars).
    // Only times recorded on the longer route can compete with new times.
    const short=saved?.route===2?saved.short:saved;
    const archive={fast:duration(short?.fast),full:duration(short?.full)};
    return {route:2,short:archive,stars:Math.max(stars(old),stars(saved?.stars)),
      fast:saved?.route===2?duration(saved.fast):null,
      full:saved?.route===2?duration(saved.full):null};
  }catch{return {stars:0,fast:null,full:null}}
}
// Records are written only at the finish. Older saves can have stars alone.
// Only a contiguous run of wins counts, even with records from the open demo.
function nextLevel(records){
  return records.findIndex(r=>!r.fast && !r.full && !r.stars && !r.short?.fast && !r.short?.full);
}
function canStart(records,index){
  const next=nextLevel(records);
  return Number.isInteger(index) && index>=0 && index<records.length && (next===-1 || index<=next);
}
function recordWin(previous,stars,elapsed){
  const ms=Math.max(1,Math.round(elapsed));
  return {route:2,short:previous.short,stars:Math.max(previous.stars,stars),fast:Math.min(previous.fast||Infinity,ms),
    full:stars===12?Math.min(previous.full||Infinity,ms):previous.full};
}
function clockText(ms){
  if(!ms)return '—';
  const tenths=Math.round(ms/100);
  return Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+','+tenths%10;
}
