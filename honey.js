'use strict';
// A single rigid scale serves both the close-up and the playable crossing.
// All coordinates are local to the same 844 x 390 viewport.
globalThis.honey=(()=>{
  const positions=[185,243,300];
  // The first task matches the illustrated example. Later weights cross ten,
  // then ask for a two-digit difference. The solution always fits one pan.
  const tasks=[
    [[12,18,4,8]],
    [[16,23,5,9],[27,35,6,9],[18,23,4,7],[29,36,6,8]],
    [[23,38,12,16],[18,32,13,16],[25,42,13,18],[36,51,14,18]]
  ];
  function create(index,random=Math.random){
    const choices=tasks[index];
    const [left,right,a,b]=choices[index?Math.floor(random()*choices.length):0];
    const answer=String(right-left);
    const options=[String(a),answer,String(b)];
    if(index)for(let i=2;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [options[i],options[j]]=[options[j],options[i]];
    }
    return {left,right,options,answer,hint:'Сколько добавить к '+left+', чтобы стало '+right+'?',
      pick:null,hover:null,t:0,solved:false,duration:options.map(n=>n===answer?2.8:1.6)};
  }
  function hit(q,x,y){
    if(q.pick!=null||q.solved||y<236||y>302)return -1;
    return positions.findIndex(pos=>Math.abs(pos-x)<=28);
  }
  const labels=new Map();
  let team,landscape,background,hive;
  const image=src=>{const i=new Image();i.src=src;return i.decode().then(()=>i)};
  function layer(){
    const canvas=document.createElement('canvas');
    canvas.width=1688;canvas.height=780;
    return canvas;
  }
  async function prepare(){
    const values=new Set(tasks.flat().flatMap(([l,r,a,b])=>[l,r,a,b,r-l]));
    const pictures=[image('art/team.png'),...Array.from(values,number=>{
      const svg=ink(number,{color:'#4d1f24',weight:.22,outline:'#ffe997'}).replace('<svg ','<svg width="300" height="220" ');
      return image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
        .then(icon=>labels.set(String(number),icon));
    })];
    [team]=await Promise.all(pictures);
    landscape=layer();
    background=layer();
    const ctx=background.getContext('2d');
    ctx.scale(2,2);
    hive=document.createElement('canvas');
    hive.width=140;hive.height=160;
    const h=hive.getContext('2d');
    h.scale(2,2);h.translate(-84,-72);
    painter(h).paintHive();
    painter(ctx).prepareScenery();
  }
  function sky(ctx,cam,t){
    ctx.drawImage(landscape,0,0,844,390);
    painter(ctx).breeze(t);
  }
  function thumbnail(canvas){
    const ctx=canvas.getContext('2d');
    const w=canvas.width,h=canvas.height;
    const crop=Math.min(1688,780*w/h);
    ctx.drawImage(landscape,0,0,crop,780,0,0,w,h);
    ctx.drawImage(hive,168*w/crop,72*h/390,140*w/crop,80*h/390);
  }
  const contexts=new WeakMap();
  function painter(c){
    if(contexts.has(c))return contexts.get(c);
    const pi=Math.PI;
    let seed=75;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const pick=a=>a[Math.floor(rand()*a.length)];
    function paint(p,fill,border,width=1){
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke(p)}
    }
    const shape=(d,...style)=>paint(new Path2D(d),...style);
    function oval(x,y,a,b,color,angle=0,edge,w){
      const p=new Path2D();p.ellipse(x,y,a,b,angle,0,2*pi);
      paint(p,color,edge,w);
    }
    function rect(x,y,w,h,r,...style){
      const p=new Path2D();p.roundRect(x,y,w,h,r);paint(p,...style)
    }
    function grad(x,y,u,v,...colors){
      const g=c.createLinearGradient(x,y,u,v);
      colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
    }
    function at(x,y,s,fn){c.save();c.translate(x,y);c.scale(s,s);fn();c.restore()}
    const outline='#532532',metal='#155157',gild='#ffd05a';
    const colors=['#9f3c35','#d65026','#f77c1f','#ffae28','#ffdd55','#fff690'];
    function foliage(x,y,r,palette=colors){
      oval(x,y,r,.74*r,palette[0]);
      for(let k=0;k<110;k++){
        const theta=rand()*2*pi,d=rand()**.5*r,xx=Math.cos(theta)*d,yy=Math.sin(theta)*d*.74;
        const i=Math.round(Math.max(0,Math.min(5,1.3+(xx*.8-yy*2.7)/r+rand()*1.7)));
        const a=(.06+rand()*.16)*r;
        oval(x+xx,y+yy,a*1.6,a,palette[i],-.45+rand()*.8);
      }
      for(let k=0;k<230;k++){
        const theta=rand()*2*pi,d=rand()**.5*r,xx=Math.cos(theta)*d,yy=Math.sin(theta)*d*.78;
        oval(x+xx,y+yy,1+rand()*r*.09,.7+rand()*.025*r,pick(palette)+'ad',theta);
      }
    }
    function tree(x,y,s){
      at(x,y,s,()=>{
        shape('M-16 0 Q-6 -19 -8 -57 L-38 -99 -6 -72 0 -151 8 -85 42 -121 12 -66 Q3 -20 16 0Z','#844033');
        for(let i=0;i<6;i++)foliage(54*Math.cos(i),-119+36*Math.sin(i),35+rand()*16);
        foliage(8,-140,51);
      })
    }
    function garden(){
      rect(0,0,844,390,0,grad(0,0,0,247,'#68bdca','#fce5b3','#ffc071'));
      const glow=c.createRadialGradient(276,85,32,276,85,175);
      glow.addColorStop(0,'#fff9c9');glow.addColorStop(1,'#ffecad00');
      rect(0,0,844,250,0,glow);
      oval(278,84,38,38,'#fffce2');
      for(let i=0;i<27;i++)oval(rand()*844,40+rand()*91,rand()*85,rand()*5,'#fffcd976');
      for(let j=0;j<3;j++){
        const level=157+j*42,base=['#eba48a','#d88773','#bf6865'][j];
        c.beginPath();c.moveTo(0,320);
        for(let x=0;x<=844;x++)c.lineTo(x,level+21*Math.sin(x/61+j*6.9)+16*Math.cos(x/37));
        c.lineTo(844,320);c.fillStyle=base;c.fill();
        for(let x=0;x<=844;x+=7) {
          const y=level+21*Math.sin(x/61+j*6.9)+16*Math.cos(x/37);
          oval(x,y,7+rand()*11,3+rand()*14,base);
        }
      }
      for(let x=0;x<870;x+=32)tree(x,249+rand()*22,.24+rand()*.31);
      rect(0,110,844,180,0,grad(0,110,0,285,'#ffe9b100','#ffeaaa80','#ffb2544a'));
      shape('M0 267 Q210 218 379 263T844 246V316H0Z','#b76439');
      for(let i=0;i<55;i++)foliage(rand()*844,265,12+rand()*13);
      rect(0,277,844,113,0,grad(0,277,0,390,'#ffcf6a','#f7a359','#73b7aa','#45979a','#195168'));
      for(let i=0;i<560;i++){
        const x=rand()*844,y=278+rand()*112;
        oval(x,y,rand()*19+.5,rand()*.94,pick(['#fff9c581','#9d473357','#ffeebb8a','#075d7045']));
      }
      tree(832,296,1.34);tree(20,300,1.2);
      shape('M-30 297L-30 -30H90L57 23Q44 65 96 62Q148 66 219 -6L254 -10Q189 72 114 87L59 102Q24 212 79 298Z',grad(0,0,69,0,'#462533','#713339','#bc5531','#faa441'),'#652a2e',3);
      shape('M25 242Q-11 149 42 73Q20 57 39 15M44 98 Q88 67 124 73M22 182Q10 116 38 94',null,'#482635',6);
      for(const [x,y,r] of [[163,1,57],[218,-12,56],[84,3,80],[0,41,97],[793,-4,52],[849,53,79]])foliage(x,y,r);
      for(let i=0;i<65;i++){
        const x=rand()*844,y=rand()*260;
        if(i%3)oval(x,y,rand()*1.6+.5,1.3,'#ffffccd0');
        else oval(x,y,2,5,pick(['#f57524','#fff5a8','#ffb818']),rand()*pi);
      }
    }
    function paintHive(){
      c.lineJoin=c.lineCap='round';
      shape('M118 74L119 92',null,outline,3);
      for(let i=0;i<6;i++){
        const w=12+15*Math.sin(i*.53);
        rect(120-w,90+i*8,w*2,13,7,grad(120-w,0,120+w,0,'#a8461f','#ffbb2a','#fff490','#f6a62a'),'#82342a',1.2);
      }
      oval(129,125,6,8,'#54273a',0,'#ffba30',2);
    }
    const reflections=[[387,340,4],[420,312,2],[663,362,3],[692,327,2],[448,366,2],[719,344,4],[536,329,3],[594,379,2]];
    const glint=new Path2D('M0 -1Q.1 0 2 0Q.1 0 0 1Q-.1 0 -2 0Q-.1 0 0 -1Z');
    function breeze(t=0){
      c.save();
      c.translate(118,74);
      c.rotate(.095*Math.sin(1.86*t)+.024*Math.sin(3.72*t));
      c.drawImage(hive,-34,-2,70,80);
      c.restore();
      for(const [x,y,a] of reflections){
        const phase=2.4*t+x;
        const size=a*(.6+.5*Math.sin(phase));
        at(x+6*Math.cos(phase),y+1.6*Math.sin(phase),size,()=>paint(glint,'#fff7cc'));
      }
      // A few loose leaves spiral down from the two trees on the banks.
      for(let i=0;i<5;i++){
        const f=(t*.15+i*.39)%1,theta=4*pi*f+i;
        const x=(i%2?804-i*14:36+i*25)+34*f+14*Math.sin(theta);
        c.save();c.globalAlpha*=Math.min(1,f*9,(1-f)*7);
        oval(x,34+226*f,2.4,5.4,i%2?'#ffcd42':'#ff9220',.7+Math.sin(theta));
        c.restore();
      }
    }
    function bank(x,w){
      at(x,297,1,()=>{
        rect(0,0,w,120,8,'#6d3543',outline,3);
        for(let row=0;row<5;row++){
          for(let xx=12;xx<w-9;xx+=25){
            const y=17+row*22,xx1=xx+rand()*4;
            oval(xx1,y,10+rand()*3,7+rand()*3,pick(['#964039','#af5137','#58293d','#7b3538']),rand()*.5);
          }
        }
        for(let i=0;i<w;i+=9)oval(i,-3,16,6+rand()*18,'#8e422b');
        for(let i=0;i<w;i+=5)oval(i,-3,10,5+rand()*11,pick(['#bd5d2a','#ed8d19','#ffb323']));
        for(let i=0;i<w*3;i++)oval(rand()*w,rand()*8-6,1+rand()*4,.8+rand(),pick(['#c74723','#f68e1a','#fff27b','#ffca30']),rand()*.6);
        rect(-4,-6,w+9,5,3,'#ffde65');
      });
    }
    function flower(x,y,s){
      at(x,y,s,()=>{
        shape('M0 0 L3 22',null,'#36574b',3);
        oval(-3,12,8,3,'#437360',.4);oval(8,15,7,3,'#305751',-.6);
        for(let i=0;i<8;i++)oval(6*Math.cos(i*pi/4),6*Math.sin(i*pi/4),6,2.7,'#fff4c8',i*pi/4);
        oval(0,0,5,5,'#ec902e',0,'#bd5825',1)
      });
    }
    function banks(){
      bank(-20,355);bank(740,145);
      for(const edge of [2,334,747,837]){
        for(let i=0;i<5;i++)flower(edge+rand()*36-18,274+rand()*15,.5+rand()*.45)
      }
      for(const [x,y,s] of [[15,371,1.9],[56,387,1],[263,391,1.4],[825,383,1.6]]){
        foliage(x,y,39*s,['#143c4b','#174957','#24635d','#457959','#96a64c','#d6c142']);
        flower(x-15,y-14,s);flower(x+14,y+3,s*.83)
      }
    }
    function brass(x,y,r){
      oval(x,y,r,r,grad(x-r,y-r,x+r,y+r,'#fff7aa','#e28328','#ffdf69','#974025'),0,outline,2);
      oval(x,y,r*.54,r*.54,metal,0,'#893e24',1.5);
      oval(x-r*.13,y-r*.19,r*.18,r*.16,'#ffe477');
    }
    const radius=144;
    function beam(angle){
      at(538,42,.86,()=>{
        // Reserve enough links above the frame for the whole descent.
        shape('M-3 -260V-11H3V-260',gild,outline,3);
        for(let i=0;i<21;i++)oval(0,-24-i*12,4,8,null,0,outline,2);
        c.save();c.rotate(angle);
        c.scale(radius/(123*.86),1);
        const arm='M-121 -4C-88 5 -72 -17 -34 -14Q0 -8 34 -14C72 -17 88 5 121 -4V10C82 21 57 -9 24 6L0 14 -24 6C-57 -9 -82 21 -121 10Z';
        shape(arm,grad(0,-14,0,14,'#5e9987','#146160','#173544'),outline,3);
        shape('M-114 1C-88 9 -68 -10 -41 -10L0 -5 41 -10C68 -10 88 9 114 1',null,gild,2.4);
        c.restore();
        for(let i of [-1,1])brass(i*radius*Math.cos(angle)/.86,3+i*radius*Math.sin(angle)/.86,11);
        brass(0,0,26);
        shape('M0 -15L8 -2Q14 11 0 12Q-14 11 -8 -2Z','#ffad25','#672a2d',1.8);
        oval(-3,2,2,4,'#fff6b8',.36)
      })
    }
    function pan(x,y){
      at(x,y,.88,()=>{
        const tip=-81/.88, side=65;
        for(const dir of [-1,1]){
          const line='M0 '+tip+'L'+(dir*side)+' 1';
          shape(line,null,outline,4);shape(line,null,'#f8b640',1.6);
          for(let i=1;i<9;i++){
            oval(i*dir*side/9,tip+(1-tip)*i/9,2,3,'#efaa39',-dir*Math.atan2(side,1-tip),outline,.8)
          }
        }
        shape('M-67 3Q-49 25 0 30Q49 25 67 3Z',grad(0,4,0,30,'#307f72','#183444'),outline,3);
        shape('M-38 14Q0 30 38 14',null,gild,2);
        brass(0,24,7);
        rect(-70,0,140,9,4,grad(0,-1,0,9,'#fffba5','#ffad22','#cc5320'),outline,2.5);
      })
    }
    const clamp=x=>Math.max(0,Math.min(x,1));
    const ease=x=>clamp(x)**2*(3-2*clamp(x));
    function weight(x,y,s,icon){
      at(x,y,s,()=>{
        oval(0,0,23,3,'#3b1b2b66');
        oval(0,-39,8,9,null,0,outline,8);
        oval(0,-39,8,9,null,0,'#f19830',4);
        const body='M-22 -6L-16 -30Q-15 -35 -9 -35H9Q15 -35 16 -30L22 -6Q24 0 17 0H-17Q-24 0 -22 -6Z';
        shape(body,grad(-21,0,22,0,'#b64419','#ff9f15','#ffcf33','#ee8219','#a6381d'),outline,2.7);
        shape('M-12 -30Q-3 -32 11 -30M-14 -25L-16 -16',null,'#fff09b',2.4);
        shape('M-19 -5L18 -5',null,'#c24e23',2.4);
        c.drawImage(icon,-15,-28,30,22);
      })
    }
    function prepareScenery(){
      c.lineJoin=c.lineCap='round';
      garden();
      landscape.getContext('2d').drawImage(c.canvas,0,0);
      banks();
      // Fine flecks tie the shaded scenery to the painted sprites.
      for(let i=0;i<112000;i++){
        c.fillStyle=i%2?'#fffad01c':'#71233914';c.fillRect(rand()*844,rand()*390,.55,.65);
      }
    }
    function scale(q,closeUp){
      const i=q.solved?q.options.indexOf(q.answer):closeUp?q.pick:null;
      const t=q.solved?2.8:i==null?0:q.t;
      const correct=q.options[i]===q.answer;
      const flight=ease(t/.5)-(correct?0:ease((t-1.09)/.48));
      const wobble=clamp((t-.5)/.5);
      const balance=ease((t-.5)/.31)*(correct?1:1-ease((t-1.09)/.28))
        +.15*Math.sin(3*pi*wobble)*Math.sin(pi*wobble);
      const angle=.15*(1-balance*(i==null?0:Number(q.options[i])/Number(q.answer)));
      const left=538-radius*Math.cos(angle),right=1076-left;
      const delta=radius*Math.sin(angle);
      const low=126+delta,high=126-delta;
      c.save();
      c.lineJoin=c.lineCap='round';
      if(correct)c.translate(0,168*ease((t-1.5)/1.3));
      pan(left,high);pan(right,low);beam(angle);
      weight(left-24*flight,high,1.04,labels.get(String(q.left)));
      weight(right,low,1.04,labels.get(String(q.right)));
      if(i!=null)weight(positions[i]+(left+24-positions[i])*flight,
        294+(high-294)*flight-224*flight*(1-flight),1,labels.get(q.options[i]));
      c.restore();
      return i;
    }
    function choices(q,chosen){
      positions.forEach((x,i)=>{
        if(i!==chosen)weight(x,294,q.hover===i&&chosen==null?1.09:1,labels.get(q.options[i]));
      });
    }
    function draw(q,t){
      c.save();
      c.lineJoin=c.lineCap='round';
      c.drawImage(background,0,0,844,390);
      breeze(t);
      choices(q,scale(q,true));
      // Draw the actors in front of the metalwork, as in the actual level.
      oval(107,295,31,3,'#67253588');oval(792,295,39,4,'#67253588');
      c.drawImage(team,74,46,207,493,80,172,54,123);
      c.save();c.translate(792,295);c.scale(-1,1);c.drawImage(team,31,644,322,267,-39,-63,78,63);c.restore();
      c.restore();
    }
    const result={prepareScenery,paintHive,breeze,draw,scale,choices};
    contexts.set(c,result);
    return result;
  }
  const ready=typeof document==='undefined'?Promise.resolve():prepare();
  return {ready,sky,thumbnail,hit,create,
    draw(ctx,q,t){painter(ctx).draw(q,t)},
    crossing(ctx,q,active){const art=painter(ctx);art.scale(q,false);if(active)art.choices(q,null)}
  };
})();
