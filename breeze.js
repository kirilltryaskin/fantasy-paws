'use strict';

(() => {
  const sheet=typeof Image==='undefined'?null:new Image();
  if(sheet)sheet.src='art/breeze.png';
  const canReach=e=>e.type!=='bee'||e.action==='stuck';

  function paw(g,e){
    if(e.type==='bee'){
      if(canReach(e))g.defeat(e);
      else g.events.push('refuse');
    }else if(e.type==='wind'){
      e.action='dizzy';
      e.timer=2.4;
      g.events.push('stun');
    }else return false;
    return true;
  }

  // One wind-up per puddle. Commit to a direction before lunging.
  const windUp=.66, impact=windUp+.18, recover=impact+.24;
  function inHoney(g,e,dt){
    const p=g.p;
    const caught=p.ground && !g.recoil && Math.abs(p.y-e.floor)<=3 && Math.abs(p.x-e.spill)<64;
    if(caught){
      p.x-=p.vx*dt*.6;
      if(e.strike==null){
        e.strike=0;
        e.timer=Math.max(e.timer,recover+.1);
        e.dir=Math.sign(p.x-e.spill)||e.dir;
      }
    }
    if(e.strike==null || e.strike>=recover)return;
    const last=e.strike;
    e.strike=Math.min(recover,last+dt);
    if(e.strike<windUp){
      e.x=e.spill-e.dir*12*(e.strike/windUp)**2;
      return;
    }
    if(last<windUp){
      e.dir=Math.sign(p.x-e.spill)||e.dir;
      e.from=e.x;
      e.targetX=e.spill+e.dir*Math.min(55,Math.max(20,Math.abs(p.x-e.spill)));
      g.events.push('beeDive');
    }
    const attack=e.strike<=impact;
    const u=attack?(e.strike-windUp)/(impact-windUp):(recover-e.strike)/(recover-impact);
    const start=attack?e.from:e.spill;
    e.x=start+(e.targetX-start)*u;
    e.y=e.floor-17*u;
    if(last<impact && e.strike>=impact && caught && Math.abs(p.x-e.x)<=40)g.hurt(e);
  }

  // The nearby log, riverbank or puzzle ends a chase even if Agnes turns back.
  // Leave room for the honey throw (34 px) and the entire puddle (64 px).
  function territory(g,e,bee){
    const bank=g.banks?.find(s=>e.home>=s.x && e.home<=s.x+s.w) || g.safe;
    let left=bank.x,right=bank.x+bank.w;
    for(const b of g.barriers||[]){
      if(b.x+b.w<=e.home)left=Math.max(left,b.x+b.w);
      if(b.x>=e.home)right=Math.min(right,b.x);
    }
    for(const q of g.stops||[]){
      if(q.origin>e.home)right=Math.min(right,q.origin);
      if(q.origin+844<e.home)left=Math.max(left,q.origin+844);
    }
    const margin=bee?104:44;
    return {left,right,min:Math.max(left+margin,e.home-160),max:Math.min(right-margin,e.home+160)};
  }

  function step(g,e,dt){
    const p=g.p, bee=e.type==='bee';
    const area=e.area??=territory(g,e,bee);
    const near=Math.abs(p.x-e.home)<355 && p.x>=area.left && p.x<=area.right;
    e.phase+=dt;
    e.timer=Math.max(0,e.timer-dt);
    if(e.action==='prepare'&&!near){
      e.action='patrol';
      e.timer=.35;
    }
    if(e.action==='patrol'){
      if(near&&!e.timer&&e.x>=area.min&&e.x<=area.max){
        e.action='prepare';
        e.timer=bee ? .32+g.random()*.24 : .43+g.random()*.37;
        if(!bee)g.events.push('windInhale');
      }
    }else if(!e.timer){
      if(e.action==='prepare'){
        e.action=bee?'pour':'gust';
        e.timer=bee ? .6 : .48+g.random()*.18;
        if(bee)e.spill=e.x+e.dir*34;
        if(near)g.events.push(bee?'honeyPour':'windGust');
      }else if(e.action==='pour'){
        e.action='stuck';
        e.strike=null;
        e.timer=1.65+g.random()*.8;
        e.x=e.spill;
        if(near)g.events.push('honeyPlop');
      }else{
        e.action='patrol';
        e.timer=1.15+g.random()*.7;
      }
    }

    // Follow during approach, then commit to the attack without retargeting.
    if(e.action==='patrol'||e.action==='prepare'){
      const dx=p.x-e.x;
      // Brake before blowing or dropping honey. Agnes can still run into them.
      const chase=e.x+Math.sign(dx)*Math.max(0,Math.abs(dx)-(bee?66:76));
      const target=near?chase:e.home+Math.sin(e.phase*2.7)*24;
      const to=Math.max(area.min,Math.min(area.max,target))-e.x;
      const speed=near?(bee?115:132):98;
      e.dir=Math.sign(near?dx:to)||e.dir;
      e.x+=Math.sign(to)*Math.min(Math.abs(to),dt*speed);
    }
    const lift=bee?94+Math.sin(e.phase*5)*8:11+Math.sin(e.phase*6)*5;
    if(e.action==='pour'){
      const fall=(1-e.timer/.6)**3;
      e.y=e.floor-lift*(1-fall);
      e.x=e.spill-e.dir*34*(1-fall);
    }else if(e.action==='stuck'){
      e.y=e.floor;
      return inHoney(g,e,dt);
    }else e.y=Math.max(e.floor-lift,e.y-260*dt);

    // The scarf and gust are harmless. Only the body can hurt Agnes mid-jump.
    if(!bee && e.action!=='dizzy' && Math.abs(p.x-e.x)<=39 && p.y>=e.y-60 && p.y<=e.y+78){
      g.hurt(e);
      return;
    }
    // Gusts affect grounded movement only.
    if(!p.ground||Math.abs(p.y-e.floor)>3||g.recoil)return;
    const distance=(p.x-e.x)*e.dir;
    if(e.action==='gust'&&near&&distance>=0&&distance<225){
      const edge=e.dir<0?g.safe.x+16:g.safe.x+g.safe.w-16;
      p.x+=e.dir*Math.min(315*dt,Math.max(0,(edge-p.x)*e.dir));
    }
  }

  function draw(ctx,g,e,t){
    if(e.dead||!sheet)return;
    const bee=e.type==='bee', a=e.action;
    const pose=bee?(a==='stuck'?2:a==='pour'?1:0):
      (a==='gust'?2:a==='prepare'||a==='dizzy'?1:0);
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.scale(-e.dir,1);
    if(a==='gust'){
      ctx.lineWidth=2;
      ctx.strokeStyle='#e3ffff';
      ctx.lineCap='round';
      for(let i=0;i<5;i++){
        const d=(t*2+i*.21)%1,x=-28-d*180,y=-28-i*8;
        ctx.globalAlpha=Math.sin(d*Math.PI)*.82;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x-13,y+6,x-27,y);
        ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    if(a==='pour'||a==='stuck'){
      const spread=a==='stuck'?1:Math.max(0,1-e.timer/.43);
      ctx.save();
      ctx.translate((e.x-e.spill)*e.dir,e.floor-e.y);
      ctx.scale(spread,spread);
      ctx.fillStyle='#ffaf09';ctx.strokeStyle='#b05a04';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(0,-2,64,6,0,0,2*Math.PI);
      ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff0a0';ctx.fillRect(-53,-4,18,2);
      ctx.restore();
      if(a==='pour'){
        ctx.strokeStyle='#ffb409';ctx.lineWidth=6;
        ctx.beginPath();ctx.moveTo(-34,-6);
        ctx.lineTo(-34,Math.min(e.floor-e.y,(.6-e.timer)*590));
        ctx.stroke();
      }
    }
    if(a==='dizzy')ctx.rotate(.2*Math.sin(t*23));
    if(a==='prepare')ctx.scale(1.05,1-.08*Math.sin(t*19));
    if(a==='stuck'){
      const crouch=e.strike!=null&&e.strike<windUp?e.strike/windUp:0;
      ctx.scale(1+.09*crouch,1+.03*Math.sin(t*10)-.18*crouch);
    }
    // Anchor each pose at its own lowest opaque pixel.
    const bottom=(bee?[443,429,443]:[439,438,447])[pose];
    const center=(bee?[285,261,233]:[267,252,245])[pose];
    ctx.scale(.21,.21);
    ctx.drawImage(sheet,pose*512,bee?512:0,512,512,-center,-bottom,512,512);
    ctx.restore();
  }

  globalThis.breeze={ready:sheet?sheet.decode():Promise.resolve(),step,draw,paw,canReach};
})();
