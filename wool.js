'use strict';
// The valley's knitted surfaces are painted once, then tiled in world space.
const wool=(()=>{
  const berry=['#751931','#d83460','#ff8290','#ffd3c6'];
  const mint=['#134954','#109392','#64eee0','#caffea'];
  const honey=['#8c4827','#e18c3c','#ffc568','#fff0b3'];
  const ivory=['#a46045','#dda37b','#ffdcac','#fff4d5'];
  const colors=[berry,mint,honey,ivory];
  const tiles=[];
  const tau=Math.PI*2;
  const path=d=>new Path2D(d);
  function stroke(c,p,hue,w){
    c.strokeStyle=hue;c.lineWidth=w;c.stroke(p);
  }
  function fill(c,p,hue){
    c.fillStyle=hue;c.fill(p);
  }
  function ellipse(c,x,y,rx,ry,hue,rotation=0){
    c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,tau);
    c.fillStyle=hue;c.fill();
  }
  function cord(c,p,palette,w){
    stroke(c,p,palette[0],w+3);
    stroke(c,p,palette[1],w);
    c.save();c.translate(0,-w*.16);
    stroke(c,p,palette[2],w*.45);
    c.setLineDash([w*.36,w*.8]);
    stroke(c,p,palette[3],w*.22);
    c.restore();
  }
  function swatch(index){
    if(tiles[index])return tiles[index];
    const tile=document.createElement('canvas');
    tile.width=384;tile.height=288;
    const c=tile.getContext('2d');
    c.scale(2,2);
    const [rim,shade,yarn,shine]=colors[index];
    c.fillStyle=rim;c.fillRect(0,0,192,144);
    for(let y=-12;y<=156;y+=12){
      for(let x=8;x<192;x+=16){
        for(const side of [-1,1]){
          const a=-side*.51;
          ellipse(c,x+side*4,y,4.6,9,shade,a);
          ellipse(c,x+side*4.1,y-1,3.8,7.8,yarn,a);
          ellipse(c,x+side*4.4-1,y-2,1.3,5.5,shine,a);
          ellipse(c,x+side*4.4+1,y-2,.35,5,shine,a);
        }
      }
    }
    const fade=c.createLinearGradient(0,0,0,108);
    fade.addColorStop(0,'#400c1733');fade.addColorStop(.33,'#400c1700');fade.addColorStop(1,'#400c1799');
    c.fillStyle=fade;c.fillRect(0,0,192,144);
    tiles[index]=tile;return tile;
  }
  function cloth(c,x,y,w,h,index=0){
    if(w<=0||h<=0)return;
    const edge=new Path2D();
    edge.roundRect(x,y,w,h,Math.min(11,h/2));
    c.save();stroke(c,edge,colors[index][0],5);
    c.clip(edge);
    const tile=swatch(index);
    for(let i=0;i<w;i+=192)c.drawImage(tile,x+i,y,192,144);
    c.restore();
  }
  function bank(c,s,cam){
    const {x,y,w}=s;
    const left=Math.max(x,Math.floor((cam-60)/192)*192);
    const right=Math.min(x+w,cam+1080);
    cloth(c,left,y,right-left,122,s.yarn??3);
    // A ribbed hem gives the actual landing edge a single crisp silhouette.
    const rib=new Path2D();
    rib.moveTo(left+4,y+3);rib.lineTo(right-4,y+3);
    cord(c,rib,honey,12);
    const braid=new Path2D();
    for(let i=Math.ceil((left-x)/24);x+i*24+24<=right;i++){
      const u=x+i*24;
      braid.moveTo(u+3,y+11);braid.quadraticCurveTo(u+12,y+23,u+23,y+11);
    }
    cord(c,braid,ivory,5);
  }
  function needle(c,s){
    const {x,y,w}=s;
    const body=path('M0 0 H'+(w-22)+' L'+w+' 5 L'+(w-22)+' 12 H0Z');
    c.save();c.translate(x,y);
    stroke(c,body,'#713726',5);fill(c,body,'#dc8537');
    stroke(c,path('M0 3 H'+(w-22)+' L'+(w-10)+' 5'),'#fff1a7',3);
    ellipse(c,4,6,9,14,'#713726');ellipse(c,4,5,7,12,'#ffc460');
    ellipse(c,2,1,2,5,'#fff7c0');
    c.translate(18,6);
    for(let i=0;i<5;i++){
      ellipse(c,i*7,0,5,11,berry[0],.17);
      ellipse(c,i*7,-1,4,10,berry[1],.17);
      ellipse(c,i*7-1,-4,1.4,5,berry[2],.17);
    }
    c.restore();
  }
  // Two distinct silhouettes keep the pattern legible without relying on colour.
  const loops=[path('M0 48 C-45 21 -20 -10 0 9 C20 -10 45 21 0 48Z'),
    path('M0 48 C-32 48 -32 3 0 3 C32 3 32 48 0 48Z')];
  function loop(c,x,y,index,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    stroke(c,loops[index],'#fff4cf',17);
    cord(c,loops[index],colors[index],11);
    c.restore();
  }
  function bridge(c,g,s,t){
    const {x,y,w}=s;
    if(s.knit){
      const progress=Math.min(1,Math.max(0,(g.time-s.knitAt)/.32));
      const size=w*progress;
      if(size>0){
        cloth(c,x,y,size,32,s.color);
        const strand=new Path2D();strand.moveTo(x,y+3);strand.lineTo(x+size,y+3);
        cord(c,strand,colors[s.color],8);
      }
      if(progress<1)loop(c,x+size,y-8*(1-progress),s.color,1-progress*.7);
      return;
    }
    if(s.pattern.length && g.activeLoop===s){
      const sample=new Path2D();
      sample.roundRect(x-132,y+6,127,45,13);
      stroke(c,sample,'#814927',5);fill(c,sample,'#fff1ba');
      s.pattern.forEach((value,i)=>loop(c,x-111+i*42,y+13,value,.6));
    }
    const thread=new Path2D();
    const d=g.dog;
    if(g.activeLoop===s && Math.abs(g.p.x-x)<210 && d.ground && !d.refuse && Math.abs(d.x-x)<340){
      thread.moveTo(d.x+Math.sign(x-d.x)*29,d.y-39);
      thread.quadraticCurveTo(d.x+40,y+14,x,y+1);
    }else thread.moveTo(x,y+1);
    for(const choice of s.choices){
      thread.quadraticCurveTo(choice.x-44,y+90,choice.x,y+46);
    }
    cord(c,thread,ivory,4);
    for(const choice of s.choices){
      const help=g.helpTime>0 && g.helpFor===s && choice.color===s.color;
      const bob=Math.sin(t*(help?10:4)+choice.x);
      loop(c,choice.x,choice.y+(help?bob*7:bob*2),choice.color,help?1.18:1);
    }
  }
  function water(c,t,cam){
    for(let i=0;i<3;i++){
      const wave=new Path2D();
      for(let x=0;x<=850;x+=5){
        const y=352+i*18+Math.sin((x+cam)/17+t*2+i*2)*4;
        wave.lineTo(x+cam,y);
      }
      wave.lineTo(cam+850,400);wave.lineTo(cam,400);
      fill(c,wave,['#47b8bf','#307caa','#385f92'][i]);
      c.save();c.setLineDash([10,6]);c.lineDashOffset=-t*14;
      stroke(c,wave,'#c4ffea',2);c.restore();
    }
  }
  function cottage(c,x,y){
    c.save();c.translate(x,y);
    cloth(c,-74,-118,151,126,3);
    const roof=path('M-97 -104 Q-26 -204 4 -197 Q40 -207 98 -104Z');
    stroke(c,roof,berry[0],5);
    c.save();c.clip(roof);c.drawImage(swatch(0),-97,-203,195,149);c.restore();
    cord(c,path('M-96 -105 Q-45 -96 3 -106 Q58 -95 98 -108'),berry,16);
    const door=path('M-31 6 V-46 A32 32 0 0 1 33 -46 V6Z');
    stroke(c,door,'#804125',9);fill(c,door,'#82422d');
    stroke(c,door,'#f3b557',3);
    ellipse(c,4,-144,20,20,'#67351f');ellipse(c,4,-144,17,17,'#ffb32b');
    ellipse(c,4,-144,13,13,'#fff78b');
    stroke(c,path('M4 -160 V-128 M-12 -144 H20'),'#af562b',4);
    for(const side of [-1,1]){
      const x=side*55;
      const window=new Path2D();window.roundRect(x-11,-72,23,29,6);
      stroke(c,window,'#723b2a',6);fill(c,window,'#ffd457');
      c.save();c.translate(x,-58);
      stroke(c,path('M0 -15 V15 M-11 0 H11'),'#9c4e31',3);c.restore();
    }
    ellipse(c,4,-201,16,16,'#814823');
    ellipse(c,4,-201,14,14,'#ffc252');
    for(let i=0;i<4;i++)ellipse(c,4+Math.cos(i*tau/4)*6,-201+Math.sin(i*tau/4)*6,2.4,2.4,'#894321');
    c.restore();
  }
  function puppy(c,x,y,t,happy=false){
    c.save();c.translate(x,y);
    const shake=happy?0:Math.sin(t*37)*1.8;
    ellipse(c,0,1,39,5,'#4b203555');
    c.translate(shake,0);c.rotate(happy ? .03*Math.sin(t*7):0);
    c.scale(.215,.215+.004*Math.sin(6*t));
    c.translate(-200,-396);
    c.drawImage(wool.art,400,0,400,400,0,0,400,400);
    if(happy){
      const smile=path('M97 196 Q108 179 143 193 Q133 245 97 196Z');
      ellipse(c,122,203,32,20,'#f3ca96');
      fill(c,smile,'#451f1f');
      ellipse(c,121,208,11,6,'#ff7889');
      ellipse(c,94,172,12,8,'#f3846b99');ellipse(c,177,200,12,7,'#f3846b99');
    }
    c.restore();
  }
  function land(c,g,t,cam){
    c.save();c.lineJoin=c.lineCap='round';
    water(c,t,cam);
    if(g.finish-cam<860)cottage(c,g.finish+91,294);
    for(const s of g.platforms){
      if(s.x+s.w<cam-20||s.x>cam+1000)continue;
      if(s.type==='wool')bank(c,s,cam);
      else if(s.type==='needle')needle(c,s);
      else if(s.type==='loop')bridge(c,g,s,t);
    }
    if(!g.cuddling && g.finish-cam<820)puppy(c,g.finish+88,294,t,false);
    c.restore();
  }
  function pin(c,e,t){
    const soft=e.action==='soft', sniff=e.action==='sniff';
    const wobble=Math.sin(t*6);
    c.translate(e.x,e.y+1);
    c.rotate(sniff ? .053*Math.sin(t*37):.02*wobble);
    const h=soft?42+wobble*2:sniff?64+5*Math.sin(t*28):61+wobble*2;
    if(!soft){
      for(let i=-2;i<=2;i++){
        c.save();c.translate(0,-29);c.rotate(i*.42);
        const p=path('M0 0 V-49');
        stroke(c,p,'#4a2d32',4);stroke(c,p,'#fffcdc',1.8);
        ellipse(c,0,-49,5,5,'#5e3031');
        ellipse(c,0,-49,3.8,3.8,i%2?'#ffcd3a':'#57dfdb');
        ellipse(c,-1,-50,1.4,1.4,'white');
        c.restore();
      }
    }
    const w=soft?78:68;
    c.scale(w/400,h/400);c.translate(-200,-396);
    c.drawImage(wool.art,800,0,400,400,0,0,400,400);
    if(soft||sniff||t%2.1<.12){
      for(const [x,y] of [[213,225],[312,212]]){
        ellipse(c,x,y,17,21,'#c31921');
        const eye=new Path2D();eye.moveTo(x-13,y);eye.quadraticCurveTo(x,y+(soft?-17:11),x+12,y-4);
        stroke(c,eye,'#501912',9);
      }
    }
    if(sniff){
      const r=36+7*Math.sin(t*33);
      ellipse(c,269,235,r,r*.88,'#fa4d41');
      ellipse(c,260,222,10,5,'#ffad94');
      ellipse(c,263,280,14,20,'#57191a');
    }
  }
  // Paint moving parts around their joints in the kitten's 400px atlas cell.
  const tail=path('M315 216 Q374 176 326 166 L283 153 283 59 400 55 400 239 357 242Z');
  const paw=path('M118 250L96 286 0 270 0 172 58 185Z');
  const kitten=path('M0 0H280L286 154 324 199 361 242 400 270V400H0V277L96 286 118 250 58 185 0 172Z');
  function cat(c,e,t){
    const playing=e.action==='chase';
    const u=e.bound?e.bound.age/e.bound.duration:0;
    const reach=Math.sin(Math.PI*u);
    const crouch=Math.sin(Math.PI*(e.wait||0)/.18);
    const tap=Math.max(0,Math.sin(t*4))**3;
    if(!playing){
      // The yarn stays where the kitten dropped it, even when it turns.
      c.save();c.translate(e.home,e.floor);
      const x=-65+tap*9;
      const string=new Path2D();string.moveTo(-21,-10);
      string.bezierCurveTo(-40,-39,-38,15,x,-8);
      cord(c,string,berry,3);
      c.translate(x,-11);c.rotate(tap*.8);
      ellipse(c,0,0,12,12,berry[0]);ellipse(c,0,0,10,10,berry[1]);
      stroke(c,path('M-9 -3 Q-3 -4 5 -8 M-8 4 Q0 0 8 -1 M-3 9 Q4 5 9 4'),berry[2],2);
      c.restore();
    }
    c.translate(e.x,e.y+1);c.scale(-e.dir,1);
    c.scale((75+6*reach+3*crouch)/400,(65-6*crouch+Math.sin(4*t))/400);
    c.translate(-200,-395);
    function part(mask,x,y,angle){
      c.save();c.translate(x,y);c.rotate(angle);c.translate(-x,-y);
      c.clip(mask);c.drawImage(wool.art,0,0,400,400,0,0,400,400);c.restore();
    }
    part(tail,343,223,.15*Math.sin(5*t)+.18*reach);
    part(paw,111,268,playing ? .55*reach-.32-.29*tap : -.72*tap);
    part(kitten,200,395,0);
    if(t%2.6<.13||crouch>.85){
      ellipse(c,96,152,13,21,'#f2b262');
      ellipse(c,151,185,24,13,'#f7bd78');
      stroke(c,path('M85 148 Q98 137 108 158 M133 179 Q150 166 171 189'),'#4b2514',8);
    }
  }
  function actor(c,e,t){
    if(e.dead)return;
    c.save();c.lineJoin=c.lineCap='round';
    ellipse(c,e.x,e.floor,34,4,'#54212655');
    if(e.type==='pin')pin(c,e,t);
    if(e.type==='cat')cat(c,e,t);
    c.restore();
  }
  return {land,actor,puppy,cloth};
})();
