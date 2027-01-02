'use strict';
// This small vector film can run before the larger level textures decode.
const opening=(()=>{
  const stage=document.querySelector('main');
  const studio=document.createElement('section');
  studio.id='studio';
  const skip=document.createElement('button');
  skip.id='fastStart';
  skip.setAttribute('aria-label','Пропустить заставку');
  skip.innerHTML='<svg viewBox="0 0 42 26"><path d="M2 3Q2 0 5 2L20 12Q22 13 20 14L5 24Q2 26 2 23ZM21 3Q21 0 24 2L39 12Q41 13 39 14L24 24Q21 26 21 23Z"/></svg>';
  const type=(word,x,y,w,h,color,weight=.21,outline)=>ink(word,{color,weight,outline})
    .replace('class="ink"',`x="${x}" y="${y}" width="${w}" height="${h}"`);
  const cream='#fff3cb', gold='#ffc555';
  const dots=Array.from({length:58},(_,i)=>{
    const x=(i*341.83+53)%844,y=(i*i*11.37+51)%390;
    if(Math.abs(x-422)<175)return '';
    return `<circle cx="${x}" cy="${y}" r="${.6+i%4*.35}" opacity="${.2+i%5*.11}"/>`;
  }).join('');
  const stars=[[178,119,9],[289,72,16],[264,170,7],[587,163,9],[561,57,9],[634,101,17],[711,229,9],[126,274,12],[221,321,7],[605,337,6]];
  const stripes=Array.from({length:8},(_,i)=>`<path d="M${i*28-111} 1l14 15h14l-14-15Z"/>`).join('');
  const paw='<path d="M-19 0Q-19-14-4-15Q13-18 18-6C26 12 13 16 7 11Q-1 17-7 12Q-21 16-19 0Z" fill="#ffefca"/><path d="M-7 11Q-10 5-7 1M7 11Q4 5 7 2" stroke-width="2.4" fill="none"/>';
  studio.innerHTML=`<button id="roll" aria-label="Включить музыку заставки">
    <svg class="movie" viewBox="0 0 844 390" xmlns="http://www.w3.org/2000/svg" fill="none">
      <defs>
        <radialGradient id="sun"><stop stop-color="#fff5a8"/><stop offset="1" stop-color="#ffa238"/></radialGradient>
        <path id="shine" d="M0-1Q.12-.13 .85 0Q.12 .11 0 1Q-.12 .11-.85 0Q-.12-.13 0-1Z"/>
        <g id="ear"><path d="M-64 4C-86-18-90-82-78-84Q-64-88-27-43" fill="#c86624"/><path d="M-64-15Q-75-36-73-66Q-55-53-47-34" fill="#ffab82" stroke-width="3"/></g>
        <g id="eye"><ellipse rx="7.9" ry="12.8" fill="#281927" stroke="none"/><circle cx="-2" cy="-5" r="3" fill="white" stroke="none"/></g>
      </defs>
      <g fill="#fff1b1">${dots}</g>
      ${stars.map(([x,y,r],i)=>`<g transform="translate(${x} ${y}) scale(${r})"><use href="#shine" class="glint" fill="${i%2?gold:cream}" style="animation-delay:-${i*.36}s"/></g>`).join('')}
      <g transform="translate(422 0)">
        <g id="halo">
          <circle cy="133" r="111" fill="#102037" stroke="#ffd16d" stroke-width="2"/>
          <circle cy="133" r="105" fill="url(#sun)"/>
          <g transform="translate(0 133)" fill="#fff5b4" opacity=".53">
            ${Array.from({length:22},(_,i)=>`<path transform="rotate(${i*360/22})" d="M0 0L-5-104H5Z"/>`).join('')}
          </g>
        </g>
        <g id="director" stroke="#341f27" stroke-linecap="round" stroke-linejoin="round" stroke-width="4">
          <g id="pup">
            <g transform="translate(0 106)">
              <use href="#ear"/><use href="#ear" transform="scale(-1 1)"/>
              <path d="M-56 68L-45 21H45L56 68" fill="#fff2cf"/>
              <path d="M-55-27Q-47-59 0-61Q47-59 55-27L65 3 73 12 64 13 69 20Q49 52 0 52Q-49 52-69 20L-64 13-73 12-65 3Z" fill="#dd782d"/>
              <path d="M-65 20Q-45 16-29 8C-5 5-14-37 0-42C14-37 5 5 29 8Q45 16 65 20Q47 49 0 50Q-46 49-65 20" fill="#fff0d1" stroke="none"/>
              <path d="M-41-16Q-34-23-27-20M24-21Q32-25 39-20" stroke="#ffe0a6" stroke-width="6"/>
              <use href="#eye" x="-29" y="-2"/>
              <g transform="translate(29 -2)"><use href="#eye" id="openEye"/><path id="wink" d="M-10 2Q-1-8 9 1" stroke-width="5"/></g>
              <path d="M-12 24Q0 30 12 24Q12 44 0 44Q-12 44-12 24Z" fill="#812633" stroke-width="3"/>
              <path d="M-8 34Q0 30 8 34Q6 42 0 42Q-6 42-8 34" fill="#fe8074" stroke="none"/>
              <path d="M-20 19Q-13 31 0 20Q13 31 20 19M0 19V12" stroke-width="3"/>
              <path d="M-11 10C-15 0 15 0 11 10Q0 25-11 10" fill="#271c2b"/>
              <ellipse cx="-4" cy="7" rx="4" ry="2" fill="#ac7970" stroke="none"/>
              <path stroke="#b94c32" d="M-48 12l6-3M-41 15l6-3M48 12l-6-3M41 15l-6-3" stroke-width="3"/>
              <g transform="rotate(-12 0 -60)">
                <path d="M-3-69Q-10-87 5-89L9-82Q0-79 4-70" fill="#ba3125"/>
                <path d="M-42-55C-67-64-29-83 9-79C36-76 64-54 32-52Z" fill="#ee4933"/>
                <path d="M-31-68Q-17-75-5-74" stroke="#ff9663" stroke-width="4"/>
                <rect x="-40" y="-60" width="79" height="12" rx="6" fill="#9c2926"/>
              </g>
            </g>
          </g>
          <g transform="translate(0 168)">
            <rect x="-112" y="0" width="224" height="62" rx="9" fill="#172337" stroke="#f8d48c"/>
            <g fill="#fff2d6" stroke="none">${stripes}</g>
            <g id="clack">
              <rect x="-112" y="-17" width="224" height="17" rx="4" fill="#172337" stroke="#fff1c8" stroke-width="2"/>
              <g transform="scale(-1 -1)" fill="#fff2d6" stroke="none">${stripes}</g>
              <circle cx="-104" cy="-8" r="4" fill="#ffc549" stroke-width="2"/>
            </g>
            <g stroke="none">${type('Геймдев студия',-98,24,196,27,cream,.17)}</g>
            <g transform="translate(-79 5)">${paw}</g><g transform="translate(79 5)">${paw}</g>
          </g>
        </g>
        <g id="brand">
          <g transform="translate(0 5)">${type('ТРЯСКИН',-211,228,422,82,'#a73526',.31,'#311c28')}</g>
          ${type('ТРЯСКИН',-211,228,422,82,cream,.31,'#692625')}
          <g id="production">
            <path d="M-198 336h48m300 0h48" stroke="#e4953a" stroke-width="3" stroke-linecap="round"/>
            ${type('ПРОДАКШНС',-146,317,292,37,gold,.23)}
          </g>
        </g>
      </g>
    </svg>
    <span id="loadLine" role="progressbar" aria-label="Загрузка" aria-valuenow="0"><i></i></span>
  </button>`;
  studio.append(skip);
  const roll=studio.querySelector('#roll');
  const progress=studio.querySelector('#loadLine');
  const theme=new Audio('audio/intro.mp3');
  theme.preload='auto';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const direct=['#sky','#forest','#meadow','#yarn','#amber','#wind','#honey','#result'].includes(location.hash);
  let ready=false,finished=false,started=false,enabled=true,timer,fade,arrival;
  // The opening can start before the rest of the scripts have loaded.
  try{enabled=localStorage.getItem('agnesSoundMuted')!=='true'}catch{}
  roll.disabled=!enabled;
  const audioChanged=()=>document.dispatchEvent(new Event('gameaudiochange'));
  for(const event of ['playing','pause','ended'])theme.addEventListener(event,audioChanged);
  function play(){
    if(!enabled || direct || finished || document.hidden)return;
    if(!started){start();return}
    if(theme.paused){
      theme.volume=.63;
      theme.play().catch(audioChanged);
    }
  }
  function show(){
    if(!finished || !studio.isConnected)return;
    if(!ready){progress.hidden=false;return}
    studio.remove();
    stage.classList.remove('opening');
    if(!reduced && started){
      arrival=performance.now();
      stage.classList.add('premiere');
    }
    stage.dispatchEvent(new Event('studioend'));
  }
  function finish(){
    clearTimeout(timer);
    finished=true;
    show();
  }
  function start(){
    if(started||finished)return;
    started=true;
    // Close the iris only if the menu can replace the film immediately.
    studio.classList.add('rolling');
    play();
    if(reduced)timer=setTimeout(finish,450);
    else timer=setTimeout(()=>{
      if(ready)studio.classList.add('loaded');
      timer=setTimeout(finish,530);
    },4120);
  }
  function stop(){
    if(theme.paused||!theme.currentTime){theme.pause();return}
    if(fade!==undefined)return;
    let volume=theme.volume;
    fade=setInterval(()=>{
      volume=Math.max(0,volume-.06);
      theme.volume=volume;
      if(!volume){clearInterval(fade);fade=undefined;theme.pause()}
    },25);
  }
  if(!direct){
    stage.classList.add('opening');
    stage.append(studio);
    const skipFilm=()=>{
      started=false;
      stop();
      finish();
    };
    requestAnimationFrame(()=>requestAnimationFrame(start));
    skip.onclick=skipFilm;
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden && !theme.paused)theme.pause();
      else play();
    });
  }
  return {
    play,stop,
    get enabled(){return enabled},
    get showing(){return studio.isConnected},
    get audible(){return enabled && !theme.paused && !theme.ended},
    setEnabled(value){
      enabled=value;
      roll.disabled=!value;
      if(value)play();
      else{clearInterval(fade);fade=undefined;theme.pause()}
    },
    entrance:()=>arrival===undefined?1:Math.min(1,(performance.now()-arrival)/1850),
    progress(f){
      progress.firstElementChild.style.transform='scaleX('+f+')';
      progress.setAttribute('aria-valuenow',Math.round(f*100));
    },
    ready(){ready=true;progress.hidden=true;show()},
    fail(){finished=true;clearTimeout(timer);studio.remove();stage.classList.remove('opening');stop()}
  };
})();
