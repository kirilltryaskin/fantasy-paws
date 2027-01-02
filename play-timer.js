'use strict';
class PlayTimer {
  static key='agnesPlayTimer';

  constructor(storage){
    this.storage=storage;
  }
  static parse(raw){
    if(raw===null)return null;
    const saved=JSON.parse(raw);
    if(!Number.isInteger(saved?.minutes) || saved.minutes<1 || saved.minutes>180 ||
       !Number.isSafeInteger(saved.until) || saved.until<0 ||
       typeof saved.salt!=='string' || atob(saved.salt).length!==16 ||
       typeof saved.hash!=='string' || atob(saved.hash).length!==32){
      throw Error('Invalid timer data');
    }
    return saved;
  }
  state(){
    const saved=PlayTimer.parse(this.storage.getItem(PlayTimer.key));
    const active=!!saved?.until;
    const remaining=active?Math.max(0,saved.until-Date.now()):0;
    return {configured:!!saved,active,expired:active && remaining===0,remaining,minutes:saved?.minutes??30};
  }
  async set(minutes,pin){
    if(!Number.isInteger(minutes) || minutes<0 || minutes>180)throw RangeError('Invalid duration');
    if(typeof pin!=='string' || !/^\d{4,8}$/.test(pin))return false;
    const before=this.storage.getItem(PlayTimer.key);
    const saved=PlayTimer.parse(before);
    if(!saved && !minutes)return true;
    if(!globalThis.crypto?.subtle)throw Error('Web Crypto unavailable');
    const salt=saved?.salt??btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
    const bits=await crypto.subtle.deriveBits({
      name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0))
    },key,256);
    const hash=btoa(String.fromCharCode(...new Uint8Array(bits)));
    if(saved && saved.hash!==hash)return false;

    // Another tab may have set the first PIN or changed the limit while deriving the key.
    const save=()=>{
      if(this.storage.getItem(PlayTimer.key)!==before)throw Error('Timer changed');
      const until=minutes?Date.now()+minutes*60000:0;
      this.storage.setItem(PlayTimer.key,JSON.stringify({minutes:minutes||saved.minutes,until,salt,hash}));
      return true;
    };
    return globalThis.navigator?.locks?navigator.locks.request(PlayTimer.key,save):save();
  }
}
if(typeof module!=='undefined')module.exports=PlayTimer;
