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

  function step(g,e,dt){
    const p=g.p, bee=e.type==='bee', near=Math.abs(p.x-e.home)<355;
    e.phase+=dt;
    e.timer=Math.max(0,e.timer-dt);
    if(e.action==='patrol'){
      e.dir=Math.sign(p.x-e.x)||e.dir;
      if(near&&!e.timer){
        e.action='prepare';
        e.timer=bee ? .32+g.random()*.24 : .43+g.random()*.37;
        if(!bee)g.events.push('inhale');
      }
    }else if(!e.timer){
      if(e.action==='prepare'){
        e.action=bee?'pour':'gust';
        e.timer=bee ? .6 : .48+g.random()*.18;
        if(bee)e.spill=e.x+e.dir*34;
        if(near)g.events.push(bee?'drizzle':'rush');
      }else if(e.action==='pour'){
        e.action='stuck';
        e.timer=1.65+g.random()*.8;
        e.x=e.spill;
        if(near)g.events.push('plop');
      }else{
        e.action='patrol';
        e.timer=1.15+g.random()*.7;
      }
    }

    // Ease into flight from the exact landing position, even after a stun.
    if(e.action==='patrol'){
      const to=e.home+Math.sin(e.phase*2.7)*24-e.x;
      e.x+=Math.sign(to)*Math.min(Math.abs(to),dt*98);
    }
    const lift=bee?94+Math.sin(e.phase*5)*8:11+Math.sin(e.phase*6)*5;
    if(e.action==='pour'){
      const fall=(1-e.timer/.6)**3;
      e.y=e.floor-lift*(1-fall);
      e.x=e.spill-e.dir*34*(1-fall);
    }else if(e.action==='stuck')e.y=e.floor;
    else e.y=Math.max(e.floor-lift,e.y-260*dt);

    // Airborne jumps are always safe. Keep a gust from forcing a fall.
    if(!p.ground||Math.abs(p.y-e.floor)>3||g.recoil)return;
    const distance=(p.x-e.x)*e.dir;
    if(e.action==='gust'&&distance>=0&&distance<225){
      const edge=e.dir<0?g.safe.x+16:g.safe.x+g.safe.w-16;
      p.x+=e.dir*Math.min(315*dt,Math.max(0,(edge-p.x)*e.dir));
    }else if(e.action==='stuck'&&Math.abs(distance)<64){
      p.x-=p.vx*dt*.6;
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
    if(a==='stuck')ctx.scale(1,1+.03*Math.sin(t*10));
    // Anchor each pose at its own lowest opaque pixel.
    const bottom=(bee?[443,429,443]:[439,438,447])[pose];
    const center=(bee?[285,261,233]:[267,252,245])[pose];
    ctx.scale(.21,.21);
    ctx.drawImage(sheet,pose*512,bee?512:0,512,512,-center,-bottom,512,512);
    ctx.restore();
  }

  globalThis.breeze={ready:sheet?sheet.decode():Promise.resolve(),step,draw,paw,canReach};
})();
