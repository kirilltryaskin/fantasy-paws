'use strict';
const $ = s=>document.querySelector(s);
const menu=$('#menu'), hud=$('#hud'), paw=$('[data-key=paw]');
const version=document.querySelector('meta[name="game-version"]')?.content;
if(version){
  const label=document.createElement('small');
  label.id='buildVersion';
  label.innerHTML=ink('Сборка '+version.slice(0,8).toUpperCase(),{color:'#fff3ce',outline:'#462517',weight:.16});
  menu.append(label);
}
const portrait=matchMedia('(orientation:portrait)');
let game=new Game(), mode='loading', time=0, last=0, muted=!opening.enabled, elapsed=0, storage;
try { storage=window.localStorage; } catch {}
const playTimer=new PlayTimer(storage);
const levels=['Солнечный луг','Лес светлячков','Небесная башня','Долина петелек','Янтарные скалы','Буквы на ветру','Медовая переправа'];
const records=levels.map((_,i)=>readRecords(storage,i));
const feedback=new MeadowFeedback(pattern=>navigator.vibrate?.(pattern));
const pressed=new Map(), taps=new Set();

const {unlock,effect}=sound;
const soundButton=$('#sound');
const menuHasMusic=()=>mode==='home'||mode==='choose'||mode==='recordsPage';
const soundOn=()=>!muted && (opening.audible || (!opening.showing && sound.running));
function soundIcon(){
  const enabled=soundOn();
  if(soundButton.getAttribute('aria-pressed')===String(enabled))return;
  soundButton.innerHTML='<svg viewBox="0 0 32 32"><path d="M2 11h6L17 4v24l-9-7H2Z"/><path stroke="currentColor" fill="none" stroke-width="3" d="'+
    (enabled?'M21 10q6 6 0 12M25 5q10 11 0 22':'M21 11l9 10m0-10-9 10')+'"/></svg>';
  soundButton.setAttribute('aria-pressed',String(enabled));
  soundButton.title=enabled?'Выключить звук':'Включить звук';
}
function menuMusic(){
  const play=menuHasMusic() && !opening.showing && !document.hidden;
  if(play)sound.setLevel(0);
  sound.setPlaying(play);
  if(play && !muted)unlock(false);
  soundIcon();
}
document.addEventListener('gameaudiochange',()=>{
  if(menuHasMusic() && !opening.showing && sound.musicPlaying)opening.stop();
  soundIcon();
});
$('main').addEventListener('studioend',menuMusic);
document.addEventListener('visibilitychange',()=>{if(menuHasMusic())menuMusic()});
sound.setEnabled(!muted);
soundIcon();
soundButton.onclick=()=>{
  muted=soundOn();
  try{storage?.setItem('agnesSoundMuted',String(muted))}catch{}
  sound.setEnabled(!muted);
  opening.setEnabled(!muted);
  if(!muted){unlock();effect('star')}
  soundIcon();
};
document.addEventListener('click',event=>{
  if(!event.isTrusted || muted || event.target.closest('#sound'))return;
  opening.play();
  unlock();
});
// Puzzle targets live on the canvas. In portrait the stage is rotated clockwise.
let gesture=null;
function hitItem(e){
  const r=hud.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  return game.scenery.hit(game.question||game.nearScale,844*(portrait.matches?y:x),390*(portrait.matches?1-x:y));
}
function releaseItem(){
  if(gesture)gesture.q.hover=null;
  gesture=null;
}
hud.addEventListener('pointerdown',e=>{
  if(mode!=='play'||!(game.question||game.nearScale)||!e.isPrimary||e.button!==0||e.target!==hud)return;
  const index=hitItem(e);
  if(index<0)return;
  hud.setPointerCapture(e.pointerId);
  gesture={q:game.question||game.nearScale,id:e.pointerId};
  gesture.q.hover=index;
});
hud.addEventListener('pointermove',e=>{
  if(gesture?.id===e.pointerId && (gesture.q!==(game.question||game.nearScale)||hitItem(e)!==gesture.q.hover))releaseItem();
});
hud.addEventListener('pointerup',e=>{
  if(gesture?.id!==e.pointerId)return;
  if(gesture.q===(game.question||game.nearScale) && hitItem(e)===gesture.q.hover){
    game.chooseItem(gesture.q.hover);
    effect('tick');feedback.press('tap',performance.now());
  }
  releaseItem();
});
for(const event of ['pointercancel','lostpointercapture'])hud.addEventListener(event,e=>{
  if(gesture?.id===e.pointerId)releaseItem();
});
// A real tap unlocks fullscreen. Let the button start audio first and respect manual exit.
document.addEventListener('click',async function enterGameScreen(event){
  if(!event.isTrusted)return;
  document.removeEventListener('click',enterGameScreen);
  if(document.fullscreenElement || document.webkitFullscreenElement ||
     matchMedia('(display-mode: fullscreen)').matches || navigator.standalone)return;
  const root=document.documentElement;
  try{
    if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
    else root.webkitRequestFullscreen?.();
  }catch{
    // Restricted browsers keep the existing rotated playfield and touch controls.
  }
});
function clearInput(){
  releaseItem();
  pressed.clear();taps.clear();
  document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'));
}
document.addEventListener('click',event=>{
  if(event.target.closest('button:not([data-key]):enabled'))feedback.press('tap',performance.now());
});
for(const button of document.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{
    if(mode!=='play'||button.hidden)return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    const key=button.dataset.key;
    // Fire directly in the touch gesture. The game loop still covers buffered jumps.
    const unavailable=key==='paw'&&game.cooldown || key==='jump'&&!game.p.ground;
    feedback.press(unavailable?'tap':key,performance.now());
    if(key!=='dad')pressed.set(e.pointerId,key);
    taps.add(key);
    button.classList.add('down');
  };
  button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>{
    pressed.delete(e.pointerId);
    if(![...pressed.values()].includes(button.dataset.key))button.classList.remove('down');
  };
}
const dadButton=$('[data-key=dad]');
const yarnChoice=$('#yarnChoice');
const stitchNames=['сердечко','круг'];
for(const button of yarnChoice.children){
  button.onclick=()=>{
    if(mode==='play' && game.canChoose)taps.add(button.dataset.yarn);
  };
}
document.oncontextmenu=e=>e.preventDefault();
const book=$('#book');
const icons={
  back:'M15 3L1 16L15 29V21H30V11H15Z',
  erase:'M1 16L11 4H31V28H11ZM5 16L13 7H28V25H13ZM13 12L15 10L19 14L23 10L25 12L21 16L25 20L23 22L19 18L15 22L13 20L17 16Z',
  lock:'M6 13V10A10 10 0 0 1 26 10V13H28Q30 13 30 16V28Q30 31 27 31H5Q2 31 2 28V16Q2 13 6 13ZM11 13H21V10A5 5 0 0 0 11 10ZM14 23V27H18V23A3.5 3.5 0 1 0 14 23Z',
  play:'M8 4Q6 3 6 6V26Q6 29 9 28L27 17Q29 16 27 15Z',
  home:'M2 14L16 2L30 14V17H26V29H19V20H13V29H6V17H2Z',
  repeat:'M6 5V1L0 9L10 12L9 8A10 10 0 1 1 6 19H1A15 15 0 1 0 6 5',
  cup:'M7 3H25V5H31Q31 16 23 17Q22 21 18 22V25L24 27V30H8V27L14 25V22Q10 21 9 17Q1 16 1 5H7ZM7 8H4Q5 13 8 14ZM25 8L24 14Q27 13 28 8Z',
  clock:'M12 0H20V4H18V6L23 8L26 5L29 8L26 11A13 13 0 1 1 14 6V4H12ZM16 9A9.5 9.5 0 1 0 16 28A9.5 9.5 0 1 0 16 9ZM15 11H17L18 17L22 20L20 22L14 19Z',
  heart:'M16 29C-13 9 9 -4 16 8C23 -4 45 9 16 29Z'
};
const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 32 32"><path fill-rule="evenodd" d="'+icons[name]+'"/></svg>';
const cream='#fff4cc';
let anim=0;
function lettering(el,text){
  if(el.dataset.word===text)return;
  el.dataset.word=text;
  el.innerHTML=text?ink(text):'';
}
function page(state,title,content,actions){
  cancelAnimationFrame(anim);
  clearInput();
  if(mode==='home')$('main').classList.remove('premiere');
  if(mode==='play')feedback.stop();
  mode=state;hud.hidden=true;menu.hidden=false;soundButton.hidden=false;
  menuMusic();
  menu.className=state;
  book.innerHTML=(title?'<div class="banner">'+ink(title,{color:cream,playful:true,weight:.195})+'</div>':'')+content+'<div class="actions"></div>';
  if(state==='home'||state==='pause'){
    const back=state==='home'?home:pausePage;
    actions.push(['Таймер','clock',()=>timerMenu(back)]);
    const status=document.createElement('div');
    status.id='remaining';
    book.append(status);
    showRemaining();
  }
  for(const [label,symbol,action,major] of actions){
    const button=document.createElement('button');
    button.onclick=action;button.setAttribute('aria-label',label);
    if(major)button.className='major';
    button.innerHTML=(symbol?icon(symbol):'')+(major?ink(label,{weight:.18}):'');
    $('.actions').append(button);
  }
}
setInterval(()=>{if(mode==='pause'||mode==='home'||mode==='timer')showRemaining()},1000);
function home(){
  game=new Game();
  const logo=(word,color)=>ink(word,{playful:true,outline:'#fff2c6',weight:.227,color});
  page('home','', '<div class="logo">'+logo('Агнес','#c33120')+logo('и Клюква','#ba301c')+'</div>'+
    '<div class="subtitle">'+ink('в Стране фантазий',{color:cream,weight:.165})+'</div>',
    [['Играть','play',()=>timerState()?.expired?restPage():choose(false),true],['Мои рекорды','cup',()=>choose(true)]]);
}
const menuButton=['В меню','home',home];
function choose(scores){
  opening.stop();
  const next=nextLevel(records);
  const actions=[menuButton];
  if(!scores){
    if(next!==0)actions.push(['Сначала','repeat',()=>start(0),true]);
    if(next>=0)actions.push([next===0?'Начать':'Продолжить','play',()=>start(next),true]);
  }
  page('choose',scores?'Рекорды':'Куда идём?','<div class="places"></div>',actions);
  levels.forEach((name,i)=>{
    const button=document.createElement('button');
    const locked=!canStart(records,i);
    const current=i===next && !scores;
    button.disabled=locked;
    button.setAttribute('aria-label',name);
    if(current)button.setAttribute('aria-current','step');
    let caption='<i class="gold"></i>'+ink(records[i].stars+' / 12');
    if(locked)caption=ink(['','Пройди луг','Пройди лес','Пройди башню','Пройди долину','Пройди скалы','Пройди буквы'][i]);
    else if(current)caption=icon('play')+ink('Ты здесь');
    button.innerHTML='<span class="view"><b>'+ink(i+1)+'</b>'+
      (locked?'<span class="padlock">'+icon('lock')+'</span>':'')+'</span>'+
      '<span class="placeName">'+ink(name)+'</span><span class="best">'+caption+'</span>';
    button.onclick=()=>scores?historyPage(()=>choose(true),i):start(i);
    if(i>=4){
      const cover=document.createElement('canvas');
      cover.width=360;cover.height=200;
      [amber,wind,honey][i-4].thumbnail(cover);
      button.querySelector('.view').prepend(cover);
    }
    $('.places').append(button);
  });
  const places=$('.places');
  const current=places.querySelector('[aria-current]')||places.lastElementChild;
  places.scrollLeft=current.offsetLeft-places.clientWidth/2+current.offsetWidth/2;
}
function historyPage(back,index=game.level){
  const best=records[index];
  let lines='';
  for(const [label,value] of [['Звёзды',best.stars+' / 12'],['Время',clockText(best.fast)],['Все 12 звёзд',clockText(best.full)]]){
    lines+='<div class="line">'+ink(label)+ink(value)+'</div>';
  }
  page('recordsPage',levels[index],lines,[['Назад','',back,true]]);
}
const skip=$('#skip');
skip.innerHTML=icon('play')+icon('play');
let film=null, arrived=false;
const retrySounds=[[.68,'wipe'],[1.18,'wipe'],[1.68,'wipe'],
  [2.9,'run'],[3.09,'run'],[3.26,'run'],[3.43,'run'],[3.60,'run']];
// A discovery belongs to the species, even when it appears on another route.
const introductions={
  blob:[[1.06,'blobRush']], spike:[[1.06,'rollAway']], cloud:[[1.26,'thunder']],
  pin:[[.83,'inhale'],[1.26,'sneeze']], cat:[[.9,'meow'],[1.15,'patter']],
  wind:[[.56,'windInhale'],[1.06,'windGust']], bee:[[1.06,'honeyPour'],[1.66,'honeyPlop']]
};
const seen=new Set(), species=Object.keys(introductions);
for(const type of species){
  try{if(storage?.getItem('met.'+type))seen.add(type)}catch{}
}
function introduce(){
  const {p,dog}=game;
  if(seen.size===species.length || game.status!=='play' ||
     !p.ground || !p.vx || game.recoil || game.invuln || game.question || game.weave ||
     game.canChoose || game.dad || dog.dash || dog.chasing || game.jumpBuffer)return;
  const cam=game.cameraX();
  let target,nearest=455;
  for(const e of game.enemies){
    if(e.dead)continue;
    const dx=(e.x-p.x)*p.dir;
    // Keep the controls if a closer threat already needs the player's attention.
    if(Math.abs(dx)<145 && !e.stun)return;
    if(!introductions[e.type] || seen.has(e.type) || e.stun || e.bolt || e.action==='pour' || e.action==='stuck' || e.action==='gust' ||
       dx<160 || dx>nearest || e.x-cam<80 || e.x-cam>764)continue;
    target=e;nearest=dx;
  }
  if(!target)return;
  const type=target.type;
  feedback.stop();
  clearInput();
  menu.hidden=hud.hidden=$('#sound').hidden=true;
  mode='story';skip.hidden=false;
  film={type:'encounter',target,t:0,duration:2.6,sounds:introductions[type],done(){
    seen.add(type);
    try{storage?.setItem('met.'+type,'1')}catch{}
    resume();
  }};
}
function scene(type,done){
  cancelAnimationFrame(anim);
  clearInput();
  menu.hidden=hud.hidden=$('#sound').hidden=true;
  const retry=type==='retry', meet=type==='meet'||type==='meetDad';
  const greeting=type==='meetDad'
    ? {duration:3.05,sounds:[[.24,'dadWave'],[.56,'backBark'],[.86,'jump'],[1.48,'land'],[1.76,'dadKiss'],[2.34,'star']]}
    : {duration:2.45,sounds:[[.32,'backBark'],[.76,'patter'],[1.16,'star']]};
  unlock();sound.setPlaying(!retry);
  mode='story';skip.hidden=false;
  film={type,done,t:0,world:retry||meet?game:new Game(3),
    duration:meet?greeting.duration:retry?4:yarnStory.length[type],
    sounds:meet?greeting.sounds:retry?retrySounds:yarnStory.sounds[type]};
  last=performance.now();
}
function endScene(){
  if(!film)return;
  const {done,type}=film;
  film=null;skip.hidden=true;
  if(type==='fall')arrived=true;
  done();
}
skip.onclick=endScene;
function start(index){
  if(timerState()?.expired)return restPage(mode==='pause'?pausePage:home);
  if(!canStart(records,index))return choose(false);
  opening.stop();
  sound.setLevel(index);
  if(index===3 && !arrived)return scene('fall',()=>start(3));
  game=new Game(index);time=0;elapsed=0;resume();
}
const restart=()=>start(game.level);
function resume(){
  cancelAnimationFrame(anim);
  paw.hidden=!game.hasDog;
  dadButton.hidden=!game.canCallDad;
  clearInput();mode='play';menu.hidden=true;hud.hidden=false;$('#sound').hidden=true;
  unlock();sound.setPlaying(true);updateHud();last=performance.now();
}
function pause(){
  if(mode==='play')pausePage();
}
function pausePage(){
  page('pause','Пауза','',[menuButton,['Продолжить','play',resume,true],['Сначала','repeat',restart]]);
}
$('#pause').onclick=pause;
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
portrait.addEventListener('change',clearInput);
function finish(){
  if(game.status==='lost'){
    feedback.stop();
    return scene('retry',restart);
  }
  const i=game.level;
  records[i]=recordWin(records[i],game.count,elapsed);
  try{storage[recordKeys[i]]=JSON.stringify(records[i])}catch{}
  if(i===0)return scene('meet',()=>result(true));
  if(i===2){
    arrived=false;
    return scene('meetDad',()=>result(true));
  }
  if(i===3)return scene('blanket',()=>result(true));
  result(true);
}
const finaleSounds=[[.25,'run'],[.48,'run'],[.73,'patter'],[1.35,'jump'],[1.72,'star'],[2.15,'land'],[3.1,'drizzle']];
function finale(){
  cancelAnimationFrame(anim);
  clearInput();
  mode='ending';
  menu.hidden=hud.hidden=$('#sound').hidden=true;
  const end=document.createElement('button');
  end.id='ending';
  end.setAttribute('aria-label','Продолжение следует');
  const line=(word,color)=>ink(word,{playful:true,outline:'#392351',weight:.205,color});
  end.innerHTML='<span>'+line('Продолжение','#fff3cd')+line('следует','#ffcb50')+'</span>';
  $('main').append(end);
  end.onclick=()=>{end.remove();home()};
  sound.setPlaying(true);
  last=performance.now();
  time=matchMedia('(prefers-reduced-motion: reduce)').matches?4:0;
  paint.ending(time);
}
function result(animate){
  const more=game.level<levels.length-1;
  const actions=more?[menuButton]:[];
  const expired=timerState()?.expired;
  if(!expired)actions.push(['Ещё раз','repeat',restart]);
  actions.push(more && expired?['Перерыв','clock',()=>restPage(),true]:
    ['Далее','play',more?()=>start(game.level+1):finale,true]);
  actions.push(['Мои рекорды','cup',()=>historyPage(()=>result(false))]);
  page('won',more?'Ура!':'Победа!',
    '<div class="slots" aria-hidden="true">'+'<i></i>'.repeat(12)+'</div>'+
    '<div class="totals"><span id="sum"></span><span class="time">'+icon('clock')+ink(clockText(elapsed))+'</span></div>',
    actions);
  const stars=[...document.querySelectorAll('.slots i')], sum=$('#sum'), clock=$('.time');
  const instant=!animate||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startAt=performance.now()+340;
  let lit=0;
  lettering(sum,'0 / 12');
  function tally(now){
    const delta=instant?Infinity:now-startAt;
    const goal=Math.min(game.count,Math.max(0,Math.floor(delta/92)+1));
    while(lit<goal)stars[lit++].classList.add('lit');
    const text=lit+' / 12';
    if(sum.dataset.word!==text){
      lettering(sum,text);
      if(!instant)effect('tick');
    }
    if(delta>=game.count*92+120){
      clock.classList.add('show');
      if(!instant)effect('stamp');
    }else anim=requestAnimationFrame(tally);
  }
  tally(performance.now());
  if(!more && animate){
    setTimeout(()=>{if(mode==='won' && sum.isConnected)finale()},4800);
  }
}
function updateHud(){
  const controls=$('nav');
  if(hud.question!==game.question || hud.pick!==game.question?.pick){
    hud.question=game.question;hud.pick=game.question?.pick;
    if(!game.nearScale)clearInput();
    controls.hidden=!!game.question && (game.level===5 || game.question.pick!==null);
    $('#score').hidden=!!game.question;
  }
  const hp=$('#hp');
  if(hp.dataset.n!==String(game.hp)){
    hp.innerHTML=Array.from({length:3},(_,i)=>'<span style="color:'+(i<game.hp?'#c6382e':'#cdb592')+'">'+icon('heart')+'</span>').join('');
    hp.dataset.n=game.hp;
  }
  lettering($('#count'),game.count+' / 12');
  hud.classList.toggle('yarn',game.level===3);
  const loop=game.canChoose?game.activeLoop:null;
  yarnChoice.hidden=!loop;
  const pattern=loop?.pattern;
  if(yarnChoice.pattern!==pattern){
    yarnChoice.pattern=pattern;
    if(pattern){
      const sequence=pattern.map(value=>stitchNames[value]).join(', ');
      yarnChoice.setAttribute('aria-label','Узор из петель — '+sequence+', затем пропуск');
    }
  }
  const goal=game.level===3 && !game.loops[0].knit && game.time<4 && !game.activeLoop;
  const choice=loop?'Продолжи узор':'';
  lettering($('#hint'),game.hint || choice || (goal?'Свяжем плед для щенка!':''));
  dadButton.classList.toggle('help',!!game.dadHint);
  paw.classList.toggle('wait',game.cooldown>0);
  lettering(paw.querySelector('span'),game.cooldown?String(Math.ceil(game.cooldown)):'');
}
page('loading','',ink('Зажигаем звёзды'),[]);
function frame(now){
  if(mode==="play")elapsed+=Math.max(0,now-last);
  const dt=Math.max(.001,Math.min(.06,(now-last)/1000));
  last=now;
  if(mode==='ending' && !document.hidden){
    const before=time;
    time+=dt;
    paint.ending(time);
    for(const [at,key] of finaleSounds){
      if(before<at && time>=at)effect(key);
    }
  }
  if(mode==='story'){
    if(document.hidden)return requestAnimationFrame(frame);
    const before=film.t;
    film.t=Math.min(film.duration,film.t+dt);
    if(film.type==='retry')paint.retry(game,film.t);
    else if(film.type==='encounter')paint.encounter(game,time,film.target,film.t);
    else if(film.type==='meet'||film.type==='meetDad')paint.meet(game,time,film.t,dt);
    else paint.story(film,game);
    for(const [at,key] of film.sounds){
      if(before<at && film.t>=at)effect(key);
    }
    if(film.t>=film.duration)endScene();
    return requestAnimationFrame(frame);
  }
  if(mode==='play'){
    const keys={};
    for(const key of [...pressed.values(),...taps])keys[key]=true;
    taps.clear();game.step(dt,keys);
    feedback.tick(game,performance.now());
    sound.motion(game);
    for(const event of game.events){
      effect(event);
      if(event==='star')paint.burst(game.p.x,game.p.y-85);
      if(event==='defeat')paint.burst(game.defeated.x,game.defeated.y-20);
    }
    updateHud();
  }
  if(mode==='play'||mode==='home'){
    time+=dt;
    paint.draw(game,time,dt,mode==='home');
    if(game.status!=='play')finish();
    else if(mode==='play')introduce();
  }
  requestAnimationFrame(frame);
}
window.addEventListener("hashchange",()=>location.reload());
paint.ready.then(()=>{
  paint.dogPortrait(paw.firstElementChild);
  dadArt.portrait(dadButton.firstElementChild.getContext('2d'),72,72,72);
  const level=['#meadow','#forest','#sky','#yarn','#amber','#wind','#honey'].indexOf(location.hash);
  if(level<0)home();
  opening.ready();
  if(level>=0 && !canStart(records,level)){
    paint.draw(game,0,0,true);
    choose(false);
  }else if(level>=0){
    game=new Game(level);
    paint.draw(game,0,0,false);
    page('entry',levels[level],'',[menuButton,['Играть','play',()=>start(level),true]]);
  }
  requestAnimationFrame(frame);
}).catch(()=>{opening.fail();lettering(book,'Обнови страницу')});

// Cache only in a secure context. Gameplay also works over plain LAN HTTP.
if (window.isSecureContext && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  const inMenu=()=>['loading','home','entry','choose','recordsPage'].includes(mode);
  let controller=navigator.serviceWorker.controller;
  let pending=false;
  navigator.serviceWorker.addEventListener('controllerchange',async()=>{
    const previous=controller;
    controller=navigator.serviceWorker.controller;
    if(pending || !controller || previous===controller)return;
    if(!previous){
      // A stale HTTP-cached page may be claimed by a newer first installation.
      const page=document.querySelector('meta[name="game-version"]')?.content;
      if(!page)return;
      const active=controller;
      const channel=new MessageChannel();
      const version=await new Promise(resolve=>{
        const timeout=setTimeout(()=>resolve(null),3000);
        channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data)};
        active.postMessage('game-version',[channel.port2]);
      });
      channel.port1.close();
      if(!version || version===page || active!==controller || pending)return;
    }
    pending=true;
    // A game, pause or cutscene keeps its state until the player returns home.
    const refreshMenu=()=>{
      if(!inMenu())return;
      observer.disconnect();
      location.reload();
    };
    const observer=new MutationObserver(refreshMenu);
    observer.observe(menu,{attributes:true,childList:true,subtree:true});
    refreshMenu();
  });
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
    let checking=false;
    const check=()=>{
      if(checking || !navigator.onLine || registration.installing || registration.waiting)return;
      checking=true;
      registration.update().catch(()=>{}).finally(()=>{checking=false});
    };
    if(controller)check();
    window.addEventListener('online',check);
    window.addEventListener('pageshow',e=>{if(e.persisted)check()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
    setInterval(()=>{if(!document.hidden && inMenu())check()},60000);
  }).catch(error=>console.warn('Офлайн-кэш недоступен',error));
}
