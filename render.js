'use strict';
const paint = (() => {
  const ctx = document.querySelector('canvas').getContext('2d');
  ctx.scale(2,2);
  const images = ['scenes','team','items','rest','knit','wool','valley'].map(name => {
    const img = new Image();
    img.src = 'art/' + name + (name==='valley'?'.webp':'.png');
    return img;
  });
  const [bg,team,items,rest,knit] = images;
  wool.art=images[5];wool.bg=images[6];
  const poses = [
    [74,46,207,493],[389,53,359,486],[835,67,255,467],[1142,64,388,423],
    [31,644,322,267],[387,666,367,217],[807,659,308,252],[1164,643,351,269]
  ];
  const gestures = [
    [54,40,248,505],[439,53,259,492],[788,39,285,506],[1140,48,382,497],
    [23,718,333,205],[435,630,263,293],[801,642,269,281],[1175,642,260,281]
  ];
  // Transform the loose ends at source resolution. Applying shear during
  // reduction can change the sampling filter abruptly as the angle varies.
  const hair=document.createElement('canvas').getContext('2d');
  hair.canvas.width=359;hair.canvas.height=178;
  function hairSprite(img,[sx,sy,w,h],root,bottom,sway){
    const crown=img===knit?16:29;
    ctx.save();
    ctx.beginPath();
    ctx.rect(root-1,crown-1,w-root+1,bottom-crown+2);
    ctx.rect(0,bottom,w,h-bottom);
    ctx.clip();
    ctx.drawImage(img,sx,sy,w,h,0,0,w,h);
    ctx.restore();

    hair.clearRect(0,0,hair.canvas.width,hair.canvas.height);
    hair.setTransform(1,0,sway,1,-crown*sway,0);
    hair.drawImage(img,sx,sy,w,crown,0,0,w,crown);
    hair.setTransform(1,sway,0,1,0,-root*sway);
    hair.drawImage(img,sx,sy,root,bottom,0,0,root,bottom);
    hair.resetTransform();
    ctx.save();
    ctx.imageSmoothingQuality='medium';
    ctx.drawImage(hair.canvas,0,0,w,bottom,0,0,w,bottom);
    ctx.restore();
  }
  function hairDrift(t){
    return .055*Math.sin(3*t-.7)+.022*Math.sin(5.1*t);
  }
  function stillAgnes(x,y,dir,height,t){
    ctx.save();ctx.translate(x,y);ctx.scale(dir*50/207,height/493);
    ctx.translate(-207/2,-493);
    hairSprite(team,poses[0],72,178,hairDrift(t));
    ctx.restore();
  }

  // The four cells share the same shoe anchor, including when facing left.
  function knitting(p,age,surface,color=0) {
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
      ctx.strokeStyle=color?'#134954':'#84213e';ctx.lineWidth=2.5;ctx.stroke();
      ctx.strokeStyle=color?'#64eee0':'#ff7592';ctx.lineWidth=1.3;ctx.stroke();
      if(drop===1)shadow(x,0,10);
      ctx.save();ctx.translate(x,y);ctx.rotate(side*(drop*3+pull*.22));
      ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);
      ctx.fillStyle=color?'#109392':'#dc2355';ctx.fill();ctx.strokeStyle='#76203a';ctx.stroke();
      ctx.clip();ctx.lineWidth=1.6;ctx.strokeStyle=color?'#caffea':'#ff93a3';
      for(let i=-2;i<=2;i++){
        ctx.beginPath();ctx.moveTo(-11,i*4-5);
        ctx.quadraticCurveTo(0,i*4+4,11,i*4+1);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();ctx.translate(-37.5,-120);ctx.scale(75/180,120/288);
    hairSprite(knit,[180*frame,0,180,288],frame<2?34:42,frame===1?108:103,hairDrift(age));
    ctx.restore();
    if(color && frame>=2){
      ctx.save();
      ctx.beginPath();
      if(frame===2){
        ctx.moveTo(8,-66);ctx.lineTo(17,-59);ctx.lineTo(19,-44);
        ctx.lineTo(-3,-44);ctx.lineTo(-2,-56);
      }else ctx.roundRect(-6,-64,23,21,3);
      ctx.clip();ctx.scale(.5,.5);
      wool.cloth(ctx,-24,-148,78,82,color);
      ctx.restore();
    }
    ctx.restore();
  }

  // Preserve the painted head, shirt, backpack and trainers. Articulate the
  // limbs around the hip, so the support foot can stay planted during a step.
  const torso=new Path2D('M0 0H330V168H223Q241 205 210 292Q178 271 136 295L111 281 117 267 70 245 54 192 91 161H0Z');
  const pack=new Path2D('M75 240 Q82 214 115 194 L142 211 115 263 93 258Z');
  const trainer=new Path2D('M16 12L51 14 52 38Q75 60 81 67L87 90 6 94Z');
  const nearFist=new Path2D('M13 14Q24 15 39 15L44 25Q49 38 38 46L26 49 12 45 4 38 4 28 8 20Z');
  function leg(x,y,angle,near){
    const skin=near?'#ffb47d':'#df8758', shorts=near?'#57374b':'#402735';
    const d=Math.hypot(x,y), bend=Math.sqrt(Math.max(0,19*19-d*d/4))/d;
    const k=x/2+y*bend, h=y/2-x*bend;
    // Keep a single skin contour over the knee, even on a tightly folded step.
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(k*.78,h*.78);
    ctx.quadraticCurveTo(k,h,k+(x-k)*.22,h+(y-h)*.22);
    ctx.lineTo(x,y);
    ctx.lineWidth=9.3;ctx.strokeStyle='#4b231e';ctx.stroke();
    ctx.lineWidth=7.4;ctx.strokeStyle=skin;ctx.stroke();
    // A flat cuff follows the thigh instead of ending in another round joint.
    ctx.save();ctx.rotate(Math.atan2(h,k));
    ctx.beginPath();ctx.moveTo(0,-6);
    ctx.bezierCurveTo(-8,-6,-8,6,0,6);
    ctx.lineTo(13,5.6);ctx.quadraticCurveTo(15,0,13,-5.6);ctx.closePath();
    ctx.fillStyle=shorts;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#4b231e';ctx.stroke();
    ctx.restore();
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.scale(.235,.235);ctx.translate(-33,-45);ctx.clip(trainer);
    ctx.drawImage(team,140,445,135,100,0,0,135,100);ctx.restore();
  }
  function arm(x,y,swing,flex,near){
    const skin=near?'#ffb883':'#e48c60';
    const a=15*Math.sin(swing),b=15*Math.cos(swing);
    const u=a+13*Math.sin(swing+flex),v=b+13*Math.cos(swing+flex);
    ctx.save();ctx.translate(x,y);
    // One contour from shoulder to wrist. Ease around the bend instead of
    // drawing an outlined cap on each side of the elbow.
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(a*.76,b*.76);
    ctx.quadraticCurveTo(a,b,a+(u-a)*.27,b+(v-b)*.27);
    ctx.lineTo(u,v);
    ctx.lineWidth=8.5;ctx.strokeStyle='#4b231e';ctx.stroke();
    ctx.lineWidth=6.6;ctx.strokeStyle=skin;ctx.stroke();
    ctx.save();ctx.rotate(-swing);
    ctx.beginPath();ctx.moveTo(-5.4,8.5);
    ctx.bezierCurveTo(-6.7,-9,6.7,-9,5.4,8.5);
    ctx.quadraticCurveTo(0,6.3,-5.4,8.5);
    ctx.fillStyle=near?'#fff0d6':'#ecc8a8';ctx.fill();
    ctx.lineWidth=1;ctx.strokeStyle='#4b231e';ctx.stroke();
    ctx.restore();
    ctx.translate(u,v);
    if(near){
      // Use the inward-facing hand from the painted near arm, aligned to the wrist.
      ctx.rotate(-swing-flex);
      ctx.scale(.235,.235);ctx.translate(-25,-15);ctx.clip(nearFist);
      ctx.drawImage(team,389+64,53+250,55,52,0,0,55,52);
    }else{
      ctx.rotate(swing*.45);
      ctx.drawImage(team,389+271,53+172,40,43,-5,-5,10,11);
    }
    ctx.restore();
  }
  function drawAgnes(p,seconds,t,surface) {
    if(p.ground && seconds>=1.75)return knitting(p,seconds-1.75,surface);
    const sink=Math.sin(Math.PI*(p.landing||0)/.15);
    if(p.ground && !p.vx && !sink){
      stillAgnes(p.x,p.y,p.dir,116+Math.sin(t*3)*1.3,t);
      return;
    }
    const stepDistance=Game.agnesStepDistance, cycleDistance=2*stepDistance, supportDistance=30;
    const phase=(p.stride||0)/stepDistance;
    const air=!p.ground, speed=p.vx?1:0;
    const rise=Math.max(-1,Math.min(1,-(p.vy||0)/500));
    const tuck=1-rise*rise;
    const lead=p.lead||1;
    const swing=air?lead*(.38+.51*rise+.25*tuck):Math.cos((phase+.29)*Math.PI)*.68*speed;
    const stepProgress=phase%1*stepDistance;
    const flightProgress=distance=>Math.max(0,Math.min(1,(distance-supportDistance)/(stepDistance-supportDistance)));
    const flight=Math.sin(Math.PI*flightProgress(stepProgress))**2;
    // Let the hips rise into the push-off and settle through the landing.
    const bodyLift=8*Math.sin(Math.PI*(phase-.27))**2;
    const hip=(air||!speed?41:44+bodyLift)-6*sink;
    ctx.save();ctx.translate(p.x,p.y-hip);ctx.scale(p.dir,1);ctx.lineCap='round';
    function foot(side){
      if(air){
        const front=side===lead;
        const split=(speed?1:.52)*(.5+.5*rise+.6*tuck);
        leg(front?16*split:-21*split,31-(front?16:10)*tuck-(front?0:6)*rise,
          front?-.22*tuck:.28+.84*split,side>0);
      }else{
        const distance=(phase+(side>0?0:1))%2*stepDistance;
        // Each foot holds its footprint through push-off and lands a cycle later.
        const u=Math.max(0,(distance-supportDistance)/(cycleDistance-supportDistance));
        const arc=Math.sin(Math.PI*u);
        const x=15+cycleDistance*u*u*(3-2*u)-distance;
        // Lift the leading knee higher while the trailing foot is still clear.
        const clearance=arc*((.6+.4*arc)*(13+8*u)+flight*(3+15*u));
        const rollProgress=Math.max(0,1-Math.abs(distance-supportDistance)/14);
        const roll=.22*rollProgress*rollProgress*(3-2*rollProgress);
        // Lift the heel about the ball of the trainer so the toe stays planted.
        const toeX=10.3, toeY=10.1;
        const ankleX=toeX*(1-Math.cos(roll))+toeY*Math.sin(roll);
        const ankleLift=toeX*Math.sin(roll)-toeY*(1-Math.cos(roll));
        const tilt=arc*arc*(.42-.78*u)+roll;
        ctx.save();ctx.translate(side*2,0);
        leg(speed*(x+ankleX),hip-10-speed*(clearance+ankleLift),speed*tilt,side>0);
        ctx.restore();
      }
    }
    const lean=.035+.12*sink+(air?-.13*rise:.035*swing);
    const flex=air ? .97+.48*rise : .67;
    ctx.save();ctx.rotate(lean);
    arm(11,-24,swing+.1,flex+(air?0:.34*swing),false);
    ctx.restore();
    foot(-1);foot(1);
    ctx.rotate(lean);
    ctx.save();ctx.scale(.25,.25);ctx.translate(-166,-293);ctx.clip(torso);
    // The tips trail the takeoff, float up on descent and settle on contact.
    const hairPhase=flightProgress(stepProgress-5);
    const skip=speed*(.04-.14*Math.sin(hairPhase*2*Math.PI));
    const landing=(p.landing||0)/.15;
    const sway=air ? .04-.17*rise : skip*(1-landing)+.21*landing-.14*sink;
    hairSprite(team,poses[1],120,168,sway+.018*Math.sin(t*8));
    ctx.fillStyle='#457471';ctx.fill(pack);
    ctx.lineWidth=4;ctx.strokeStyle='#293634';ctx.stroke(pack);
    ctx.restore();
    arm(-3,-25,-swing-.05,flex-(air?0:.34*swing),true);
    ctx.restore();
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
  // Bend a grass tile along the same curve as the actors' feet. Cache only
  // the tiles that intersect a hill, at two samples per screen pixel.
  const slopes=new WeakMap();
  function hillside(s,i,center,width,g){
    let tiles=slopes.get(s);
    if(!tiles)slopes.set(s,tiles=[]);
    const left=center-width/2,top=s.y+g.elevation(center)-80;
    if(!tiles[i]){
      const tile=tiles[i]=document.createElement('canvas');
      tile.width=Math.ceil(width*1.5);tile.height=490;
      const c=tile.getContext('2d'),[sx,sy,sw,sh]=pieces.earth;
      const step=sw/tile.width;
      c.fillStyle='#65381e';
      for(let j=0;j<tile.width;j++){
        const x=left+width*(j+.5)/tile.width;
        const y=2*(s.y+g.elevation(x)-top);
        const u=(i%2?tile.width-j-1:j)*step;
        c.fillRect(j,y+44,1,tile.height);
        // Keep the grass blade height, stretching only the buried soil.
        c.drawImage(items,sx+u,sy,step,sh*.5,j,y-98,1,151);
        c.drawImage(items,sx+u,sy+sh*.5,step,sh*.5,j,y+52,1,tile.height-y-50);
      }
    }
    ctx.fillStyle='#65381e';
    ctx.fillRect(left,top+180,width,190);
    ctx.drawImage(tiles[i],left,top,width,tiles[i].height/2);
  }
  function platform(s, springTime=0,g) {
    const {x,y,w,type}=s;
    // The hollow and approaches are sandstone too. Keep their ground physics.
    if(type==='rock'||(type==='ground' && g?.level===4))return amber.rock(ctx,s,g);
    if(type==='log') return item('log',x+w/2,y+51,w,68);
    if(type==='cap'){
      const bend=Math.sin(springTime*20)*springTime*40;
      // River height is screen-relative. On a slope extend only the painted
      // stem to meet the water, leaving the cap aligned with its collision plane.
      const mid=x+w/2, width=w+18+bend, height=129-bend;
      const bottom=y+124;
      const extra=Math.max(0,375-(bottom+g.elevation(mid)-g.elevation(cam+281)));
      if(!extra)return item('mushroom',mid,bottom,width,height);
      const [sx,sy,sw,sh]=pieces.mushroom;
      const cut=164, stem=height*(sh-cut)/sh;
      const left=mid-width/2;
      ctx.drawImage(items,sx,sy,sw,cut,left,bottom-height,width,height-stem);
      ctx.drawImage(items,sx,sy+cut-1,sw,sh-cut+1,left,bottom-stem-height/sh,width,stem+extra+height/sh);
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
      }
      else if(g?.grades.length){
        hillside(s,i,center,size+16,g);
      }else {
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
  // Paint expressions in the original atlas coordinates, before mirroring or rolling.
  const brown='#391822', ivory='#fff5d9';
  function oval(x,y,w,h,fill,outline=0){
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
    ctx.fillStyle=fill;ctx.fill();
    if(outline){ctx.lineWidth=outline;ctx.strokeStyle=brown;ctx.stroke()}
  }
  function curve(x,y,cx,cy,endX,endY,width,color=brown){
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(cx,cy,endX,endY);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function faceBase(x,y,w,h,color){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const wash=ctx.createRadialGradient(0,0,.7,0,0,1);
    wash.addColorStop(0,color);wash.addColorStop(1,color+'00');
    oval(0,0,1,1,wash);ctx.restore();
  }
  function expression(e,t,playerX){
    const cloud=e.type==='cloud', spike=e.type==='spike';
    const ready=e.warn || e.action==='windup';
    const closed=e.bolt || e.action==='curl' || e.action==='roll';
    const beat=t+e.home*.017;
    const blink=(beat%2.63)<.12 && !ready;
    const near=Math.abs(e.x-playerX)<235;
    const tired=e.action==='rest' || (cloud && e.phase>=e.end && e.phase<e.end+.55);
    const breath=Math.sin(beat*5);
    const look=Math.tanh((playerX-e.x)/95)*(cloud?1:-e.dir);
    ctx.lineJoin=ctx.lineCap='round';
    if(cloud){
      faceBase(1005,217,96,59,'#858bb0');
      curve(947,157,958,189,982,207,14,'#858bb0');
      curve(946,157,983,188,983,212,12,'#858bb0');
      curve(941,186,967,194,995,222,25,'#858bb0');
      curve(996,220,1040,177,1085,140,21,'#858bb0');
      curve(1007,198,1054,155,1088,134,9,'#858bb0');
      curve(1008,214,1054,178,1089,170,17,'#858bb0');
      faceBase(1046,181,64,43,'#858bb0');
      faceBase(1016,263,58,47,'#898fb1');
      ctx.translate(1004,214);ctx.scale(1.16,1.12);
    }else if(spike){
      faceBase(548,216,74,78,'#ffcb83');
      faceBase(540,255,36,32,'#f6b570');
      ctx.translate(546,211);ctx.scale(.92,1);
    }else{
      faceBase(171,225,122,81,'#bd73a1');
      faceBase(158,265,54,32,'#b76b96');
      ctx.translate(166,226);ctx.scale(1.22,1);
    }
    const puff=cloud && ready ? 1+Math.sin(beat*15)*.08 : 0;
    for(const side of [-1,1]){
      const x=side*26;
      if(puff)oval(side*48,19,19*puff,15*puff,'#e5979a');
      if(e.stun){
        const a=t*10;
        oval(x,0,22,25,ivory,5);
        oval(x+Math.cos(a)*8,Math.sin(a)*8,9,12,brown);
      }else if(closed || blink){
        curve(x-17,4,x,-13,x+17,4,8);
      }else{
        const h=tired?10:ready?(cloud?22:12):spike&&near?29:21+breath*1.5;
        oval(x,0,22,h,ivory,5);
        const px=x+look*9,py=cloud?5:0;
        oval(px,py,9,Math.min(14,h-1),brown);
        oval(px-2,py-4,3,3,'#fff');
      }
      if(!e.stun && !blink){
        const slope=ready?22:spike?-11:tired?-7:9;
        const top=ready?-19:spike&&near?-39:-26;
        const inner=top+slope*.58,outer=top-slope*.6;
        curve(side*6,inner,x,top-5,side*46,outer,cloud?16:10);
        if(cloud)curve(side*6,inner,x,top-5,side*46,outer,8,'#ffbe28');
      }
    }
    if(e.stun || tired){
      oval(0,37,11,7+4*breath,brown);
    }else if(puff){
      curve(-14,32,0,39,14,32,6);
    }else if(ready){
      oval(0,36,25,10,ivory,5);
      for(const x of [-9,6])curve(x,30,x,36,x,42,3);
    }else if(e.bolt || e.action==='rush' || (spike && near && !closed)){
      oval(0,42,20,e.bolt?22:17,brown);
      oval(1,50,12,6,'#ff8473');
    }else if(cloud){
      curve(-22,32,0,61,24,29,7);
    }else{
      curve(-17,41,0,closed?43:24,18,41,7);
    }
  }

  // Remove the printed sparks from the old cloud silhouette.
  const cloudBody=new Path2D('M830 164 L924 161 L934 131 L959 98 L1000 52 H1136 L1143 131 L1168 135 L1188 145 L1242 165 V374 H830Z');
  function monster(e,t,playerX,w,h,feet,tilt=0){
    const [sx,sy,sw,sh]=pieces[e.type];
    const cloud=e.type==='cloud';
    ctx.save();
    ctx.translate(e.x,feet-h/2);ctx.rotate(tilt);
    ctx.scale((cloud?1:-e.dir)*w/sw,h/sh);
    ctx.translate(-sx-sw/2,-sy-sh/2);
    if(cloud)ctx.clip(cloudBody);
    if(e.type==='spike' && e.action==='patrol' && !e.stun){
      // Move the two boots separately and draw the spines over their cuffs.
      const stride=Math.sin(e.x/8);
      for(const side of [-1,1]){
        const left=side<0?sx:596;
        const width=side<0?155:sw-155;
        const lift=Math.max(0,side*stride)*28;
        ctx.drawImage(items,left,313,width,99,left+side*stride*8,313-lift,width,99);
      }
      ctx.drawImage(items,sx,sy,sw,300,sx,sy,sw,300);
    }else ctx.drawImage(items,sx,sy,sw,sh,sx,sy,sw,sh);
    expression(e,t,playerX);
    ctx.restore();
  }

  function discharge(x,top,bottom,t){
    const tick=Math.floor(t*22);
    ctx.save();ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(x,top);
    for(let i=1;i<=8;i++){
      const side=i%2?1:-1;
      ctx.lineTo(x+(i===8?0:side*(9+Math.sin(tick+i*7)*7)),top+(bottom-top)*i/8);
    }
    ctx.strokeStyle='#ffae13';ctx.lineWidth=10;ctx.stroke();
    ctx.strokeStyle='#fff9bc';ctx.lineWidth=5;ctx.stroke();
    ctx.restore();
  }
  function enemy(e,t,playerX) {
    const {x,y}=e;
    if(e.dead)return;
    const beat=t*10+e.home;
    const bob=Math.sin(beat);
    if(e.type==='cloud'){
      const air=y+Math.sin(3*t)*5;
      if(e.bolt)discharge(x,air-12,e.floor,t);
      monster(e,t,playerX,e.warn?105:98,e.bolt?65:e.warn?79:76,air,e.warn ? .025*bob : 0);
      return;
    }
    shadow(x,e.floor,30);
    if(e.stun){
      monster(e,t,playerX,68,43,y+2,.09*bob);
    }else if(e.action==='curl' || e.action==='windup'){
      monster(e,t,playerX,73,50+2*Math.sin(beat*3),y+2,.04*bob);
    }else if(e.action==='roll'){
      monster(e,t,playerX,64,64,y+2,e.spin);
    }else if(e.action==='rush'){
      monster(e,t,playerX,74,57,y+2,e.dir*.11);
    }else if(e.action==='rest'){
      monster(e,t,playerX,70,50+bob*2,y+2);
    }else{
      monster(e,t,playerX,66,63+bob*2,y+2,.08*bob);
    }
  }
  function waitingDog(dog,t,age){
    const u=Math.max(0,Math.min(1,(age-.44)/.62));
    const x=dog.x-44*u, y=dog.y;
    shadow(x,y,32);
    if(u>0&&u<1){
      const hop=4*u*(1-u);
      sprite(team,poses[6],x,y-27*hop,76,62,-1);
    }else if(age>.28&&age<.44){
      sprite(team,poses[7],x,y,87,62,-1);
    }else{
      sprite(rest,gestures[5],x,y,61,68+Math.sin(t*4),-1);
    }
    if(age>1.1){
      const k=Math.min(1,(age-1.1)*5);
      ctx.save();ctx.translate(x-12,y-99-22*k+2*Math.sin(age*5));ctx.scale(k,k);
      ctx.beginPath();ctx.moveTo(0,9);
      ctx.bezierCurveTo(-24,-5,-6,-17,0,-7);
      ctx.bezierCurveTo(6,-17,24,-5,0,9);
      ctx.fillStyle='#ed4742';ctx.fill();ctx.strokeStyle='#742332';ctx.lineWidth=1.6;ctx.stroke();
      ctx.restore();
    }
  }
  function meet(g,t,age,dt){
    const tower=g.level===2;
    const u=1-(1-Math.min(1,age/1.12))**3;
    const z=1+(tower?.68:1.12)*u;
    ctx.save();ctx.translate(844*(1-z),(tower?220:286)*(1-z));ctx.scale(z,z);
    draw(g,t+age,dt,false,age);
    ctx.restore();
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
  // Distant details follow the camera much more slowly than the playable ground.
  function breezeInLandscape(level,t){
    ctx.save();
    ctx.lineCap='round';
    if(level===0 || level===3){
      const woolly=level===3;
      for(let i=0;i<3;i++){
        const a=t+i*5.7;
        const x=(116+i*337+t*13+960-cam*.055)%960-58;
        const y=159+i*27+16*Math.sin(a*1.6)+6*Math.sin(a*3);
        ctx.save();
        ctx.translate(x+17*Math.sin(a*.9),y);
        ctx.rotate(.3+.32*Math.cos(a*1.6));
        ctx.scale(.62+.38*Math.sin(a*14),1);
        ctx.strokeStyle=woolly?'#88436b':'#773e30';
        ctx.fillStyle=woolly?(i===1?'#ffc458':'#fc94ba'):(i===1?'#ffad46':'#fff5ce');
        ctx.lineWidth=woolly?1.8:1;
        for(const side of [-1,1]){
          ctx.beginPath();
          ctx.ellipse(side*4,-2,3.8,5.7,side*.73,0,Math.PI*2);
          ctx.moveTo(side*3+2.8,3);ctx.ellipse(side*3,3,2.8,2.7,0,0,Math.PI*2);
          ctx.fill();ctx.stroke();
          if(woolly){
            ctx.beginPath();ctx.ellipse(side*4,-2,1.3,3.2,side*.73,0,Math.PI*2);ctx.stroke();
          }
        }
        ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(-1,-4,2,9);
        ctx.restore();
      }
    }else if(level===1 || level===4){
      for(let i=0;i<7;i++){
        const u=(i*.382+t*(.112+.007*i))%1;
        const x=(1956+i*423+u*137+17*Math.sin(13*u+i)-cam*.06)%978-60;
        ctx.save();
        ctx.translate(x,30+u*247+8*Math.sin(19*u+i));
        ctx.rotate(.6+Math.sin(10*u+i));
        ctx.scale(1,.65+.34*Math.cos(u*26));
        ctx.globalAlpha=.78*Math.min(1,u*7,(1-u)*7);
        ctx.fillStyle=level===1?(i%2?'#fbcc75':'#b7d568'):(i%2?'#f3924c':'#ffce73');
        ctx.beginPath();ctx.moveTo(-7,0);ctx.quadraticCurveTo(-2,-7,7,0);
        ctx.quadraticCurveTo(2,7,-7,0);ctx.fill();
        ctx.strokeStyle='#8c542d';ctx.lineWidth=.9;
        ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(3,0);ctx.stroke();
        ctx.restore();
      }
    }else if(level===2){
      ctx.strokeStyle='#fff5cf';
      for(let i=0;i<8;i++){
        const x=(977+139*i-cam*.044)%940-48,y=20+(i*61)%93;
        const r=1+2.7*Math.sin(t*1.6+i*7)**6;
        ctx.globalAlpha=r*.22;
        ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);
        ctx.moveTo(x,y-r*1.4);ctx.lineTo(x,y+r*1.4);ctx.stroke();
      }
      const u=(t+1)%6;
      if(u<1){
        const x=696-183*u,y=14+80*u;
        for(let i=0;i<12;i++){
          ctx.globalAlpha=Math.sin(u*Math.PI)*.83*(1-i/12);
          ctx.lineWidth=2-i*.13;
          ctx.beginPath();ctx.moveTo(x+i*5,y-i*2.19);ctx.lineTo(x+(i+1)*5,y-(i+1)*2.19);ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  // Only the featured actor gets a local clock and a throwaway pose. Physics,
  // collision volumes, AI timers and the random stream stay on the paused frame.
  function demonstration(g,e,age){
    const progress=(a,b)=>Math.max(0,Math.min(1,(age-a)/(b-a)));
    const ease=(a,b)=>{const u=progress(a,b);return u*u*(3-2*u)};
    const dir=Math.sign(g.p.x-e.x)||e.dir;
    const pose={...e,dir,stun:0};
    const distanceToPlayer=Math.abs(g.p.x-e.x);
    if(e.type==='blob'||e.type==='spike'||e.type==='cat'){
      // Keep short demonstrations on this side of logs and gaps.
      let reach=Math.max(0,Math.min(85,distanceToPlayer-80));
      for(const b of g.barriers){
        const edge=dir<0?b.x+b.w:b.x;
        const distance=(edge-e.x)*dir;
        if(distance>=0)reach=Math.min(reach,Math.max(0,distance-38));
      }
      if(e.type==='cat'){
        const out=progress(1.05,1.43),back=progress(1.63,2.01);
        const u=back||out;
        pose.bound=null;
        pose.wait=age>.87&&age<1.05?age-.87:0;
        pose.x+=dir*reach*(out-back);
        if(u>0&&u<1){
          pose.bound={age:u,duration:1};
          pose.y-=4*u*(1-u)*30;
        }
        if(back&&back<1)pose.dir=-dir;
      }else{
        const spike=e.type==='spike';
        const travel=ease(1.06,1.5)-ease(1.6,2.06);
        pose.x+=dir*reach*travel;
        if(age<1.06)pose.action=spike?'curl':'windup';
        else if(spike){
          pose.action='roll';pose.spin=dir*reach*travel/31;
        }else{
          if(age<1.5){
            pose.action='rush';
            if(e.hop)pose.y-=4*travel*(1-travel)*32;
          }else if(age<1.6)pose.action='rest';
          else{
            pose.action='patrol';pose.dir=-dir;
            pose.y-=6*Math.abs(Math.sin(travel*2*Math.PI));
          }
        }
      }
    }else if(e.type==='cloud'){
      pose.warn=age<1.26;
      pose.bolt=age>=1.26&&age<1.52;
      pose.y-=11*(ease(.6,1.24)-ease(1.26,1.45));
      pose.phase=age;pose.end=1.52;
    }else if(e.type==='pin'){
      pose.action=age<1.26?'sniff':'soft';
    }else if(e.type==='wind'){
      pose.action=age<1.06?'prepare':age<1.83?'gust':'patrol';
      pose.x-=dir*13*(ease(1.06,1.38)-ease(1.64,2.04));
    }else if(e.type==='bee'){
      if(age<1.06)pose.action='prepare';
      else if(age<1.84){
        pose.action=age<1.66?'pour':'stuck';
        pose.timer=Math.max(0,1.66-age);
        pose.spill=e.x+34*dir;
        const fall=progress(1.06,1.66)**3;
        pose.x+=dir*34*fall;
        pose.y+=(e.floor-e.y)*fall;
      }else{
        const rise=1-ease(1.84,2.3);
        pose.action='patrol';
        pose.x+=dir*34*rise;
        pose.y+=(e.floor-e.y)*rise;
      }
    }
    return pose;
  }

  function encounter(g,t,e,age){
    const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
    const amount=smooth(age/.56)*smooth((2.6-age)/.56);
    const moving=age>=.56&&age<(e.type==='bee'?2.3:2.06);
    const actor=moving?demonstration(g,e,age):e;
    const left=g.cameraX();
    const dy=g.elevation(e.x)-g.elevation(left+281);
    const x=e.x-left+(Math.sign(g.p.x-e.x)||e.dir)*(e.type==='wind'?79:26);
    // Keep the entire lightning column / honey drop and its landing in frame.
    const top=Math.min(e.y,e.floor-(e.type==='bee'?94:0))-93+dy;
    // Show the storm cloud's expression first, then pull back for the strike.
    const bottom=e.floor+dy+14-(e.type==='cloud'?(1-smooth((age-.87)/.38))*(e.floor-e.y):0);
    const zoom=Math.min(2.62,390/(bottom-top));
    const scale=1+(zoom-1)*amount;
    const pan=(mid,size)=>amount*Math.min(size*(zoom-1),Math.max(0,mid*zoom-size/2));
    ctx.save();
    ctx.translate(-pan(x,844),-pan((top+bottom)/2,390));
    ctx.scale(scale,scale);
    draw(g,t,0,false,0,{target:e,actor,time:moving?t+age-.56:t});
    ctx.restore();
  }

  function draw(g,t,dt,cover,meeting=0,demo=null) {
    const {p,level}=g;
    const family=level===2 && meeting>0;
    let dog=g.dog;
    cam=cover?0:g.cameraX();
    if(family){
      // Settle Klyukva by Agnes without moving the saved actors.
      const u=1-(1-Math.min(1,meeting/1.12))**3;
      cam+=62*u;
      dog={...dog,x:dog.x+(p.x-101-dog.x)*u,y:dog.y+(p.y-dog.y)*u,
        dir:1,vx:0,ground:true,idle:0,dash:0,refuse:0};
    }
    const entrance=cover?opening.entrance():1;
    // Scroll each landscape over its full painted width, including the last frame.
    const progress=cam/Math.max(1,g.finish-645);
    const offset=level===0?130:level===1?32:0;
    const carry=level===5 && g.question?.pick!=null ? g.question : null;
    const blend=carry?Math.min(1,carry.t/.09,(carry.duration[carry.pick]-carry.t)/.1):0;
    if(g.scenery)g.scenery.sky(ctx,cam,t);
    else if(level===4)amber.sky(ctx,cam,t);
    else if(level===3)ctx.drawImage(wool.bg,-progress*168,0,1012,390);
    else ctx.drawImage(bg,(cover ? 603+62*(1-entrance)**3 : offset+(bg.naturalWidth-850-offset)*progress),level*341+3,850,335,0,0,844,390);
    if(level<5 && !cover)breezeInLandscape(level,t);
    if(cover) {
      platform({x:-30,w:940,y:344,type:'ground'});
      // Bring the painted title scene into focus in three depth planes.
      const settle=(delay,duration)=>Math.max(0,1-Math.max(0,entrance-delay)/duration)**3;
      ctx.save();ctx.translate(634-92*settle(0,.66)-105,61);ctx.scale(210/359,284/486);
      hairSprite(team,poses[1],120,168,hairDrift(t));
      ctx.restore();
      const hop=settle(.12,.67);
      sprite(team,poses[5],491-116*hop,345-112*hop*(1-hop),182,108);
      const sparkle=1-settle(.58,.42);
      if(sparkle)item('star',721,102+4*Math.sin(t*2),81*sparkle,69*sparkle);
      return;
    }
    ctx.save();
    const grade=g.grades.length;
    const elevation=x=>grade?g.elevation(x):0;
    ctx.translate(-cam,-elevation(cam+281));
    if(level===1){
      for(let i=Math.floor(cam/94);i<cam/94+11;i++){
        const x=i*94+Math.sin(i+t)*10;
        if(x<cam-15 || x>cam+859)continue;
        const y=95+Math.sin(i*17)*84+Math.sin(i*9+t*1.6)*12;
        ctx.fillStyle='#ffdf6840';
        ctx.beginPath();ctx.arc(x,y,5+Math.sin(t*4+i)*2,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#fffaad';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();
      }
    }
    if(level===2) item('tower',g.finish+237,302,215,189);
    else if(level===3)wool.land(ctx,g,t,cam);
    else {
      const pole=g.finish+(g.hasDog?0:112);
      ctx.save();ctx.translate(0,elevation(pole));flag(pole,t);ctx.restore();
    }
    // The horizontal river is behind both banks. Only gaps reveal the waves.
    if(level===1){
      ctx.save();ctx.translate(0,elevation(cam+281));
      for(let i=0;i<3;i++){
        ctx.fillStyle=['#7ddfedbb','#3582a6','#25527b'][i];
        ctx.beginPath();
        for(let x=0;x<=850;x+=5) ctx.lineTo(x+cam,363+i*11+Math.sin((x+cam)/17+t*3+i)*3);
        ctx.lineTo(cam+850,390);ctx.lineTo(cam,390);ctx.fill();
      }
      ctx.restore();
    }
    if(level!==3)for(const s of g.platforms){
      if(s.x+s.w<=cam-20||s.x>=cam+864||s.gate)continue;
      ctx.save();
      if(s.type!=='ground' && s.type!=='rock'){
        const mid=s.x+s.w/2;
        ctx.translate(0,elevation(mid));
        if(s.type==='log'){
          ctx.translate(mid,s.y+46);
          ctx.rotate(Math.atan2(elevation(s.x+s.w)-elevation(s.x),s.w));
          ctx.translate(-mid,-s.y-46);
        }
      }
      platform(s,g.spring===s?g.springTime:0,g);
      ctx.restore();
    }
    if(g.stops)for(const q of g.stops){
      if(q.origin>cam+844 || q.origin+844<cam)continue;
      ctx.save();ctx.translate(q.origin,elevation(q.origin));
      if(level===6)honey.crossing(ctx,q);
      else wind.crossing(ctx,q,t,carry===q,blend);
      ctx.restore();
    }
    for(const s of g.stars) if(!s.taken && Math.abs(s.x-cam-422)<460 && !(s.spring && s.x-cam>726))
      item('star',s.x,s.y+elevation(s.x)+25+Math.sin(t*3+s.x*.02)*4,60,51);
    for(const source of g.enemies) if(!source.dead && Math.abs(source.x-cam-422)<500){
      const featured=source===demo?.target;
      const e=featured?demo.actor:source, now=featured?demo.time:t;
      ctx.save();ctx.translate(0,elevation(e.x));
      if(e.type==='wind'||e.type==='bee')breeze.draw(ctx,g,e,now);
      else if(e.type==='cat'||e.type==='pin')wool.actor(ctx,e,now,g);
      else enemy(e,now,p.x);
      ctx.restore();
    }
    if(g.cuddling){ctx.restore();return}
    if(level===2 && g.finish-cam<800){
      // Dad is already waiting at the tower when it comes into view.
      const x=g.finish+118;
      shadow(x,294,33);
      if(meeting>1.04)dadArt.draw(ctx,x,294,-1,'kiss',meeting-1.04);
      else dadArt.draw(ctx,x,294,-1,'wave',meeting-.12);
    }
    if(g.dad){
      const {x,y,dir,action,t:age}=g.dad;
      ctx.save();
      ctx.translate(0,elevation(x));
      ctx.globalAlpha*=g.dad.opacity??1;
      shadow(x,y,33);
      dadArt.draw(ctx,x,y,dir,action,age);
      ctx.restore();
    }
    ctx.save();
    if(carry){
      ctx.globalAlpha*=1-blend;
    }
    if(g.hasDog&&!dog.away&&!carry&&dog.ground)shadow(dog.x,dog.y+elevation(dog.x),36);
    if(!carry&&p.ground)shadow(p.x,p.y+elevation(p.x),25);
    ctx.save();
    ctx.translate(0,2+elevation(dog.x));
    if(!g.hasDog){
      if(dog.x<cam+904)waitingDog(dog,t,meeting);
    }else if(family){
      if(meeting>.55 && meeting<.79)sprite(team,poses[7],dog.x,dog.y,87,62,1);
      else if(meeting>.79)sprite(rest,gestures[5],dog.x,dog.y,61,68+Math.sin(t*4),1);
      else drawDog(dog);
    }else if(carry){
      if(dog.chasing){if(!dog.away)drawDog(dog)}
      else drawDog({...dog,x:carry.origin+64,y:294,dir:1,vx:0,ground:true,idle:0});
      if(carry.t>1 && carry.options[carry.pick]===carry.answer)ctx.translate(492-151,0);
    }else if(dog.away){
      // Klyukva is still barking outside the frame.
    }else if(dog.refuse>0){
      const shake=Math.sin(dog.refuse*22);
      sprite(rest,gestures[5],dog.x+shake*3,dog.y,61,65+shake*3,dog.dir);
    }else if(g.activeLoop && dog.ground && Math.abs(p.x-g.activeLoop.x)<210 && Math.abs(g.activeLoop.x-dog.x)>10){
      drawDog({...dog,idle:0,vx:0,dir:Math.sign(g.activeLoop.x-dog.x)});
    }else drawDog(dog);
    ctx.translate(0,elevation(p.x)-elevation(dog.x));
    if(meeting){
      const hop=Math.max(0,1-((meeting-(family?1.17:.78))/.31)**2);
      if(hop)sprite(rest,gestures[2],p.x,p.y-18*hop,67,113);
      else stillAgnes(p.x,p.y,1,116+Math.sin(t*3),t);
    }else if(g.recoil){
      ctx.save();ctx.translate(p.x,p.y-58);
      ctx.rotate(g.push*.38*Math.sin(Math.PI*g.recoil/.32));
      sprite(rest,gestures[3],0,58,87,113,-g.push);
      ctx.restore();
    }else {
      const surface=g.rest>=1.75 && g.platforms.find(s=>s.y===p.y && p.x>=s.x-12 && p.x<=s.x+s.w+12);
      if(g.weave)knitting(p,1.05+g.weave.age,g.safe,g.weave.color);
      else drawAgnes(p,g.canChoose?0:g.rest,t,surface||g.safe);
    }
    if(g.invuln&&!meeting)impact(g);
    ctx.restore();
    ctx.restore();
    for(const a of sparks) {
      a.life-=dt;a.x+=dt*a.vx;a.y+=dt*a.vy;a.vy+=dt*240;
      ctx.fillStyle=a.life>.26?'#fffbd0':'#ffbd26';
      const size=Math.max(0,a.life*10);
      ctx.fillRect(a.x,a.y+elevation(a.x),size,size);
    }
    sparks=sparks.filter(a=>a.life>0);
    ctx.restore();
    if(level===3){
      wool.blanket(ctx,g,t,cam);
      if(g.canChoose)wool.choice(ctx,g,t);
    }
  }
  // Local film clock, independent of the last hit, camera and level timer.
  const retryHead=new Path2D('M50 40H280V209L220 220 189 216 110 236H50Z');
  const retryBody=new Path2D('M92 268L171 219 189 213 200 191 218 197 221 217 271 244 254 276 246 276 247 306 263 347 290 544H90Z');
  const retryFist=new Path2D('M649 286 Q649 273 660 271 Q672 253 687 278 Q699 303 674 308 Q652 314 649 286Z');
  function ending(t){
    // A moonlit pause between adventures. The star the pair follows keeps travelling.
    const ease=(start,length)=>{
      const u=Math.min(1,Math.max(0,(t-start)/length));
      return u*u*(3-2*u);
    };
    cam=0;
    ctx.save();
    ctx.drawImage(bg,20+55*ease(0,3),685,1060,335,0,0,844,390);
    platform({type:'ground',x:-40,y:350,w:940});
    const walk=Math.min(t,1.35),x= -74+310*walk-75*walk*walk;
    const jump=Math.min(1,Math.max(0,(t-1.35)/.8));
    const dogRun=Math.min(1.7,t),dogX=-155+300*dogRun-77*dogRun*dogRun;
    shadow(x,351,49);shadow(dogX,352,55);
    ctx.save();ctx.translate(x,353);ctx.scale(1.85,1.85);
    if(t<1.35)drawAgnes({x:0,y:0,dir:1,vx:245,stride:walk*240,ground:true},0,t);
    else if(jump<1)sprite(rest,gestures[2],0,-4*jump*(1-jump)*37,67,110);
    else sprite(rest,gestures[0],0,0,56,114+Math.sin(t*3));
    ctx.restore();
    ctx.save();ctx.translate(dogX,355);ctx.scale(1.85,1.85);
    if(t<1.7)drawDog({x:0,y:0,vx:275,stride:dogRun*232,dir:1,ground:true,idle:0});
    else sprite(rest,gestures[5],0,0,61,68+Math.sin(t*4)*.85);
    ctx.restore();
    const u=ease(1.55,1.62);
    const sx=287+486*u,sy=100+178*u-115*Math.sin(Math.PI*u);
    ctx.globalAlpha=ease(.85,.46);
    for(let i=1;i<=16;i++){
      const v=Math.max(0,u-i*.012);
      ctx.fillStyle='#ffdf86';
      ctx.beginPath();ctx.arc(287+486*v,100+178*v-115*Math.sin(Math.PI*v),1.9*(1-i/17)*Math.sin(u*Math.PI),0,Math.PI*2);ctx.fill();
    }
    const size=54-12*u+3*Math.sin(t*3);
    item('star',sx,sy+size/2+5*Math.sin(t*3),size*1.12,size);
    ctx.restore();
  }
  function retry(g,t){
    const ease=(start,end)=>{
      const u=Math.min(1,Math.max(0,(t-start)/(end-start)));
      return u*u*(3-2*u);
    };
    const wipe=ease(.31,.73)-ease(2.07,2.52);
    const sob=wipe*Math.sin(t*15);
    const run=Math.max(0,t-2.8);
    const step=run<.2?run*run/.4:run-.1;
    const distance=step*660;
    const floor=346, x=434+distance;
    ctx.save();
    // A close-up of the same landscape on a clear stretch of ground.
    cam=0;
    if(g.level===3){
      ctx.drawImage(wool.bg,-80,0,1012,390);
      wool.land(ctx,{finish:1100,platforms:[{type:'wool',x:-40,y:floor,w:950}]},t,0);
    }else{
      if(g.scenery)g.scenery.sky(ctx,0,t);
      else if(g.level===4)amber.sky(ctx,0,t);
      else ctx.drawImage(bg,[550,258,245][g.level],g.level*341+3,850,335,0,0,844,390);
      platform({type:g.level===2?'cloud':g.level===4?'rock':'ground',x:-40,y:floor,w:940});
    }
    ctx.fillStyle='rgba(28,24,52,.24)';ctx.fillRect(0,0,844,390);
    if(g.hasDog){
      const chase=Math.max(0,t-2.89)*844;
      const dogX=202+chase;
      shadow(dogX,floor,72);
      ctx.save();ctx.translate(dogX,floor+3);ctx.scale(2.16,2.16);
      if(chase)drawDog({x:0,y:0,dir:1,vx:330,stride:chase/2.16,ground:true,idle:0});
      else sprite(rest,gestures[5],0,0,62,69+Math.sin(t*5)*1.4);
      ctx.restore();
    }
    shadow(x,floor,60);
    ctx.save();ctx.translate(x,floor+3);
    if(run){
      ctx.scale(2.6,2.6);
      drawAgnes({x:0,y:0,dir:1,ground:true,vx:254,stride:distance/2.6+21},0,t);
    }else{
      // Keep her shoes planted. Only the head and arms follow each sob.
      const nod=.09+.26*wipe+.031*sob+.15*ease(2.52,2.8);
      const lift=ease(.24,.53)-ease(2.23,2.53);
      ctx.scale(.60,.60);ctx.translate(-193,-537);
      ctx.lineCap=ctx.lineJoin='round';
      ctx.save();ctx.clip(retryBody);ctx.drawImage(rest,0,0);ctx.restore();
      // Reconstruct the backpack and shirt hidden by the resting arm.
      ctx.fillStyle='#347972';
      ctx.fill(new Path2D('M110 276L130 267 159 288 160 329 133 321 109 294Z'));
      ctx.fillStyle='#ffefd6';
      ctx.fill(new Path2D('M165 291L199 287 198 317 163 339 154 339Z'));
      ctx.strokeStyle='#4b231e';ctx.lineWidth=4;
      ctx.stroke(new Path2D('M163 284L153 341'));
      ctx.strokeStyle='#fa554d';ctx.lineWidth=9;
      ctx.stroke(new Path2D('M177 310L212 280'));
      function hand(near,fx,fy){
        const color=near?'#ffbf90':'#e59665';
        const elbow=near?122+29*wipe:287+13*wipe;
        const height=306-76*wipe+sob*4;
        const sx=near?141:259;
        ctx.beginPath();ctx.moveTo(sx,259);ctx.lineTo(elbow,height);ctx.lineTo(fx,fy);
        ctx.strokeStyle='#49221d';ctx.lineWidth=31;ctx.stroke();
        ctx.strokeStyle=color;ctx.lineWidth=24;ctx.stroke();
        ctx.strokeStyle=near?'#ffdab0':'#ffb680';ctx.lineWidth=5;
        ctx.beginPath();ctx.moveTo(elbow-6,height-6);ctx.lineTo(fx-6,fy-6);ctx.stroke();
        ctx.save();ctx.translate(fx,fy);ctx.rotate(near?.23:-.41);
        ctx.scale(near?1:-1,1);ctx.translate(-669,-286);
        ctx.clip(retryFist);ctx.drawImage(rest,0,0);ctx.restore();
      }
      const headY=206+4*sob;
      function rub(near){
        const eye=near?9+6*Math.sin(t*18):49+4*Math.sin(t*18+.8);
        const cheek=-58+6*Math.cos(t*18+(near?0:.8));
        const fx=206+eye*Math.cos(nod)-cheek*Math.sin(nod);
        const fy=headY+eye*Math.sin(nod)+cheek*Math.cos(nod);
        const restX=near?172:266;
        hand(near,restX+(fx-restX)*wipe,312+(fy-312)*wipe);
      }
      ctx.save();ctx.translate(206,headY);ctx.rotate(nod);ctx.translate(-206,-206);
      ctx.save();ctx.clip(retryHead);ctx.drawImage(rest,0,0);ctx.restore();
      // The shades slide up into her hair while she wipes her eyes.
      ctx.fillStyle='#ffcb9d';
      ctx.fill(new Path2D('M178 166L182 126Q219 99 247 120L259 147 255 170 222 177Z'));
      ctx.fillStyle='#ffac8b';
      ctx.beginPath();ctx.ellipse(203,158,13,6,0,0,Math.PI*2);ctx.fill();
      function line(d,width,color='#54241c'){
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(new Path2D(d));
      }
      line('M199 127Q211 126 216 118M243 116Q247 121 254 121',4.5,'#98502f');
      line('M196 140Q208 150 220 138M243 136Q249 144 256 134',4);
      line('M231 150Q240 142 240 151',2,'#b96640');
      line('M219 177Q231 '+(162+sob*4)+' 244 174',4);
      ctx.save();ctx.translate(-11*lift,-38*lift);
      line('M166 166L196 142Q226 126 242 134',9,'#5c1516');
      line('M166 166L196 142Q226 126 242 134',5,'#df2841');
      for(const [u,v,w,h] of [[211,143,18,14],[251,138,12,14]]){
        ctx.beginPath();ctx.ellipse(u,v,w,h,-.2,0,Math.PI*2);
        ctx.fillStyle='#361e21';ctx.fill();
        ctx.strokeStyle='#49151b';ctx.lineWidth=8;ctx.stroke();
        ctx.strokeStyle='#d62039';ctx.lineWidth=4;ctx.stroke();
        ctx.fillStyle='#81514b';ctx.beginPath();ctx.ellipse(u-5,v-4,2,6,-.7,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
      for(let i=0;i<6;i++){
        const age=(t-.52-i*.275)/.49;
        if(age<0||age>1)continue;
        const sign=i%2?1:-1;
        ctx.save();ctx.translate(228+sign*(34+88*age)+28*age*age,152-38*age+146*age*age);
        ctx.rotate(sign*.45-.3);ctx.scale(1.38,1.38);ctx.globalAlpha=1-age**3;
        const drop=new Path2D('M0 -12Q-15 7 0 8Q15 7 0 -12Z');
        ctx.fillStyle='#8fe8ff';ctx.fill(drop);
        ctx.lineWidth=2;ctx.strokeStyle='#386184';ctx.stroke(drop);
        line('M-3 2L-2 0',3,'white');ctx.restore();
      }
      ctx.restore();
      rub(false);rub(true);
    }
    ctx.restore();
    ctx.fillStyle='#182339';
    ctx.globalAlpha=1-ease(0,.23)+ease(3.76,4);
    ctx.fillRect(0,0,844,390);
    ctx.restore();
  }

  function story(film,g){
    // The film's cloud floor is in screen coordinates, even after the tower finish.
    cam=0;
    yarnStory.draw(film,g,{ctx,draw,knitting,drawAgnes,drawDog,team,poses,rest,gestures,sprite,shadow,platform,item,bg});
  }
  function dogPortrait(canvas){
    canvas.getContext('2d').drawImage(team,157,637,204,204,0,0,canvas.width,canvas.height);
  }
  images.push(dadArt.sheet);
  let decoded=0;
  const assets=[...images.map(i=>i.decode()),wind.ready,honey.ready,breeze.ready];
  const ready=Promise.all(assets.map(asset=>asset.then(()=>opening.progress(++decoded/assets.length))));
  return {draw,burst,story,retry,meet,encounter,ending,dogPortrait,ready};
})();
