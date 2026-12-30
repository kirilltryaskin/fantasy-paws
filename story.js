'use strict';
// Times are local to the film. Neither the record timer nor the physics clock runs here.
const yarnStory=(()=>{
  const length={fall:8.7,blanket:4.9};
  const sounds={
    fall:[[1.18,'needles'],[1.83,'needles'],[2.46,'rollAway'],[3.06,'patter'],[3.54,'jump'],[3.96,'plop'],[4.28,'barkBelow'],[4.94,'jump'],[5.54,'tunnel'],[6.22,'drizzle'],[7.45,'land'],[7.78,'patter'],[8.05,'puppy']],
    blanket:[[.25,'needles'],[.88,'needles'],[1.46,'stitch'],[1.93,'stitch'],[2.33,'drizzle'],[2.95,'puppy'],[3.48,'star'],[4,'star']]
  };
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const jump=x=>4*x*(1-x);
  function ball(c,x,y,angle,r=12){
    c.save();c.translate(x,y);c.rotate(angle);
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle='#d42052';c.fill();
    c.strokeStyle='#7b1738';c.lineWidth=r*.16;c.stroke();c.clip();
    for(let i=-2;i<=2;i++){
      c.beginPath();c.moveTo(-r,i*r*.4-r*.5);c.quadraticCurveTo(0,i*r*.4+r*.35,r,i*r*.4);
      c.strokeStyle='#ff96ad';c.stroke();
    }
    c.restore();
  }
  function night(t,a){
    const {ctx:c,bg,platform,item,knitting,drawDog,drawAgnes,shadow}=a;
    c.drawImage(bg,110,685,850,335,0,0,844,390);
    item('tower',136,298,254,218);
    // Keep the seams between clouds clear of the knitting and take-off poses.
    platform({type:'cloud',x:-80,y:292,w:940});
    const bx=665, by=297+5*Math.sin(17*t)*Math.max(0,1-Math.abs(t-4.1)*4);
    const basket=()=>c.drawImage(wool.art,1200,0,400,400,bx-78,by-156,156,156);
    basket();
    if(t<2.4){
      shadow(337,296,29);knitting({x:337,y:296,dir:1},t,{x:0,w:844});
    }else{
      const u=clamp((t-2.4)/1.44), arc=clamp((u-.52)/.48);
      const x=371+294*u,y=284-87*jump(arc)-49*arc+49*arc**8;
      if(u<1){
        c.beginPath();c.moveTo(348,275);
        c.bezierCurveTo(376,326,x-72,249+40*Math.sin(t*7),x,y);
        c.strokeStyle='#b01650';c.lineWidth=3;c.stroke();
        ball(c,x,y,u*23);
      }
    }
    // Hide the divers behind the front rim, leaving their heads visible until they land.
    const run=clamp((t-2.88)/.66), leap=clamp((t-3.54)/.7);
    const dx=242+240*run+183*leap,dy=296-149*jump(leap)+85*leap**5;
    c.save();
    if(leap>.72){c.beginPath();c.rect(0,0,844,270);c.clip()}
    if(leap<1){
      if(!leap)shadow(dx,296,36);
      drawDog({x:dx,y:dy,dir:1,idle:run?0:t,vx:run?300:0,ground:!leap,dash:0,stride:run*240});
    }
    c.restore();
    if(t>=2.4){
      const jog=clamp((t-3.38)/.85), dive=clamp((t-4.94)/.8);
      const px=337+200*jog+128*dive,py=296-166*jump(dive)+116*dive**5;
      if(dive<1){
        if(!dive)shadow(px,296,26);
        c.save();
        if(dive>.72){c.beginPath();c.rect(0,0,844,270);c.clip()}
        c.translate(px,py);
        c.rotate(dive*.55+.21*jump(clamp((t-4.23)/.71)));
        drawAgnes({x:0,y:0,dir:1,ground:!dive,vy:500*(2*dive-1),vx:jog>0&&jog<1?240:0,stride:jog*200},0,t);
        c.restore();
      }
    }
    if(t>3.64){
      c.save();c.beginPath();c.ellipse(bx,by-85,79,21,0,0,Math.PI*2);
      c.rect(bx-80,by-85,160,210);c.clip();basket();c.restore();
    }
  }
  function spiral(t,a){
    const {ctx:c,item,drawDog,drawAgnes}=a;
    const u=clamp((t-5.38)/1.83);
    c.save();
    const cx=665-243*ease(u*4),cy=204;
    c.translate(cx,cy);
    c.beginPath();c.arc(0,0,660*Math.min(ease(u*4),ease((1-u)*4)),0,Math.PI*2);
    c.clip();c.fillStyle='#442353';c.fillRect(-850,-420,1700,840);
    for(let j=0;j<21;j++){
      const k=(j/21+u*1.25)%1, r=8+620*k*k;
      c.save();c.rotate(j*.57+t*2);
      c.beginPath();c.ellipse(0,0,r,r*.79,0,0,Math.PI*2);
      c.lineWidth=2+20*k;c.strokeStyle=['#a34676','#f47989','#ffdfab','#36bcb5'][j%4];c.stroke();
      if(j%3===0)item('star',r,10,38*k,34*k);
      c.restore();
    }
    c.rotate(-.27+u*1.48);
    ball(c,90,44,t*12,18);
    drawDog({x:5,y:80,dir:1,idle:0,ground:false,dash:0});
    drawAgnes({x:-85,y:14,dir:1,ground:false},0,t);
    c.restore();
  }
  function arrival(t,g,a){
    const {ctx:c,drawAgnes,drawDog,shadow}=a;
    c.drawImage(wool.bg,0,0,1012,390);
    wool.land(c,g,t,0);
    const u=clamp((t-6.94)/.84),v=clamp((t-6.87)/.58);
    const py=295-410*(1-u*u)-15*jump(clamp((t-7.78)/.26));
    const dy=295-370*(1-v*v)-10*jump(clamp((t-7.45)/.24));
    shadow(224,295,25*u);shadow(331,295,36*v);
    drawAgnes({x:224,y:py,dir:1,ground:u===1,vy:500*u,vx:0},0,t);
    drawDog({x:331,y:dy,dir:1,idle:0,ground:v===1,dash:0});
    ball(c,395+86*ease((t-7)/1.2),282-140*jump(clamp((t-7)/.81)),t*8);
  }
  function ending(t,g,a){
    const {ctx:c,draw,knitting,drawDog,shadow,drawAgnes}=a;
    c.save();
    const scale=1+ease(t/1.5)*.49;
    c.translate(844,285);c.scale(scale,scale);c.translate(-844,-285);
    g.cuddling=true;draw(g,t,0,false);g.cuddling=false;
    const happy=t>=2.9;
    wool.puppy(c,733,294,t,happy);
    shadow(620,295,27);
    if(t<2.28)knitting({x:620,y:294,dir:1},t+.85,{x:0,w:844});
    else drawAgnes({x:620,y:294,dir:1,ground:true,vx:0},0,t);
    const pull=ease(t/1.8);
    drawDog({x:491+46*pull,y:295,dir:1,ground:true,idle:happy?t-2.2:0,stride:pull*70,vx:pull<1?70:0,dash:0});
    const wrap=ease((t-2)/.94);
    const w=390-270*ease(t/2)+4*wrap;
    c.save();c.translate(565+169*wrap,268-42*jump(wrap)-5*wrap);c.rotate(-.05-.15*jump(wrap));
    for(let i=0;i<g.pattern.length;i++){
      const band=w/g.pattern.length;
      wool.cloth(c,-w/2+i*band,0,band+1,33,g.pattern[i]);
    }
    c.restore();
    if(happy)for(let i=0;i<3;i++){
      const age=clamp((t-2.92-i*.34)/1.25);
      c.save();c.translate(733+Math.sin(5*age+i*3)*20,199-58*age);
      c.scale(jump(age),jump(age));c.fillStyle='#d82b4a';c.strokeStyle='#fff5cd';c.lineWidth=2;
      c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-22,-7,-5,-16,0,-6);c.bezierCurveTo(6,-16,22,-7,0,9);c.fill();c.stroke();c.restore();
    }
    c.restore();
  }
  function draw(film,g,a){
    const t=film.t;
    if(film.type==='blanket')return ending(t,g,a);
    if(t<6.25)night(t,a);else arrival(t,film.world,a);
    if(t>5.38 && t<7.21)spiral(t,a);
  }
  return {draw,sounds,length};
})();
