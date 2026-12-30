'use strict';
// Hand-drawn frames in art/dad.png. Each pivot sits on the floor, not the
// centre of the crop. Hands reach 54 units forward in the kneeling pose.
const dadArt=(()=>{
  const sheet=new Image();
  sheet.src='art/dad.png';
  const frames={
    // left, top, width, height, pivot x, baseline, scale
    rest:[105,7,150,410,178,412,.444],
    wave:[397,5,179,411,470,412,.444],
    thumb:[708,6,165,410,781,412,.444],
    wink:[1012,5,151,411,1086,412,.444],
    stride:[8,437,348,368,172,809,.442],
    knee:[365,430,232,396,476,820,.442],
    lips:[709,423,154,407,781,826,.444],
    kiss:[997,423,220,407,1067,826,.444],
    pet:[33,942,300,301,170,1239,.443],
    assist:[340,902,272,340,442,1236,.37],
    rise:[676,853,263,390,749,1237,.385],
    lift:[984,838,249,406,1050,1240,.424]
  };
  function draw(c,x,y,dir,action,t){
    let frame='rest';
    if(action==='run'){
      frame=Math.floor(t*10)%2?'knee':'stride';
    }else if(action==='assist')frame='assist';
    else if(action==='boost'){
      frame=t<.045||t>=.43?'assist':t<.14||t>=.32?'rise':'lift';
    }else if(t>.12 && t<1.68){
      if(action==='kiss')frame=t<.72?'lips':'kiss';
      else if(action==='wink')frame=t>.46 && t<1.16?'wink':'rest';
      else if(action==='wave')frame='wave';
      else frame=action;
    }
    const [left,top,w,h,foot,base,s]=frames[frame];
    c.save();
    c.translate(x,y);
    c.scale(dir,1);
    c.drawImage(sheet,left,top,w,h,(left-foot)*s,(top-base)*s,w*s,h*s);
    if(frame==='kiss' && t>.78){
      const u=(t-.78)/.9;
      c.translate(57+47*u,-148-35*u);
      c.globalAlpha*=Math.min(1,5*u,5*(1-u));
      c.fillStyle='#ff6761';c.strokeStyle='#7b2c20';c.lineWidth=1.6;
      c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-18,-6,-5,-13,0,-6);
      c.bezierCurveTo(5,-13,18,-6,0,6);c.fill();c.stroke();
    }
    c.restore();
  }
  function portrait(c,x,y,r){
    c.save();c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.clip();
    c.drawImage(sheet,145,5,94,94,x-r,y-r,2*r,2*r);
    c.restore();
  }
  return {draw,portrait,sheet};
})();
