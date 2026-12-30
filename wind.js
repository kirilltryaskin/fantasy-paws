'use strict';
// A play session owns its question and clock. The renderer never chooses a
// letter, advances time, changes input, or consumes the level's random stream.
globalThis.wind=(()=>{
  // Each group practices a different set of unstressed vowels.
  const words=[
    [['СОБАКА',1,'ОАУ'],['КОРОВА',1,'АОУ'],['ВОРОНА',1,'АОУ'],['СОРОКА',1,'ОАУ'],
      ['ЛОПАТА',1,'ОАУ'],['БАНАН',1,'АОУ'],['КАРТИНА',1,'АОУ'],['САПОГИ',1,'АОУ']],
    [['ПЕНАЛ',1,'ЕИЯ'],['ТЕТРАДЬ',1,'ИЕЯ'],['ЛИСИЦА',1,'ЕИЯ'],['БЕРЁЗА',1,'ИЕЯ'],
      ['РЕБЯТА',1,'ЕИЯ'],['ПЕТУХ',1,'ЕИЯ'],['ДЕРЕВНЯ',1,'ИЕЯ'],['МЕДВЕДЬ',1,'ИЕЯ']],
    [['МОЛОКО',3,'ОАУ'],['ВОРОБЕЙ',3,'АОУ'],['ЯБЛОКО',3,'АОУ'],['ХОРОШО',3,'АОУ'],
      ['КАПУСТА',1,'АОУ'],['МАШИНА',1,'АОУ'],['ДОРОГА',1,'АОУ'],['МОРОЗ',1,'АОУ']]
  ];
  const places=[
    {x:242,y:286,angle:-.09,color:'#da432b'},
    {x:340,y:247,angle:.055,color:'#147976'},
    {x:432,y:286,angle:-.09,color:'#73469b'}
  ];
  const start=151,pole=492;
  const insert=(pole-start)/179+.75+.58;
  function create(index,random=Math.random){
    const sample=n=>Math.min(n-1,Math.floor(random()*n));
    const pool=words[index];
    const [word,blank,choices]=pool[sample(pool.length)];
    const answer=word[blank],options=[...choices];
    for(let i=options.length-1;i>0;i--){
      const j=sample(i+1);
      [options[i],options[j]]=[options[j],options[i]];
    }
    const duration=options.map(ch=>insert+(ch===answer?1.1:1.04+(pole-start)/196));
    return {word,blank,answer,options,duration,pick:null,hover:null,t:0,hint:''};
  }
  function hit(q,x,y){
    if(q.pick!=null)return -1;
    return places.findIndex(a=>{
      const dx=x-a.x,dy=y+16-a.y,cs=Math.cos(a.angle),sn=Math.sin(a.angle);
      // Distance to the rounded corners of the painted 46 x 48 tile.
      const u=Math.max(0,Math.abs(dx*cs+dy*sn)-16);
      const v=Math.max(0,Math.abs(dy*cs-dx*sn)-17);
      return u*u+v*v<=49;
    });
  }
  const api={create,hit};
  api.ready=typeof document==='undefined'?Promise.resolve():prepare();
  return api;

  async function prepare(){
    function layer(){
      const canvas=document.createElement('canvas');
      canvas.width=1688;canvas.height=780;
      return canvas;
    }
    const back=layer(),landscape=layer();
    let c=back.getContext('2d');
    c.scale(2,2);
    c.lineCap=c.lineJoin='round';
    const picture=async src=>{
      const img=new Image();
      img.src=src;await img.decode();
      return img;
    };
    const [team,items,hills,knit]=await Promise.all(['team','items','scenes','knit'].map(id=>picture('art/'+id+'.png')));
    const letters={};
    const alphabet=new Set(words.flat().map(([word,,choices])=>word+choices).join(''));
    await Promise.all([...alphabet].map(async key=>{
      const svg=ink(key,{color:'#fff8c6',weight:.22});
      const [, ,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
      const svgSize=svg.replace('<svg ','<svg width="'+w+'" height="'+h+'" ');
      letters[key]=await picture('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgSize));
    }));
    let seed=38137;
    const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const brown='#602c21';
    function path(shape,fill,line,width=1){
      const p=new Path2D(shape);
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
    }
    function oval(x,y,a,b,color,angle=0){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fill();
    }
    function wash(y,h,...colors){
      const grad=c.createLinearGradient(0,y,0,y+h);
      colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));
      return grad;
    }
    function place(x,y,k,angle,paint){
      c.save();c.translate(x,y);c.scale(k,k);c.rotate(angle);paint();c.restore();
    }
    function glyph(ch,x,y,h){
      const img=letters[ch],w=h*img.width/img.height;
      c.drawImage(img,x-w/2,y-h/2,w,h);
    }
    // The familiar hills beyond the gorge are seen in warm late-afternoon light.
    c.drawImage(hills,0,0,hills.width,338,0,0,844,271);
    c.fillStyle=wash(0,272,'#5ed8cc22','#fff7cc55','#ffe69166');c.fillRect(0,0,844,272);
    function grove(x,y,k){
      place(x,y,k,0,()=>{
        for(let j=0;j<20;j++){
          const a=r()*54-26,b=-r()*11,d=r()*10+6;
          oval(a,b,d*1.1,d,'#507661');
          oval(a-1,b-d*.3,d,d*.7,'#739a55');
          oval(a+1,b-d*.66,d*.65,d*.4,'#a9b756');
        }
      });
    }
    function poplar(x,y,k){
      place(x,y,k,.08,()=>{
        oval(0,-29,7,30,'#40665b');
        for(let i=0;i<80;i++){
          const h=r()*56,w=Math.sqrt(h*(58-h))*.19,u=(r()-.5)*w*2;
          oval(u,-h,2.4,4,u>1?'#91b462':r()>.5?'#5c954e':'#547e5a');
        }
      });
    }
    path('M0 153Q125 110 252 177T535 209Q690 148 844 159V305H0Z',wash(146,119,'#aac764','#ffd377','#fea657'));
    for(let i=0;i<1800;i++){
      const x=r()*844,y=206+r()*68;
      oval(x,y,1+r()*4,.4+r(),['#e89d3866','#ffe99388','#fffbc288'][i%3],.09);
    }
    for(const a of [[11,144,1.3],[27,141,.9],[46,145,1.5],[158,149,.9],[164,152,.64],[645,183,.8],[662,181,.9],[790,170,1.4],[813,170,1.1]])poplar(...a);
    for(const a of [[16,156,1.55],[137,165,1.12],[184,171,1.23],[223,186,.73],[635,199,1.3],[821,187,1.8]])grove(...a);
    function mill(x,y,k){
      place(x,y,k,0,()=>{
        const edge='#88472d';
        path('M-16 -75L-30 0Q-3 5 31 0L17 -75Z',wash(-74,70,'#fda569','#ffe8a6','#fbc982'),edge,1.6);
        path('M-16 -75L-30 0L-11 0L-6 -71Z','#ce66573b');
        for(let i=0;i<52;i++){
          const h=r()*57,dx=(r()-.5)*(39+h*.2);
          oval(dx,-61+h,1+r()*3,1.1,i%3?'#bd62462e':'#fff9c8b8');
        }
        path('M-22 -70Q-21 -81 0 -99Q22 -81 22 -70Q0 -64 -22 -70Z',wash(-97,29,'#ffb651','#d84e2a','#913628'),edge,1.8);
        path('M0 -97Q11 -84 12 -73M-2 -94Q-9 -83 -11 -71M-20 -71Q-7 -67 21 -71',null,'#f59449',1.8);
        path('M-8 1V-16A8 8 0 0 1 8 -16V1', '#9c4c30',edge,1.5);
        for(const i of [-5,0,5])path('M'+i+' -19v19',null,'#693827',.9);
        oval(4,-8,1.5,1.5,'#ffdc63');
        path('M-6 -39V-46A6 6 0 0 1 6 -46V-39Z','#416770',edge,1.5);
        path('M-8 -38h16M0 -50v10',null,'#fee6a0',2);
        path('M-34 -32Q0 -27 34 -32M-34 -22Q0 -16 34 -22',null,edge,2.3);
        for(let i=-3;i<=3;i++)path('M'+i*11+' '+(-30-i*i*.21)+'v10',null,edge,1.6);
      });
    }
    function sails(x,y,k,angle){
      const edge='#88472d';
      place(x,y-72*k,k,angle,()=>{
        for(let i=0;i<4;i++){
          c.rotate(Math.PI/2);
          path('M0 -12L-16 -18L-16 -64L0 -64Z','#ffebbb',edge,1.65);
          path('M-16 -64h16v6h-16Z','#d65731');
          path('M-8 -64v49M-16 -27h16M-16 -37h16M-16 -47h16M-16 -57h16',null,'#c58250',1.1);
          path('M0 0V-66',null,edge,3.8);
          path('M1 0V-66',null,'#ef9952',1);
        }
        oval(0,0,7,7,edge);oval(0,-1,5,5,'#ee7332');oval(1,-2,2.7,2.7,'#ffdf78');
      });
    }
    mill(100,148,.94);mill(697,174,.59);
    grove(116,155,.44);grove(670,179,.53);
    grove(56,162,1.5);grove(149,173,1);grove(754,191,1.6);
    // A kite and paper ribbons follow the same gust as the loose leaves.
    const wind='#fffdeaac';
    path('M-10 45Q76 16 198 61C290 99 355 98 357 70C361 44 311 44 329 67C354 98 450 38 526 50',null,wind,1.6);
    path('M195 52Q283 95 330 87M540 60Q577 77 645 43M679 22Q791 0 856 52',null,wind,1.25);
    const leaves=Array.from({length:40},()=>{
      const x=r()*855;
      return [x,24+55*Math.sin(x/182)**2+r()*57,1+r()*4,.7+r()*1.6,r()*2-1];
    });
    function breeze(ctx,t){
      const previous=c;
      c=ctx;c.save();c.lineCap=c.lineJoin='round';
      const gust=Math.sin(t*1.52),turn=.56*t+.06*gust;
      sails(100,148,.94,.59+turn);
      sails(697,174,.59,.19+turn*1.23);
      const x=502+11*gust+3*Math.sin(t*2.7),y=62+7*Math.sin(t*2.12)+3*Math.cos(.8*t);
      const angle=.32+.14*Math.cos(t*1.52)+.04*Math.sin(t*3.4);
      // Start at the lower tip. The wave travels along the cord, carrying its bows.
      const tipX=x-33*Math.sin(angle),tipY=y+33*Math.cos(angle);
      c.beginPath();c.moveTo(tipX,tipY);
      const bows=[];
      for(let i=1;i<=40;i++){
        const u=i/40,phase=u*8.6-t*2.8;
        const px=tipX-210*u+3*u*Math.sin(phase);
        const py=tipY+68*u+Math.min(1,5*u)*(10*Math.sin(phase)+4*Math.sin(u*6-t*1.52));
        c.lineTo(px,py);
        if(i%9===0)bows.push([px,py,.24-.59*Math.cos(phase)]);
      }
      c.lineWidth=1.7;c.strokeStyle='#eb702c';c.stroke();
      for(const [bx,by,a] of bows)
        place(bx,by,.8,a,()=>path('M-6 -6L8 4L-6 7L6 -6Z','#f75a3d','#ab432b'));
      place(x,y,1,angle,()=>{
        path('M0 -25L24 -4L0 33L-24 -4Z','#ef4228',brown,1.5);
        path('M0 0L0 -25L24 -4ZM0 0L0 33L-24 -4Z','#ffbc32');
        path('M0 -25V33M-24 -4Q0 3 24 -4',null,'#fff6b8',1.8);
      });
      const colors=['#ffb013','#fff7e2','#ed7645','#c1cc4b'];
      leaves.forEach(([lx,ly,w,h,a],i)=>{
        const phase=t*2+i;
        oval((lx+t*(11+w*3)+4*gust)%860-8,ly+5*Math.sin(phase),w,h,colors[i%4],a+.6*Math.cos(phase));
      });
      c.restore();c=previous;
    }
    path('M0 231Q169 163 380 240Q538 288 844 191L844 313H0Z',wash(193,93,'#9cc350','#edda67','#989d32'));
    for(let i=0;i<1200;i++){
      const x=r()*844,y=245-37*Math.cos(x/151)+r()*60;
      oval(x,y,1.2+r()*3,.6+r(),['#ffb829','#ffffc5','#f17127','#99a43d'][i%4],.15);
    }
    // Curving water and reflected light below the word sign.
    path('M521 233Q795 196 694 251Q640 285 851 276L846 395H316Q702 269 651 254Q707 223 521 233Z',wash(226,168,'#fff7bc','#9ce9d5','#41c1c6','#087ba1'));
    for(let i=0;i<380;i++){
      const u=r(),y=233+u*157,x=684+Math.sin(y*.13)*5+(r()-.5)*(u*433+34);
      oval(x,y,1+r()*9,.3+r()*.7,i%3?'#fffbd999':'#1c9da255');
    }
    function flower(x,y,k,color){
      place(x,y,k,0,()=>{
        path('M0 0Q-8 -12 4 -26',null,'#486522',1.5);
        oval(-6,-9,6.6,2.3,'#719a21',.56);oval(3,-15,6,2.1,'#659029',-.8);
        for(let i=0;i<6;i++)oval(4+Math.cos(i*1.05)*3,-26+Math.sin(i*1.05)*3,4,2.4,color,i*1.05);
        oval(4,-26,2.5,2.5,'#893914');oval(5,-27,1.8,1.8,'#ffbe17');
      });
    }
    for(const x of [19,74,148,457,573,833])grove(x,297,1.65);
    for(let i=0;i<100;i++){
      const x=r()*844;
      if(x>575&&x<775)continue;
      flower(x,308,.5+r()*1.28,['#ffe051','#fff6e2','#f5581e'][i%3]);
    }
    function sprite(img,src,x,y,w,h){c.drawImage(img,...src,x-w/2,y-h,w,h)}
    // Fill the regions hidden by the banks, so every gap shows flowing water.
    const scenery=landscape.getContext('2d');
    scenery.scale(2,2);
    scenery.fillStyle=wash(276,114,'#9ce9d5','#41c1c6','#087ba1');
    scenery.fillRect(0,260,844,130);
    scenery.drawImage(back,0,0,844,390);
    for(let i=1;i<=180;i++){
      scenery.fillStyle=i%3?'#fffbd999':'#1c9da255';
      scenery.fillRect((i*137)%844,319+(i*29)%71,2+i%13,.9);
    }
    function sky(ctx,cam,t){
      ctx.drawImage(landscape,0,0,844,390);
      breeze(ctx,t);
    }
    function thumbnail(canvas){
      const ctx=canvas.getContext('2d');
      ctx.save();ctx.scale(canvas.width/844,canvas.height/325);
      sky(ctx,0,0);ctx.restore();
    }
    function shade(x,y,w){oval(x,y,w,4,'#532c2677')}
    const signSeed=seed;
    function sign(offset,q,spacing,slotX){
      seed=signSeed;
      // Carved board. Recess for the missing tile has the same width as the loose pieces.
      place(550,177-offset,1,-.027,()=>{
        if(offset)path('M-9 112v'+(20+offset)+'h21v-'+(20+offset)+'Z','#ae5330',brown,3);
        path('M-10 132L-14 -27L-8 -49L10 -44L12 132Z', '#ae5330',brown,3);
        path('M5 110L3 -43M-7 69L-5 38',null,'#f0a350',2);
        path('M-95 -32L92 -34L99 -13L94 -4L102 5L97 31L-97 34L-101 18L-94 6L-99 4Z',wash(-34,66,'#ffcb71','#c46b36','#9f4328'),brown,3);
        path('M-92 -28L88 -30M-92 28L91 26',null,'#f8ae55',2.2);
        for(let i=0;i<48;i++){
          const x=r()*153-88,y=r()*50-25;
          oval(x,y,2+r()*9,.3+r()*.63,i%2?'#401c2133':'#ffce754f');
        }
        for(const x of [-89,87])for(const y of [-20,20]){
          oval(x,y,3.1,3.1,brown);oval(x+.5,y-.4,2,2,'#fcc875');
        }
        for(let i=0;i<q.word.length;i++){
          if(i!==q.blank)glyph(q.word[i],(i-(q.word.length-1)*.5)*spacing,0,spacing*.875);
        }
        place(slotX,0,spacing/40,0,()=>{
          path('M-16 13L16 13L16 19L-16 19Z',brown);
          path('M-15 15h30',null,'#fff6c1',3);
        });
      });
    }
    const close=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
    const ease=u=>u*u*(3-2*u);
    const mix=(a,b,u)=>a+(b-a)*u;
    const arc=u=>4*u*(1-u);
    const tileShape=new Path2D();
    tileShape.roundRect(-23,-24,46,48,7);
    function tile({ch,color},x,y,angle,size=1,pressed=false){
      place(x,y,size,angle,()=>{
        if(pressed){c.lineWidth=7;c.strokeStyle='#fff7ae';c.stroke(tileShape)}
        for(let i=0;i<3;i++){
          c.beginPath();c.roundRect(-22,-20-i*2,44,43,7);
          c.fillStyle=['#a74d24','#ffcf69',color][i];c.fill();
          c.strokeStyle=[brown,'#7c3d21','#ffd785'][i];c.lineWidth=i?2:3.5;c.stroke();
        }
        path('M-14 -21H14',null,'#fff7c0',1.3);
        glyph(ch,0,-2,29);
      });
    }
    // Pose the same painted head, shirt, backpack, sneakers and hands as the
    // standing and knitting frames. Hip and shoulder sockets move with the shirt.
    const shirt=new Path2D('M0 0H210V188L179 207L181 250L201 298L186 329H71L60 278H0Z');
    const trainer=new Path2D('M81 411L117 416L120 443L135 455L154 480L157 499H53Z');
    const fingers=[
      new Path2D('M119 174L120 165Q121 161 124 162Q119 160 123 157L131 156Q128 154 129 148Q132 144 138 150Q146 168 126 175Z'),
      new Path2D('M77 160L85 157L97 152Q106 154 96 161L107 162Q114 164 108 168Q114 174 104 177Q98 182 81 173Z')
    ];
    const segment=(a,b,u)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)});
    // Intersection of circles around the two endpoints. The knee bends forward,
    // the elbow bends down and behind the wrist.
    function joint(a,b,r,side){
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.01,Math.hypot(dx,dy));
      const k=side*Math.sqrt(Math.max(0,r*r-d*d/4))/d;
      return {x:a.x+dx*.5+dy*k,y:a.y+dy*.5-dx*k};
    }
    function line(a,b,width,color){
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    function leg(hip,foot,near){
      const skin=near?'#fdb680':'#e1996d';
      const ankle={x:foot.x,y:foot.y-12};
      const knee=joint(hip,ankle,20.5,1);
      const hem=segment(hip,knee,.47);
      for(const ink of [true,false]){
        line(knee,ankle,ink?11:8.6,ink?brown:skin);
        line(hip,knee,ink?13:10.7,ink?brown:skin);
      }
      line(hip,hem,16,brown);
      line(hip,hem,13.6,near?'#5c3a50':'#402735');
      line(hip,hem,8,near?'#69485d':'#4a2d41');
      place(ankle.x,ankle.y,.277,foot.angle,()=>{
        c.translate(-99,-448);c.clip(trainer);
        c.drawImage(team,72,43,210,500,0,0,210,500);
      });
    }
    // Alternate planted footprints in world space. Only the free foot moves,
    // and at both ends of a walk the pose resolves to the same quiet stance.
    function walk(x,from,to){
      const dir=Math.sign(to-from)||1, length=Math.abs(to-from);
      const n=Math.max(2,2*Math.round(length/60));
      const f=close(x,from,to)*n,i=Math.min(n-1,Math.floor(f)),u=f-i;
      const mark=j=>j<0?-7:j===0?7:j===n?length+7:j===n-1?length-7:(j+.5)*length/n;
      const step=Math.sin(Math.PI*u);
      const planted={x:dir*mark(i)+from,y:0,angle:0};
      const free={x:from+dir*mix(mark(i-1),mark(i+1),ease(u)),
        y:-step*(11-3*u),angle:step*(.95-1.28*u)};
      const feet=i%2?[planted,free]:[free,planted];
      return {feet,swing:(planted.x-free.x)*dir/56*(i%2?-1:1),bob:step*2.7};
    }
    function gait(x,from,to,over){
      const reverse=to<from,dir=reverse?-1:1;
      const spans=over?[[237,396,0,0,105]]:[[236,304,0,39,39],[354,396,39,0,16]];
      if(reverse)spans.reverse();
      let source=from;
      for(const [a,b,base,end,h] of spans){
        if(Math.max(from,to)<=a||Math.min(from,to)>=b)continue;
        const takeoff=reverse?b:a,land=reverse?a:b;
        if((x-takeoff)*dir<0)return walk(x,source,takeoff);
        if((x-land)*dir<0){
          const u=(x-a)/(b-a),air=arc(u);
          return {height:mix(base,end,u)+h*air,air,bob:1.8*air,swing:air*.5,
            feet:[-1,1].map(side=>({x:x+dir*side*(7+12*air),
              y:-air*(side<0?13:8),angle:(side<0?.85:-.18)*air}))};
        }
        source=land;
      }
      return walk(x,source,to);
    }
    function pose(x,dir,gait,bend,grip,up){
      const y=312-(gait.height??(x>=304&&x<=354?39:0));
      const feet=gait.feet.map(f=>({...f,x:(f.x-x)*dir}));
      const hip={x:-3*bend,y:-49-gait.bob+19*bend};
      const lean=.45*bend+.06*grip-.04*up;
      const socket=(a,b)=>({x:hip.x+a*Math.cos(lean)-b*Math.sin(lean),
        y:hip.y+a*Math.sin(lean)+b*Math.cos(lean)});
      const load={x:mix(30,36,bend)+4*up,y:mix(hip.y-18,-26,bend)-32*up};
      const hands=[];
      function arm(near){
        const shoulder=socket(near?-3:10,-33);
        const swing=(near?1:-1)*gait.swing;
        const loose={x:shoulder.x+5+17*swing,y:shoulder.y+30-8*swing};
        const spread=19+3*bend;
        const grasp={x:load.x+(near?-spread-1:spread),y:load.y+(near?6:1)};
        const wrist=segment(loose,grasp,grip);
        if(!near)wrist.x+=6*up*(1-grip);
        const elbow=joint(shoulder,near?wrist:{x:wrist.x-4,y:wrist.y},19,-1);
        const skin=near?'#ffb983':'#e49c70';
        const before=segment(shoulder,elbow,.8),after=segment(elbow,wrist,.2);
        function drawArm(){
          c.beginPath();c.moveTo(shoulder.x,shoulder.y);c.lineTo(before.x,before.y);
          c.quadraticCurveTo(elbow.x,elbow.y,after.x,after.y);c.lineTo(wrist.x,wrist.y);
          c.strokeStyle=brown;c.lineWidth=11;c.stroke();
          c.strokeStyle=skin;c.lineWidth=8.8;c.stroke();
        }
        if(!near || grip<=.6)drawArm();
        function sleeve(){
          place(shoulder.x,shoulder.y,1,Math.atan2(shoulder.x-elbow.x,elbow.y-shoulder.y),()=>{
            path('M-7 12Q-10 -6 -2 -7Q7 -9 8 11Q1 9 -7 12Z',near?'#fff3dc':'#f1cca7',brown,1.15);
            path('M-5 8Q0 6 6 8M-5 5Q-4 0 -2 -1',null,'#e4b088',.7);
          });
        }
        if(!near || grip<=.6)sleeve();
        const draw=()=>{
          // Both thumbs curl across the face. The near forearm passes in front
          // of the board and the far hand wraps around its right edge.
          if(near&&grip>.6){
            drawArm();sleeve();
          }
          place(wrist.x,wrist.y,.464,near?mix(.8,-.25,grip):mix(-1.5,0,grip),()=>{
            c.translate(near?-81:-133,near?-165:-160);
            c.clip(fingers[near?1:0]);
            c.drawImage(knit,180,0,180,288,0,0,180,288);
          });
        };
        if(grip>.6)hands.push(draw);else draw();
      }
      c.save();c.translate(x,y);c.scale(dir,1);
      arm(false);
      for(const i of [0,1])leg({x:hip.x+(i?-3:3),y:hip.y},feet[i],i);
      place(hip.x,hip.y,.29,lean,()=>{
        c.translate(-126,-318);c.clip(shirt);
        c.drawImage(team,72,43,210,500,0,0,210,500);
        // Repaint the shirt behind the sleeve, where the atlas holds a strap.
        path('M70 264L79 215L116 197L143 173L157 210L133 251L88 277Z','#307373');
        path('M85 255L112 193Q120 170 128 180L157 200L148 234L120 255L93 284Z','#ffedcf');
        path('M96 267Q149 198 127 182',null,brown,16);
        path('M96 267Q149 198 127 182',null,'#457f74',11);
        path('M147 210L154 236L143 244L142 230Z','#ffeecf');
        path('M145 235L155 242L150 231Z','#22b8b2');
      });
      arm(true);
      c.restore();
      return {x:x+load.x*dir,y:y+load.y,grasp(){
        c.save();c.translate(x,y);c.scale(dir,1);hands.forEach(draw=>draw());c.restore();
      }};
    }
    function bridge(age){
      for(let i=0;i<8;i++){
        const u=close(age,.065*i,.065*i+.43);
        if(!u)continue;
        place(615+i*19.5,309+76*(1-u)**3-31*arc(u),1,(1-u)*(i%2?.6:-.6),()=>{
          path('M-10 0H10V15L7 18H-9Z','#a14e2e',brown,2);
          path('M-10 -4H10V6H-10Z','#ffbf5d',brown,1.6);
          path('M-6 -1H6',null,'#ffec9c',2);oval(-3,12,2,2,brown);
        });
      }
    }
    function crossing(ctx,q,clock,active,actorOpacity=1){
      c=ctx;c.save();c.translate(0,-16);
      c.lineCap=c.lineJoin='round';
      shade(340,309,47);shade(550,311,21);
      sprite(items,[439,505,374,223],340,315,108,66);
      const acting=active && q.pick!==null;
      const tiles=places.map((p,i)=>({...p,ch:q.options[i]}));
      const chosen=tiles[q.pick],pending=tiles[q.hover],t=chosen?q.t:0;
      const spacing=160/q.word.length;
      const slotX=(q.blank-(q.word.length-1)/2)*spacing;
      const targetX=550+slotX;
      const pick=chosen?chosen.x-36:0;
      const arrive=(pick-start)/179;
      const leave=arrive+.75, lift=leave+(pole-pick)/179;
      const slot=lift+.58, drop=t-slot;
      const right=chosen?.ch===q.answer;
      const home=slot+1.04;
      const backtrack=chosen&&!right&&t>home;
      const from=backtrack?pole:t<arrive?start:pick,to=backtrack?start:t<arrive?pick:pole;
      const u=backtrack?close(t,home,home+(pole-start)/196):
        t<arrive?close(t,0,arrive):close(t,leave,lift);
      // Ease into a run and brake for the pickup and the sign.
      const ramp=.12;
      const travel=u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)*(1-u)/(2*ramp):u-ramp*.5;
      const x=mix(from,to,travel/(1-ramp));
      const stride=gait(x,from,to,q.pick!==1);
      const bend=ease(close(t,arrive,arrive+.32))*(1-ease(close(t,arrive+.39,leave)));
      const hold=ease(close(t,arrive,arrive+.32))*(1-ease(close(t,lift+.31,lift+.72)));
      const up=ease(close(t,lift,lift+.31))*(1-ease(close(t,lift+.31,lift+.65)));
      const offset=chosen?41*ease(close(t,lift-.57,lift))*(right?1:1-ease(close(drop,1.37,1.97))):0;
      sign(offset,q,spacing,slotX);
      if(right)bridge(drop);
      const hop=arc(close(drop,.03,.5));
      if(acting){
        c.save();c.globalAlpha*=actorOpacity;
        shade(62,310,42-hop*13);
        if(chosen && (drop>0 && drop<.58 || t>arrive+.26 && t<leave)){
          sprite(team,[1164,643,351,269],64,313-hop*19,95,73);
        }else sprite(team,[31,644,322,267],64,313,91,75);
        c.restore();
      }
      for(const a of tiles){
        if(a===chosen&&t>=arrive+.35)continue;
        shade(a.x,a.y+24,23);
        tile(a,a.x,a.y,a.angle,1,pending===a||a===chosen);
      }
      let runner;
      if(acting){
        c.save();c.globalAlpha*=actorOpacity;
        shade(x+4,310-39*(x>290&&x<389),29-(stride.air||0)*10);
        runner=pose(x,backtrack?-1:1,stride,bend,hold,up);
        c.restore();
      }
      if(chosen&&t>=arrive+.35){
        const take=ease(close(t,arrive+.35,leave));
        const toss=ease(close(t,lift+.31,slot));
        const rebound=right?0:close(drop,.24,.98);
        const tx=mix(mix(runner?.x??targetX,targetX,toss),chosen.x,rebound);
        const ty=mix(mix(t<lift+.31&&runner?runner.y:213,178-offset,toss),chosen.y,rebound)
          -112*arc(rebound)-9*arc(close(drop,.98,1.13))*(right?0:1);
        const size=mix(mix(1-.17*take,.85*spacing/40,toss),1,rebound);
        tile(chosen,tx,ty,chosen.angle*(1-take)-.027*toss+rebound*(2*Math.PI+.027+chosen.angle),size);
        if(right&&drop>0&&drop<.65){
          for(let i=0;i<12;i++){
            const a=i*Math.PI/6,rad=22+drop*82;
            place(targetX+rad*Math.cos(a),177-offset+rad*Math.sin(a),1-drop/.65,a,()=>{
              path('M-10 0L-2 -2L0 -6L2 -2L10 0L2 2L0 6L-2 2Z','#fff6a1','#e69324');
            });
          }
        }
      }
      if(runner){
        c.save();c.globalAlpha*=actorOpacity;runner.grasp();c.restore();
      }
      seed=87371;
      for(const x of [0,12,28,186,472,486,527,565,589,610,780,795,810,836]){
        flower(x,311,.5+r()*.93,x%3?'#fc5427':'#fff3c9');
      }

      c.restore();
    }
    Object.assign(api,{sky,thumbnail,crossing});
  }
})();
