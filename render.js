'use strict';
const paint = (() => {
  const ctx = document.querySelector('canvas').getContext('2d');
  ctx.scale(2,2);
  const images = ['scenes','team','items','rest','knit'].map(name => {
    const img = new Image();
    img.src = 'art/' + name + '.png';
    return img;
  });
  const [bg,team,items,rest,knit] = images;
  const poses = [
    [74,46,207,493],[389,53,359,486],[835,67,255,467],[1142,64,388,423],
    [31,644,322,267],[387,666,367,217],[807,659,308,252],[1164,643,351,269]
  ];
  const gestures = [
    [54,40,248,505],[439,53,259,492],[788,39,285,506],[1140,48,382,497],
    [23,718,333,205],[435,630,263,293],[801,642,269,281],[1175,642,260,281]
  ];
  // The four cells share the same shoe anchor, including when facing left.
  function knitting(p,age,surface) {
    const work=age-1.05;
    const beat=(work%3.15)/.63;
    const stitch=beat%1;
    const frame=age<.44 ? 0 : work<0 ? 1 : stitch<.54 && beat<4 ? 2 : 3;
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.scale(p.dir,1);
    if(work>=0) {
      // Keep the wool on the same ledge, even when standing at the edge.
      const left=surface.x+11, right=surface.x+surface.w-11;
      const front=p.x+p.dir*34;
      const side=front>=left && front<=right ? 1 : -1;
      const drop=Math.min(1,work/.36);
      const pull=beat<4 ? Math.sin(Math.PI*stitch)**2 : 0;
      const x=10+(side*34-10)*drop+side*pull*1.6;
      const y=-55+44*drop*drop-Math.max(0,1-Math.abs(work-.45)/.09)*4;
      ctx.beginPath();
      ctx.moveTo(11,-53);ctx.quadraticCurveTo(x+side*(12-9*pull),y-6,x,y);
      ctx.strokeStyle='#84213e';ctx.lineWidth=2.5;ctx.stroke();
      ctx.strokeStyle='#ff7592';ctx.lineWidth=1.3;ctx.stroke();
      if(drop===1)shadow(x,0,10);
      ctx.save();ctx.translate(x,y);ctx.rotate(side*(drop*3+pull*.22));
      ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);
      ctx.fillStyle='#dc2355';ctx.fill();ctx.strokeStyle='#76203a';ctx.stroke();
      ctx.clip();ctx.lineWidth=1.6;ctx.strokeStyle='#ff93a3';
      for(let i=-2;i<=2;i++){
        ctx.beginPath();ctx.moveTo(-11,i*4-5);
        ctx.quadraticCurveTo(0,i*4+4,11,i*4+1);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.drawImage(knit,180*frame,0,180,288,-37.5,-120,75,120);
    ctx.restore();
  }

  function drawAgnes(p,seconds,t,surface) {
    if(p.ground && seconds>=1.75) {
      knitting(p,seconds-1.75,surface);
      return;
    }
    const pose=!p.ground?3:p.vx?1+Math.floor(p.stride/28)%2:0;
    sprite(team,poses[pose],p.x,p.y,[50,86,65,101][pose],pose===3?107:116+(pose?0:Math.sin(t*3)*1.3),p.dir);
  }

  function drawDog(dog){
    const {x,y,dir}=dog;
    const idle=dog.idle%8.7;
    if(idle>.65 && idle<1.6){
      sprite(rest,gestures[4],x+dir*2*Math.sin(idle*15),y,83,50,dir);
      return;
    }
    if(idle>=1.6 && idle<4.15 || idle>6.8 && idle<8.15){
      const scratching=idle>2.05 && idle<3.36;
      const pose=scratching?6+Math.floor((idle-2.05)*10)%2:5;
      sprite(rest,gestures[pose],x,y,pose===5?61:63,pose===5?68:65,dir);
      return;
    }
    const running=Math.abs(dog.vx)>26;
    const pose=dog.dash>.27&&dog.dash<.47?7:
      !dog.ground ? (dog.leap && Math.abs(dog.vy)>365?6:5) :
      running ? 5+Math.floor(dog.stride/22)%2 : 4;
    sprite(team,poses[pose],x,y,[76,98,76,87][pose-4],pose===5?55:62,dir);
  }
  const pieces = {
    blob:[40,62,369,346], spike:[441,17,359,395], cloud:[830,52,412,322],
    star:[65,490,300,256], log:[439,505,374,223], mushroom:[848,507,379,241],
    island:[7,951,405,180], earth:[444,934,363,205], tower:[837,841,412,358]
  };
  function sprite(img,rect,x,y,w,h,dir=1) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(dir,1);
    ctx.drawImage(img,...rect,-w/2,-h,w,h);
    ctx.restore();
  }
  const item = (name,...args) => sprite(items,pieces[name],...args);
  function platform(s, springTime=0) {
    const {x,y,w,type}=s;
    if(type==='log') return item('log',x+w/2,y+51,w,68);
    if(type==='cap'){
      const bend=Math.sin(springTime*20)*springTime*40;
      ctx.fillStyle='#88502c';
      ctx.fillRect(x+w/2-19,y+70,38,86);
      item('mushroom',x+w/2,y+124,w+18+bend,129-bend);
      return;
    }
    if(type==='mushroom') {
      const bend=Math.sin(springTime*20)*springTime*40;
      shadow(x+w/2,294,46);
      return item('mushroom',x+w/2,298,w+10+bend,71-bend);
    }
    const cloud=type==='cloud';
    const n=Math.ceil(w/(cloud?234:245)),size=w/n;
    for(let i=0;i<n;i++) {
      const center=x+(i+.5)*size;
      if(center<cam-150 || center>cam+994) continue;
      if(cloud) {
        item('island',center,y+72,size+12,82,i%2?-1:1);
        if(s.base){
          ctx.strokeStyle='#fff9d6';ctx.lineWidth=3;
          for(const d of [-1,1]){
            ctx.beginPath();ctx.moveTo(center-8,y+39+4*d);
            ctx.lineTo(center,y+39+11*d);ctx.lineTo(center+8,y+39+4*d);ctx.stroke();
          }
        }
      }
      else {
        ctx.fillStyle='#65381e';
        ctx.fillRect(center-size/2,y+22,size+1,125);
        item('earth',center,y+102,size+16,151,i%2?-1:1);
      }
    }
  }
  function shadow(x,y,width){
    ctx.fillStyle='#45241270';
    ctx.beginPath();ctx.ellipse(x,y,width,4,0,0,Math.PI*2);ctx.fill();
  }
  function impact(g){
    const age=1.55-g.invuln, p=g.p;
    if(age<.75){
      ctx.save();
      ctx.translate(p.x+29*Math.sin(age*3),p.y-122-64*age);
      ctx.globalAlpha=Math.min(1,(.75-age)*4);
      ctx.fillStyle='#d5352d';ctx.strokeStyle='#fff3cc';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(0,12);
      ctx.bezierCurveTo(-29,-6,-9,-18,0,-8);
      ctx.bezierCurveTo(9,-18,29,-6,0,12);
      ctx.fill();ctx.stroke();ctx.restore();
    }
    if(age<.22 && g.recoil){
      ctx.save();ctx.translate(p.x-g.push*32,p.y-40);
      ctx.strokeStyle='#fff4a8';ctx.lineWidth=4;ctx.lineCap='round';
      for(let i=0;i<8;i++){
        ctx.rotate(Math.PI/4);ctx.beginPath();
        ctx.moveTo(12+90*age,0);ctx.lineTo(26+30*age,0);ctx.stroke();
      }
      ctx.restore();
    }
    // A fading ring shows the grace period without blinking the player.
    ctx.save();ctx.globalAlpha=Math.min(.85,g.invuln*2);
    ctx.strokeStyle='#fff7bd';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.ellipse(p.x,p.y-53,49,66,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  function enemy(e,t) {
    const {x,y}=e;
    if(e.dead) return;
    if(e.type==='cloud') {
      const air=y+Math.sin(3*t)*5;
      if(e.warn||e.bolt) {
        ctx.fillStyle=e.bolt?'#ffe13a66':'#ffb13944';
        ctx.fillRect(x-38,air-8,76,e.floor-air+8);
        ctx.beginPath();
        ctx.moveTo(x,air-14);
        for(let i=1;i<=8;i++) ctx.lineTo(x+(e.bolt?(i%2?13:-13):0),air+i*(e.floor-air)/8);
        ctx.setLineDash(e.bolt?[]:[7,7]);
        ctx.strokeStyle='#ffae13';ctx.lineWidth=e.bolt?15:5;ctx.stroke();
        ctx.strokeStyle='#fff9bc';ctx.lineWidth=e.bolt?7:2;ctx.stroke();
        ctx.setLineDash([]);
      }
      item('cloud',x,air,98,76);
      if(e.warn || e.bolt){
        for(let i=0;i<e.remaining;i++){
          ctx.save();ctx.translate(x+21*(i-(e.remaining-1)/2),air-79);
          ctx.beginPath();ctx.moveTo(-2,-13);ctx.lineTo(-10,2);ctx.lineTo(-2,2);
          ctx.lineTo(-6,13);ctx.lineTo(10,-4);ctx.lineTo(2,-4);ctx.lineTo(8,-13);
          ctx.closePath();ctx.strokeStyle='#693229';ctx.lineWidth=3;
          ctx.stroke();ctx.fillStyle='#ffeb46';ctx.fill();ctx.restore();
        }
      }
    } else {
      shadow(x,e.floor,30);
      const bob=Math.sin(t*10+x*.006);
      if(e.action==='windup'){
        item('blob',x+Math.sin(t*60)*1.6,y+2,74,45,-e.dir);
        ctx.save();ctx.fillStyle='#b42215';ctx.strokeStyle='#fff5cd';
        ctx.lineWidth=5;ctx.lineJoin='round';
        if(e.hop){
          ctx.beginPath();ctx.moveTo(x-12,y-62);ctx.lineTo(x,y-78);ctx.lineTo(x+12,y-62);
          ctx.stroke();ctx.strokeStyle='#b42215';ctx.lineWidth=3;ctx.stroke();ctx.restore();
          return;
        }
        ctx.beginPath();ctx.moveTo(x-5,y-84);ctx.lineTo(x+5,y-84);
        ctx.lineTo(x+2,y-64);ctx.lineTo(x-2,y-64);ctx.closePath();
        ctx.moveTo(x+3,y-57);ctx.arc(x,y-57,3,0,Math.PI*2);
        ctx.stroke();ctx.fill();ctx.restore();
        return;
      }
      if(e.action==='rush'){
        ctx.save();ctx.translate(x,y-24);ctx.scale(e.dir,1);
        ctx.strokeStyle='#fff4cc';ctx.lineWidth=3;ctx.lineCap='round';
        for(let i=-1;i<=1;i++){
          ctx.beginPath();ctx.moveTo(-44,i*10);ctx.lineTo(-69+11*Math.abs(i)+bob*3,i*10);ctx.stroke();
        }
        ctx.restore();
        item('blob',x,y+2,74,57,-e.dir);
        return;
      }
      if(e.action==='rest'){
        item('blob',x,y+2,70,48+bob*2,-e.dir);
        return;
      }
      if(e.stun) {
        item('spike',x,y,68,31);
        for(let i=0;i<3;i++){
          const a=t*5+i*2*Math.PI/3;
          item('star',x+Math.cos(a)*22,y-36+Math.sin(a)*5,14,12);
        }
      } else if(e.action==='curl'){
        item('spike',x+Math.sin(45*t)*2,y+2,72,48,-e.dir);
      } else if(e.action==='roll'){
        ctx.save();ctx.translate(x,y-30);ctx.rotate(e.spin);item('spike',0,32,64,64,-e.dir);ctx.restore();
      } else item(e.type,x,y+2,66,61+bob*3,-e.dir);
    }
  }
  function flag(x,t) {
    ctx.fillStyle='#71391d';ctx.fillRect(x-3,169,6,126);
    ctx.fillStyle='#c13b29';ctx.beginPath();
    ctx.moveTo(x,171);ctx.lineTo(x+77,177+Math.sin(t*4)*4);
    ctx.lineTo(x+57,195);ctx.lineTo(x+77,218);ctx.lineTo(x,212);ctx.fill();
    item('star',x+27,207,35,30);
  }
  let cam=0, sparks=[];
  function burst(x,y) {
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      sparks.push({x,y,vx:Math.cos(a)*110,vy:Math.sin(a)*110-40,life:.48});
    }
  }
  function draw(g,t,dt,cover) {
    const {p,dog,level}=g;
    // Keep the return jump visible to the right of the hearts.
    const lookBack=132*Math.max(0,1-Math.max(0,Math.abs(p.x-2650)-118)/300);
    cam=cover?0:Math.max(0,Math.min(p.x-222-lookBack,g.finish-645));
    const offset=level===0?550:level===1?258:0;
    ctx.drawImage(bg,(cover ? 603 : offset+cam*.033),level*341+3,850,335,0,0,844,390);
    if(cover) {
      platform({x:-30,w:940,y:344,type:'ground'});
      sprite(team,poses[1],634,345,210,284);
      sprite(team,poses[5],491,345,182,108);
      item('star',721,102+4*Math.sin(t*2),81,69);
      return;
    }
    ctx.save();
    ctx.translate(-cam,0);
    if(level===1){
      for(let i=0;i<62;i++){
        const x=i*94+Math.sin(i+t)*10;
        if(x<cam-15 || x>cam+859)continue;
        const y=95+Math.sin(i*17)*84+Math.sin(i*9+t*1.6)*12;
        ctx.fillStyle='#ffdf6840';
        ctx.beginPath();ctx.arc(x,y,5+Math.sin(t*4+i)*2,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#fffaad';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();
      }
    }
    if(level===2) item('tower',g.finish+72,302,215,189);
    else flag(g.finish,t);
    for(const s of g.platforms){
      if(level===0 && s.type==='ground' && s.x+s.w<g.finish) {
        const edge=s.x+s.w;
        const shade=ctx.createLinearGradient(0,s.y,0,390);
        shade.addColorStop(0,'#2c150500');shade.addColorStop(1,'#29150eee');
        ctx.fillStyle=shade;ctx.fillRect(edge-4,s.y,108,115);
      }
    }
    for(const s of g.platforms) if(s.x+s.w>cam-20 && s.x<cam+864) platform(s,g.spring===s?g.springTime:0);
    if(level===1){
      for(let i=0;i<3;i++){
        ctx.fillStyle=['#7ddfedbb','#3582a6','#25527b'][i];
        ctx.beginPath();
        for(let x=0;x<=850;x+=5) ctx.lineTo(x+cam,363+i*11+Math.sin((x+cam)/17+t*3+i)*3);
        ctx.lineTo(cam+850,390);ctx.lineTo(cam,390);ctx.fill();
      }
    }
    for(const s of g.stars) if(!s.taken && Math.abs(s.x-cam-422)<460 && !(s.spring && s.x-cam>726))
      item('star',s.x,s.y+25+Math.sin(t*3+s.x*.02)*4,60,51);
    for(const e of g.enemies) if(Math.abs(e.x-cam-422)<500) enemy(e,t);
    if(dog.ground)shadow(dog.x,dog.y,36);
    if(p.ground)shadow(p.x,p.y,25);
    ctx.save();
    ctx.translate(0,2);
    drawDog(dog);
    if(g.recoil){
      ctx.save();ctx.translate(p.x,p.y-58);
      ctx.rotate(g.push*.38*Math.sin(Math.PI*g.recoil/.32));
      sprite(rest,gestures[3],0,58,87,113,-g.push);
      ctx.restore();
    }else {
      const surface=g.rest>=1.75 && g.platforms.find(s=>s.y===p.y && p.x>=s.x-12 && p.x<=s.x+s.w+12);
      drawAgnes(p,g.rest,t,surface||g.safe);
    }
    if(g.invuln)impact(g);
    ctx.restore();
    for(const a of sparks) {
      a.life-=dt;a.x+=dt*a.vx;a.y+=dt*a.vy;a.vy+=dt*240;
      ctx.fillStyle=a.life>.26?'#fffbd0':'#ffbd26';
      const size=Math.max(0,a.life*10);
      ctx.fillRect(a.x,a.y,size,size);
    }
    sparks=sparks.filter(a=>a.life>0);
    ctx.restore();
  }
  return {draw,burst,ready:Promise.all(images.map(i=>i.decode()))};
})();
