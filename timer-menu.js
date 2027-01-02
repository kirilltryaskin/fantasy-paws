'use strict';

function timerState(){
  try{return playTimer.state()}catch{return null}
}

function remainingText(state){
  if(state.expired)return 'Время вышло';
  const seconds=Math.ceil(state.remaining/1000);
  return 'Осталось '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}

// A pause keeps its own game object, even if a restart was refused.
function restPage(back=home){
  page('rest','Время вышло', '<div class="restNote">'+ink('Пора отдохнуть')+'</div>',
    [back===home?menuButton:['Назад','back',back],['Для взрослых','clock',()=>timerMenu(back),true]]);
}

function showRemaining(){
  const target=$('#remaining, #timerNote.countdown');
  if(!target)return;
  const state=timerState();
  const text=state?.active?(state.expired && mode==='pause'?'Можно доиграть уровень':remainingText(state)):'';
  if(target.id==='remaining')target.hidden=!text;
  lettering(target,text);
}

function timerMenu(back){
  const state=timerState();
  if(!state || !globalThis.crypto?.subtle){
    const reason=!state?'Нет доступа к памяти игры':'Открой игру по HTTPS';
    return page('rest','Таймер','<div class="restNote">'+ink(reason)+'</div>',[['Назад','back',back,true]]);
  }

  // Keep the keypad on the rotated stage. The system keyboard would cover the game.
  let step='time', minutes=state.minutes, digits='', first='', busy=false;
  const keys=['1','2','3','4','5','6','7','8','9','0','Стереть'];
  const keyboard=keys.map(key=>'<button aria-label="'+key+'">'+
    (key==='Стереть'?icon('erase'):ink(key))+'</button>').join('');
  page('timer','Таймер',
    '<div class="timerForm"><div class="timerFields">'+
    '<div id="timerLabel"></div><div id="timerValue"></div>'+
    '<div id="timerNote" role="status"></div>'+
    '</div><div class="keypad">'+keyboard+'</div></div>',
    [['Назад','back',goBack],['Далее','',submit,true]]);
  const label=$('#timerLabel'), value=$('#timerValue'), note=$('#timerNote');
  const pad=$('.keypad'), next=$('.actions .major');
  $('.timerFields').append($('.actions'));
  function goBack(){
    if(step==='time')return back();
    if(!minutes)minutes=state.minutes;
    first=digits='';step='time';render();
  }
  function render(error){
    const time=step==='time';
    const title=time?'Сколько минут?':first?'Повторите код':state.configured?'Код взрослого':'Придумайте код';
    lettering(label,title);
    if(time){
      value.removeAttribute('aria-label');
      value.classList.remove('empty');
      lettering(value,(digits||minutes)+' мин');
    }
    else{
      delete value.dataset.word;
      value.innerHTML='<i></i>'.repeat(digits.length || 4);
      value.classList.toggle('empty',!digits);
      value.setAttribute('aria-label','Введено цифр '+digits.length);
    }
    const hint=time?'Уровень можно доиграть':
      !minutes?'Выключить таймер':!state.configured&&!first?'От 4 до 8 цифр':'На '+minutes+' мин';
    note.classList.toggle('error',!!error);
    note.classList.toggle('countdown',time && state.active && !error);
    if(note.classList.contains('countdown'))showRemaining();
    else lettering(note,error||hint);
    const action=time || (!state.configured && !first)?'Далее':minutes?'Включить':'Выключить';
    lettering(next,action);
    next.setAttribute('aria-label',action);
    off.hidden=!time||!state.active;
  }
  const off=document.createElement('button');
  off.id='timerOff';
  off.setAttribute('aria-label','Выключить таймер');
  off.innerHTML=ink('Выключить таймер');
  off.onclick=()=>{minutes=0;digits='';step='pin';render()};
  $('.timerFields').append(off);
  [...pad.children].forEach((key,i)=>{
    key.onclick=()=>{
      if(keys[i]==='Стереть')digits=digits.slice(0,-1);
      else if(digits.length<(step==='time'?3:8))digits+=keys[i];
      render();
    };
  });

  async function submit(){
    if(busy)return;
    if(step==='time'){
      const chosen=Number(digits||minutes);
      if(chosen<1 || chosen>180)return render('От 1 до 180 минут');
      minutes=chosen;digits='';step='pin';return render();
    }
    if(digits.length<4)return render('От 4 до 8 цифр');
    if(!state.configured && !first){
      first=digits;digits='';return render();
    }
    if(first && digits!==first){
      first=digits='';return render('Коды не совпали');
    }
    busy=true;
    const form=$('.timerForm');
    form.inert=true;
    try{
      const ok=await playTimer.set(minutes,digits);
      first=digits='';
      if(ok)return back();
      render('Неверный код');
    }catch{
      first=digits='';
      render('Не удалось сохранить');
    }finally{
      busy=false;form.inert=false;
    }
  }
  render();
}
