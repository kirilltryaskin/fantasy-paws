'use strict';
// Local coordinates use the ground between Dad's feet as the origin.
const dadArt=(()=>{
  const ink='#482717',skin='#ffc18a',shade='#df8452',olive='#8b8531';
  const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)};
  const mix=(a,b,u)=>a+(b-a)*u;
  const paths=new Map();
  function shape(c,d,fill,stroke=ink,w=1.5){
    let p=paths.get(d);
    if(!p){p=new Path2D(d);paths.set(d,p)}
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
  }
  function dot(c,x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function face(c,wink,kiss,look){
    shape(c,'M-15 3C-22 -30 16 -27 16 -6L16 6Q17 18 5 19Q-10 21 -15 3Z',skin);
    shape(c,'M-15 0Q-16 -14 -5 -18Q-12 -14 -10 1L-7 11Z',shade,null);
    shape(c,'M-9 -14Q-2 -20 7 -15Q0 -17 -9 -12Z','#ffe0ac',null);
    shape(c,'M-10 5C-17 10 -21 -5 -14 -4Q-11 -4 -10 1',skin,ink,1.1);
    shape(c,'M-15 0Q-14 -2 -13 3',null,'#b45831',1);
    dot(c,-3,4,4,2.4,'#f59669');
    shape(c,'M-11 0Q-9 9 2 7L13 6L16 4Q20 21 6 21Q-9 20 -11 0Z','#c27d40',ink,1.1);
    shape(c,'M-6 10L0 15L-1 13L5 16L7 14L10 15L16 10Q15 20 7 19Q0 19 -6 10Z','#e7a65a',null);
    for(const x of [-2,11]){
      if(wink && x===-2){
        shape(c,'M-6 1Q-3 -2 1 0',null,ink,1.65);
      }else{
        dot(c,x,-1,3.8,4.35,'#fffae9');
        dot(c,x+1,-1+look,2.55,3.3,'#453126');
        dot(c,x+1,.3+look,1.9,1.65,'#53879a');
        dot(c,x+1,-1+look,1.45,2,'#241616');
        dot(c,x+1.6,-2.3+look,.8,.8,'white');
      }
    }
    shape(c,'M-7 -6Q-3 -9 1 -7M8 -7Q12 -9 14 -7',null,'#85502f',1.8);
    shape(c,'M5 -2Q5 1 8 3Q9 6 4 5',null,'#af552d',1.05);
    shape(c,'M-2 10Q1 4 6 6Q12 4 15 10Q11 10 6 8Q3 10 -2 10Z','#f3be71','#905025',.8);
    if(kiss)dot(c,7,11,1.8,2,ink);
    else shape(c,'M3 11Q8 13 12 10',null,ink,1.25);
  }
  function shoe(c){
    shape(c,'M-10 -10Q-4 -9 1 -13L9 -8Q20 -8 19 -2Q15 1 -10 -1Z','#afa394');
    shape(c,'M-9 -9L-4 -9L0 -5L-9 -4Z','#44502e',null);
    shape(c,'M-10 -5Q7 -2 19 -5L19 -1Q10 1 -10 -1Z','#ffdfb4',ink,1.1);
    shape(c,'M-7 -3L-2 -3M2 -9L5 -11M5 -7L8 -9',null,'#fff0c8',1.4);
  }
  function leg(c,x,y,kx,ky,fx,fy,angle,front){
    const color=front?'#594541':'#493431';
    c.save();c.translate(fx,fy);c.rotate(angle);shoe(c);c.restore();
    // Rounded knee joins keep the fabric continuous when the heel kicks back.
    c.beginPath();c.moveTo(x,y);c.lineTo(kx,ky);c.lineTo(fx,fy-13);
    c.lineCap='butt';
    for(const [paint,w] of [[ink,21],[color,18]]){
      c.strokeStyle=paint;c.lineWidth=w;c.stroke();
    }
    c.lineCap='round';
    c.beginPath();c.moveTo(x+5,y);c.lineTo(kx+4,ky);c.lineTo(fx+5,fy-14);
    c.lineTo(kx-1,ky-3);c.fillStyle=front?'#795c4c':'#624742';c.fill();
    c.beginPath();c.moveTo(fx-6,fy-15);c.lineTo(kx+3,ky);
    c.strokeStyle='#352323';c.lineWidth=1;c.stroke();
    c.save();c.translate(fx,fy-12);c.rotate(Math.atan2(kx-fx,fy-12-ky));
    shape(c,'M-9 -4L-10 2Q2 4 10 2L9 -4',color,ink,1.3);
    c.restore();
  }
  function arm(c,sx,sy,ex,ey,hx,hy){
    c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.lineTo(hx,hy);
    for(const [color,w] of [[ink,12],[shade,9],[skin,7]]){
      c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    c.save();c.translate(sx,sy);c.rotate(Math.atan2(ey-sy,ex-sx)-Math.PI/2);
    c.scale(1,Math.hypot(ex-sx,ey-sy)/30);
    shape(c,'M-9 0Q-9 -8 0 -8Q9 -8 9 1L12 24Q4 21 -11 26Z',olive);
    shape(c,'M6 2L10 23Q3 22 -10 25Q6 17 6 2Z','#625c1c',null);
    shape(c,'M-6 4L-8 20L-2 11Z','#b5a340',null);
    c.restore();
  }
  function hand(c,x,y,pose,tilt){
    c.save();c.translate(x,y);c.rotate(tilt);
    if(pose==='wave'){
      shape(c,'M-4 5Q-10 1 -11 -4Q-10 -7 -6 -3L-7 -11Q-6 -15 -3 -12L-2 -6L-2 -14Q0 -18 2 -14L2 -6L4 -13Q7 -15 7 -11L6 -5L9 -9Q12 -10 11 -6Q10 -1 4 5',skin);
      shape(c,'M-6 -3Q-2 -2 -2 1',null,shade,1);
    }else if(pose==='thumb'){
      shape(c,'M-6 4L-6 -4Q-1 -7 0 -14Q5 -15 4 -6Q12 -8 10 -3L8 4Q8 8 -6 4Z',skin);
      shape(c,'M4 -2L9 -2M5 1L8 1',null,shade,1);
    }else if(pose==='flat'){
      shape(c,'M-7 3L-10 -1Q-11 -5 -6 -5H8Q12 -5 11 -1L4 3Q-1 6 -7 3Z',skin);
      shape(c,'M5 -1L10 -2',null,shade,1);
    }else{
      shape(c,'M-5 -3Q-6 -7 1 -6Q7 -6 6 1Q6 7 -2 6Q-7 5 -5 -3Z',skin);
      shape(c,'M2 -3Q-2 -3 0 0L5 1',null,shade,1.15);
    }
    c.restore();
  }
  function torso(c){
    shape(c,'M-17 0Q-12 -6 -6 -8H6Q21 -3 20 9L24 50Q1 44 -22 48Q-18 25 -17 0Z',olive,ink,1.9);
    shape(c,'M-15 8Q-15 27 -3 13Q-5 24 -14 30Q-5 25 6 32Q-8 31 -18 44ZM17 14Q14 39 -5 40Q9 45 18 37Z','#5a571d',null);
    shape(c,'M-5 1Q0 8 -3 20L5 5L13 8L10 3Z','#afa03a',null);
    shape(c,'M-21 44Q0 41 22 46',null,'#635221',1.1);
    shape(c,'M-6 -16L-7 -7Q4 5 10 -5L7 -17Z',shade);
    shape(c,'M-9 -5Q2 7 12 -3',null,'#53451d',1.5);
    shape(c,'M11 7L12 11L16 11L13 14L14 18L11 16L7 18L8 14L5 11L9 11Z','#ffd156','#805019',.7);
  }
  function draw(c,x,y,dir,action,t){
    const run=action==='run',pet=action==='pet',kiss=action==='kiss';
    const help=action==='assist'||action==='boost';
    // The boost returns to the same waiting pose if Agnes turns back.
    const lift=action==='boost'?ease(t/.18)*(1-ease((t-.18)/.32)):0;
    const gesture=ease(t/.32)*ease((1.8-t)/.32);
    const crouch=help? .72*(1-lift):pet?gesture*.71:0;
    const stride=Math.sin(16*t),bob=run?4*Math.abs(stride):.8*Math.sin(5*t);
    const hip=-66+42*crouch-bob;
    const lean=run?11:help?13:pet?24*gesture:0;
    const sx=lean,sy=hip+40*crouch*.2-42;
    c.save();c.translate(x,y);c.scale(dir,1);
    c.lineJoin=c.lineCap='round';
    c.save();c.translate(0,hip);
    shape(c,'M-16 -5Q-21 17 2 17Q18 19 16 -5Z','#493431');
    c.restore();
    for(const side of [1,-1]){
      const phase=-side*stride,up=run?Math.max(0,-side*Math.cos(16*t)):0;
      const foot=run?30*phase-25*up:side*(13+5*crouch);
      const knee=run?phase*19+15*up:side*(11+7*crouch)+crouch*11;
      leg(c,side*8,hip,knee,hip*.52-7-10*up,foot,-up*24,up*.75,side<0);
    }
    function limb(side){
      const ax=sx+side*13,ay=sy+3;
      let ex=ax+side*10,ey=ay+28,hx=ex+side,hy=ey+24,pose='',tilt=0;
      if(help){
        ex=25+side*5;ey=-52-lift*36;
        hx=54+side*3;hy=-70.25-39*lift;
        pose='flat';
      }else if(run){
        const swing=stride*side;
        ex=ax+26*swing;ey=ay+22-8*Math.abs(swing);hx=ex+22;hy=ey-19*swing;
      }else if(pet && side<0){
        ex+=14*gesture;ey-=10*gesture;
        hx=mix(hx,54+5*Math.sin(t*12)+side*2,gesture);
        hy=mix(hy,-49+2*Math.cos(t*12),gesture);pose='flat';
      }else if(side>0 && !pet && action!=='wink'){
        const wave=action==='wave',send=ease((t-.6)/.38);
        const reach=kiss?mix(18,59,send):wave?40+10*Math.sin(13*t):48;
        ex+=gesture*15;ey-=gesture*(wave?20:9);
        hx=mix(hx,reach,gesture);
        hy=mix(hy,kiss?-121:wave?-130:-110,gesture);
        pose=gesture>.25?(kiss?'flat':action):'';tilt=wave? .46*Math.sin(t*13):0;
      }else{
        hx-=side*9;hy-=10;
        if(pet){ex+=6*gesture;hx-=18*gesture;hy-=9*gesture}
      }
      arm(c,ax,ay,ex,ey,hx,hy);hand(c,hx,hy,pose,tilt);
    }
    if(!kiss)limb(1);
    c.save();c.translate(sx,sy);c.rotate(Math.atan2(lean,42));torso(c);c.restore();
    c.save();c.translate(sx+4,sy-27);
    c.rotate(pet? .48*gesture:help?-.23*lift:action==='wink'? .16*gesture:0);
    face(c,action==='wink'&&t>.5&&t<1.12,kiss&&t>.28&&t<.94,help?-lift:1);c.restore();
    if(kiss)limb(1);
    limb(-1);
    if(action==='wink' && t>.5 && t<1.12){
      c.save();c.translate(-15,sy-28);
      c.globalAlpha*=ease((t-.5)*8)*ease((1.12-t)*6);
      shape(c,'M-3 -5L-9 -10M-4 0L-13 0M-3 5L-9 10',null,'#f29a17',2.4);
      c.restore();
    }
    if(kiss && t>.72 && t<1.66){
      const z=(t-.72)/.94;
      c.translate(27+65*z,-128-37*z);c.globalAlpha*=ease((1-z)*4);
      shape(c,'M0 6C-18 -6 -5 -13 0 -6C6 -14 17 -6 0 6Z','#e54b43','#70261f');
    }
    c.restore();
  }
  function portrait(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r/23,r/23);
    c.beginPath();c.arc(0,0,23,0,2*Math.PI);c.clip();c.lineJoin=c.lineCap='round';
    dot(c,0,26,23,13,olive);c.translate(-1,-2);face(c,false,false,0);c.restore();
  }
  return {draw,portrait};
})();
