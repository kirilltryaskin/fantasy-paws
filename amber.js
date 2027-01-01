'use strict';
// Sunset over the gorge. Scenery is painted once, independently of gameplay RNG.
const amber=(()=>{
  let sunset, cliffs, grove;
  const stones=new Map();
  function layer(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w*2;c.height=h*2;
    const g=c.getContext('2d');
    g.scale(2,2);
    g.lineJoin=g.lineCap='round';
    let seed=83241;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function poly(color,...xy){
      g.beginPath();
      for(let i=0;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
      g.fillStyle=color;g.fill();
    }
    function oval(color,x,y,a,b){
      g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=color;g.fill();
    }
    function wash(y,h,...colors){
      const blend=g.createLinearGradient(0,y,0,y+h);
      colors.forEach((v,i)=>blend.addColorStop(i/(colors.length-1),v));
      g.fillStyle=blend;g.fillRect(0,y,w,h);
    }
    draw(g,rnd,poly,oval,wash);
    return c;
  }
  function horizon(g,rnd,poly,oval,wash){
    wash(0,218,'#726ca6','#e58789','#ffbe71','#ffebad','#fff6c4');
    const light=g.createRadialGradient(571,120,23,571,120,174);
    light.addColorStop(0,'#fff7b4');light.addColorStop(1,'#ffd16400');
    g.fillStyle=light;g.fillRect(390,0,360,300);
    oval('#ffffdd',571,117,43,43);
    for(const [x,y,z] of [[40,78,1.3],[296,50,.6],[407,101,.8],[716,62,1.2],[595,133,.48],[161,120,.5]]){
      for(let i=0;i<20;i++){
        const dx=rnd()*180-90, r=(4+rnd()*17)*(1-Math.abs(dx)/110);
        oval('#ffcc8f',x+dx*z,y-r*z,r*2*z,(r+1)*z);
        oval('#ffb282',x+dx*z,y-r*z+1,r*2*z,r*z);
      }
      oval('#ffe1a3',x,y,128*z,2*z);
      oval('#ffd993',x-24*z,y+6*z,79*z,1*z);
    }
    for(let i=0;i<2;i++){
      const y=159+i*27;
      for(let x=-90;x<900;x+=42){
        const top=y-8-rnd()*43+36*Math.cos((x-558)*.013);
        poly(i?'#ce787c':'#f1a077',x-53,230,x-24,top+24,x,top,x+14,top+8,x+65,230);
        poly('#ffe89d69',x,top,x+14,top+8,x+53,213,x+17,top+27);
      }
    }
    wash(210,180,'#ffecaa','#f3ab7b','#8482a2','#4685a2','#266286');
    for(let i=0;i<680;i++){
      const y=rnd()*179;
      oval(i%3?'#fff9cf59':'#5c578536',rnd()*844,211+y,1+rnd()*13,.18+rnd()*.55);
      if(i<110)oval('#fffcd1a8',571+(rnd()-.5)*(y*.8+40),211+y,2+rnd()*7,.7);
    }
    for(let i=0;i<23000;i++)oval('#fff7d615',rnd()*844,rnd()*390,.3+rnd()*.8,.5);
  }
  // Each layered outcrop has a sunlit face, ledges and an irregular crown of firs.
  function ridge(g,rnd,poly,oval,near){
    function fir(x,y,h){
      const dark=near?'#38445c':'#825475', lit=near?'#657065':'#a96770';
      poly(dark,x-h*.02,y,x,y-h,x+h*.027,y);
      for(let j=0;j<7;j++){
        const w=h*(.049+j*.024),top=y-h+j*h*.097;
        poly(dark,x,top,x-w,top+h*.225,x-w*.62,top+h*.208,x-w*1.1,top+h*.27,x+w,top+h*.24);
        poly(lit,x,top,x-w,top+h*.225,x-w*.44,top+h*.17,x,top+h*.2);
      }
    }
    for(let x=-90;x<1430;){
      const w=43+rnd()*81;
      const wave=(1+Math.cos((x-150)*.014))/2;
      const y=near?205-wave*50+rnd()*52:145-wave*82+rnd()*49;
      const base=near?291:221;
      const shadow=near?'#6a4561':'#ad596a';
      poly(shadow,x-47,base,x-12,y+54,x,y+11,x+12,y,x+w*.63,y-4,
        x+w*.76,y+8,x+w*.78,y+45,x+w,base-38,x+w+51,base);
      poly(near?'#b96c57':'#ec8158',x-35,base,x,y+10,x+12,y,x+w*.36,y,x+w*.21,y+35,x+w*.29,y+48,x+2,base);
      poly(near?'#ffb25f':'#ffc15b',x-10,y+44,x,y+9,x+13,y-1,x+w*.61,y-5,x+w*.68,y,x+13,y+8);
      for(let i=0;i<27;i++){
        const a=x+rnd()*w*.65,b=y+5+rnd()*(base-y-16);
        poly(i%3?'#62245329':'#ffb46544',a,b,a+3+rnd()*7,b-2,a-4,b+5+rnd()*22);
      }
      for(let i=0;i<5;i++)fir(x+10+rnd()*w*.43,y+8,near?15+rnd()*64:6+rnd()*22);
      oval(near?'#504458':'#ad596a',x+w*.48,base-1,w*.52+48,5);
      if(near){
        for(let i=0;i<11;i++)fir(x+rnd()*w,base,10+rnd()*39);
        for(let j=0;j<20;j++){
          const a=x-42+rnd()*(w+90);
          oval('#6e5561',a,base+6+rnd()*5,3+rnd()*9,.45);
        }
      }
      x+=w+12+rnd()*(near?207:46);
    }
  }
  function sky(ctx,cam,t){
    if(!sunset){
      sunset=layer(844,390,horizon);
      cliffs=layer(1420,245,(g,r,p,o)=>ridge(g,r,p,o,false));
      grove=layer(1420,304,(g,r,p,o)=>ridge(g,r,p,o,true));
    }
    ctx.save();
    ctx.drawImage(sunset,0,0,844,390);
    ctx.drawImage(cliffs,-cam*.014,0,1420,245);
    for(let i=0;i<28;i++){
      const y=231+i*5.7;
      ctx.fillStyle='#fffdc899';
      ctx.fillRect(572+Math.sin(i*53)*i*3+Math.sin(t*2+i)*6,y,10+6*Math.sin(i+t*2),1.1);
    }
    ctx.drawImage(grove,-cam*.033,0,1420,304);
    ctx.lineWidth=1.8;ctx.strokeStyle='#774256';
    for(let i=0;i<3;i++){
      const x=385-cam*.025+i*22+28*Math.sin(t*.36+i*.1),y=77-i*8+4*Math.sin(t+i);
      const flap=Math.sin(6*t+i)*4;
      ctx.beginPath();ctx.moveTo(x-8,y+flap);ctx.quadraticCurveTo(x-3,y-3,x,y+2);
      ctx.quadraticCurveTo(x+2,y-3,x+7,y+flap);ctx.stroke();
    }
    ctx.restore();
  }
  // Shallow, broken impressions in the same sandstone face as the flecks.
  function fossil(g,x,y,scale,tilt){
    g.save();
    g.translate(x,y);g.rotate(tilt);g.scale(scale,Math.abs(scale)*.72);
    g.beginPath();
    for(let i=0;i<111;i++){
      const a=i/10,r=1+.14*a*a;
      const x=r*Math.cos(a),y=r*Math.sin(a);
      if(i===82)g.moveTo(x,y);
      else if(i<78 || i>82)g.lineTo(x,y);
      if(i>57 && i%4===0){
        g.quadraticCurveTo(x*.83-y*.13,y*.83+x*.13,x*.54,y*.54);
        g.moveTo(x,y);
      }
    }
    g.strokeStyle='#78382099';g.lineWidth=1.8;g.stroke();
    g.translate(0,1.3);
    g.strokeStyle='#ffcb7c80';g.lineWidth=1;g.stroke();
    g.restore();
  }
  const slopedStones=new WeakMap();
  function rock(ctx,s,game){
    const w=s.w,h=390-s.y,key=w+':'+h;
    if(!stones.has(key))stones.set(key,layer(w+8,h,(g,rnd,poly,oval,wash)=>{
      g.translate(4,0);
      g.beginPath();g.roundRect(0,1,w,h+25,12);g.clip();
      wash(0,h,'#eca03e','#cb672d','#8d392b','#562538');
      const fossils=w>200 ? {57:w*.3,139:w*.77} : {16:w*.64};
      for(let y=16;y<h;y+=41){
        for(let x=-rnd()*65;x<w;){
          const a=46+rnd()*77;
          poly('#723125',x,y,x+a,y,x+a+8,y+45,x-13,y+47);
          poly(rnd()<.5?'#ffffff18':'#380b2326',x,y,x+a,y,x+a-6,y+35,x+14,y+43,x-9,y+29);
          poly('#ac4b2b',x+2,y+2,x+a-2,y,x+a+5,y+26,x+a-12,y+39,x+12,y+39,x-5,y+29);
          poly('#e47b32',x+2,y+2,x+a-2,y,x+a-7,y+16,x+a-28,y+30,x-3,y+21);
          poly('#ffb641',x+2,y+2,x+a-2,y,x+a-18,y+7,x+17,y+10,x-2,y+16);
          for(let j=0;j<9;j++)oval('#78342552',x+rnd()*a,y+9+rnd()*22,rnd()*4,1+rnd());
          // Embed before painting the neighbouring strata so cracks interrupt the shell.
          if(x<=fossils[y] && fossils[y]<x+a){
            fossil(g,x+a*.48,y+21,y===57 ? 1.14 : -.84,y===139 ? .42 : -.25);
          }
          x+=a;
        }
      }
      wash(0,h,'#76293f00','#75244230','#401429b9');
      poly('#502228',0,0,w,0,w,22,w-11,28,w*.82,21,w*.48,29,25,20,7,27,0,24);
      poly('#f68621',0,0,w,0,w,17,w-10,23,w*.81,16,w*.48,24,21,15,7,22,0,19);
      poly('#ffca36',0,0,w,0,w,10,w*.78,12,20,10,0,16);
      g.fillStyle='#fff5a2';g.fillRect(0,0,w,5);
      for(let i=0;i<w/6;i++)oval('#fff59899',rnd()*w,4+rnd()*9,2+rnd()*4,1.4);
      g.strokeStyle='#58252a';g.lineWidth=7;g.beginPath();g.roundRect(0,1,w,h+25,12);g.stroke();
    }));
    const stone=stones.get(key),left=s.x-4,width=w+8;
    const start=game?.elevation(s.x)??0,end=game?.elevation(s.x+w)??0;
    // The camera can sit lower than the far edge. Continue the buried part
    // below the viewport without stretching the lip or the fossils.
    const depth=112;
    if(start===end){
      ctx.drawImage(stone,left,s.y+start,width,h);
      ctx.drawImage(stone,0,stone.height-24,stone.width,24,left,s.y+start+h-1,width,depth);
      return;
    }
    // A ledge crosses at most one grade. Sample its rounded ends as well
    // as the straight section, once per platform and random layout.
    const top=Math.min(start,end);
    let tile=slopedStones.get(s);
    if(!tile){
      tile=document.createElement('canvas');
      tile.width=stone.width;
      tile.height=Math.ceil(2*(h+depth+Math.abs(end-start)));
      const c=tile.getContext('2d');
      for(let j=0;j<tile.width;j++){
        const y=Math.round(2*(game.elevation(left+(j+.5)/2)-top));
        c.drawImage(stone,j,0,1,stone.height,j,y,1,stone.height);
        c.drawImage(stone,j,stone.height-24,1,24,j,y+stone.height-1,1,depth*2);
      }
      slopedStones.set(s,tile);
    }
    ctx.drawImage(tile,left,s.y+top,width,tile.height/2);
  }
  function thumbnail(canvas){
    const ctx=canvas.getContext('2d');
    ctx.save();ctx.scale(canvas.width/647,canvas.height/359);ctx.translate(-171,0);
    sky(ctx,0,0);rock(ctx,{x:136,y:194,w:190});ctx.restore();
  }
  return {sky,rock,thumbnail};
})();
