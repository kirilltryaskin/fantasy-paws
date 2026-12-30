'use strict';
class MeadowFeedback {
  constructor(vibrate) {
    this.vibrate=vibrate;
    this.nextStep=0;
    this.barkEnd=0;
  }
  pulse(pattern){
    try { this.vibrate(pattern); } catch { /* Optional device feature. */ }
  }
  tick(game,now){
    if(game.events.includes('paw')){
      this.pulse([28,52,32]);
      this.barkEnd=now+112;
      this.nextStep=now+180;
    }else if(game.events.includes('jump') || game.events.includes('bounce')){
      if(now<this.barkEnd)return;
      this.pulse(36);
    }else if(game.p.ground && game.p.vx && now>=this.nextStep){
      this.pulse(10);
      this.nextStep=now+320;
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
