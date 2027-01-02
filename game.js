'use strict';

(() => {
  // Feet and platform tops share world coordinates. Jump range ≈ 227 px at full speed.
  const SPEED = 252, GRAVITY = 1100, JUMP = 500, STEP = 1 / 120;
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
  const decay = (n, dt) => Math.max(0, n - dt);
  const onTop = (x, s) => x >= s.x - 12 && x <= s.x + s.w + 12;

  // Each bridge has three distinct motifs. Show two full repeats and a prefix.
  const yarnMotifs = [
    [[[0,1],1], [[0,0,1],1], [[0,0,1,1],2]],
    [[[0,0,1,1],1], [[0,0,1,1,1],2], [[0,0,0,1],1]],
    [[[0,1,1],2], [[0,1,0,0],1], [[0,0,1,1],1]],
    [[[0,0,0,1],3], [[0,0,1,0,1],1], [[0,0,1,1],3]],
    [[[0,1,0,0,1],2], [[0,0,1,1,0],2], [[0,0,0,0,1],2]]
  ];

  function setYarnQuiz(game, bridge, quizIndex) {
    const index=game.loops.indexOf(bridge);
    const variants=yarnMotifs[index];
    bridge.quizIndex=quizIndex%variants.length;
    const [stitches,prefix]=variants[bridge.quizIndex];
    const flip=game.random()<.5;
    const motif=stitches.map(color=>flip?1-color:color);
    bridge.pattern=[...motif,...motif,...motif.slice(0,prefix)];
    bridge.color=motif[prefix];
    game.pattern[index]=bridge.color;
  }

  function layout(game) {
    const { platforms, enemies, stars, level } = game;
    const floor = (x, w, y = 294, type = level === 2 ? 'cloud' : 'ground') =>
      platforms.push({ x, w, y, type });
    const cap = x => floor(x,168,260,'cap');
    const lift = x => {
      floor(x,190,281);
      platforms.at(-1).base=281;
    };
    // The two clouds exchange heights, with a pause at each end. A 120 px
    // rise exceeds the 114 px jump, but the downhill transfer is generous.
    const pair = (x,next,w,period) => {
      const phase=game.random()*Math.PI*2;
      for(const side of [1,-1]){
        floor(side===1?x:next,side===1?190:w);
        Object.assign(platforms.at(-1),{base:294,side,phase,period});
      }
    };
    const log = x => floor(x, 104, 248, 'log');
    const foe = (type, x, range = 60, y = 294) => {
      enemies.push({ type, x, home: x, range, y: type === 'cloud' ? 130 : y,
        floor: y, dir: -1, action: "patrol", timer: 0, dead: false, stun: 0, warn: false, bolt: false, phase: 0 });
    };
    // Randomise inside a tested patch of trail, never across a landing or puzzle.
    const vary=(x,radius)=>x+Math.round((game.random()*2-1)*radius);
    const visitor=(x,y=294,cat=game.random()<.5)=>{
      const type=cat?'cat':'spike';
      foe(type,vary(x,16),30,y);
      if(type==='cat')enemies.at(-1).action='idle';
    };
    const stormOver=(a,b)=>foe('cloud',vary(game.random()<.5?a:b,64));
    if(level===5 || level===6){
      const orchard=level===6;
      game.scenery=orchard?honey:wind;
      game.stops=[];
      game.finish=16200;
      let bank=-300;
      const gap=(x,w)=>{
        floor(bank,x-bank);
        bank=x+w;
      };
      // Each stretch has its own approach, crossing and optional high stars.
      const sets=orchard ? [
        {logs:[590,1450,4360],gaps:[950,3710],foes:[1840,3470,4800],stop:2200},
        {logs:[840,2020,3890],gaps:[490,1560,4530],foes:[1160,2400,4930],stop:2800},
        {logs:[610,1180,3170,4350],gaps:[900,3640,4660],foes:[1530,3980,5010],stop:1940}
      ] : [
        {logs:[820,3890],gaps:[1330,4330],foes:[550,1870,3450],stop:2310},
        {logs:[410,1810,3840],gaps:[820,1440,4720],foes:[1190,2190,4230],stop:2580},
        {logs:[1050,3370,4040],gaps:[630,3090,4640],foes:[1450,3720,5050],stop:1840}
      ];
      sets.forEach(({logs,gaps,foes,stop},i)=>{
        const base=5400*i, origin=base+stop;
        const q=game.scenery.create(i,game.random);
        Object.assign(q,{origin,solved:false,wait:0,errors:0,pick:null,hover:null,t:0});
        game.stops.push(q);
        for(const x of gaps.filter(x=>x<stop))gap(base+x,109+Math.floor(game.random()*30));
        const edge=origin+(orchard?335:610);
        gap(edge,orchard?405:150);
        // Crossing surfaces are inactive until the puzzle animation finishes.
        const plank=(x,w)=>platforms.push({x,w,y:294,type:'crossing',gate:q});
        if(orchard){plank(origin+332.4,123.2);plank(origin+620.4,123.2)}
        else plank(edge,150);
        for(const x of gaps.filter(x=>x>stop))gap(base+x,120+i*12);
        logs.forEach(x=>log(base+x));
        foes.forEach((x,j)=>{
          const special=orchard?'bee':'wind';
          const type=(j===i || j===1)?special:(i+j)%2?'spike':'blob';
          if(orchard && j===2 && !i)foe('wind',vary(base+x,28),36);
          else if(j===2 && i===1)visitor(base+x);
          else foe(type,base+x,36);
        });
        for(const x of [logs[0]+52,gaps.find(x=>x<stop)+62,stop+875,logs.at(-1)+52]){
          const high=logs.includes(x-52);
          stars.push({x:base+x,y:high?105:x===stop+875?203:135,taken:false});
        }
      });
      // Break up the long run between crossings without adding more stars.
      if(orchard){
        log(5360);
        visitor(10830);
        stormOver(5710,11530);
      }else{
        visitor(5100);
        stormOver(1180,11150);
        log(10810);
        visitor(13660);
      }
      floor(bank,game.finish+720-bank);
      return;
    }
    if (level === 4) {
      // The sheer approach needs Dad. The far side has steps for the way back.
      game.cliffs=[];
      function cliff(x) {
        floor(x,340,138,'rock');
        game.cliffs.push(platforms.at(-1));
        platforms.at(-1).climb=true;
        floor(x+340,175,218,'rock');
      }
      floor(-300,1420);
      cliff(1120);
      floor(1635,595);
      floor(2370,1380);
      cliff(3750);
      floor(4265,510);
      // Climb a low crest and step down again before the broken shelves.
      floor(4930,270,258,'rock');
      floor(5200,320,192,'rock');
      floor(5520,290,245,'rock');
      log(2730);
      foe('blob',600,56);
      foe('spike',1960,60);
      foe('blob',3210,64);
      foe(game.random()<.5?'blob':'spike',4540,36);
      foe('spike',5340,35,192);
      for(const [x,y] of [[650,125],[1200,66],[2770,70],[4850,127]])
        stars.push({x,y,taken:false});
      // Sandstone shelves. The middle ledge changes elevation between runs.
      const ledge=game.random()<.5?244:277;
      floor(5910,340,235,'rock');
      floor(6340,360,ledge,'rock');
      // A hollow between two shoulders, with a shorter climb on the way out.
      floor(6810,635,241,'rock');
      floor(7445,295);
      floor(7740,530,251,'rock');
      floor(8400,460,249,'rock');
      floor(8980,1280);
      log(9250);
      // Anchor patrols to the actual shelf, including the variable-height one.
      foe('spike',vary(6480,16),30,ledge);
      foe(game.random()<.5?'blob':'spike',7240,40,241);
      const inHollow=game.random()<.5;
      visitor(7585,294,inHollow);
      foe('spike',8040,32,251);
      visitor(8620,249,!inHollow);
      foe('blob',9710,56);
      // Dad launches Agnes onto the highest shelf above the gorge.
      cliff(10260);
      floor(10775,925);
      for(const [x,y] of [[6300,92],[7890,139],[9290,121],[10330,64]])
        stars.push({x,y,taken:false});

      // The broken ridge ends in a staircase she can climb on her own.
      const edge=game.random()<.5?14660:14700;
      floor(11840,370,270,'rock');
      floor(12320,360,230,'rock');
      floor(12790,250,276,'rock');
      floor(13040,350,202,'rock');
      floor(13390,330,252,'rock');
      floor(13860,edge-13860);
      floor(edge,320,252,'rock');
      floor(edge+320,390,229,'rock');
      floor(edge+710,210,262,'rock');
      floor(edge+920,17000-edge-920);
      log(15860);
      foe('spike',11200,45);
      foe('spike',vary(12040,18),32,270);
      foe('spike',13200,50,202);
      foe('blob',14280,52);
      foe('spike',edge+515,48,229);
      foe(game.random()<.5?'spike':'blob',16370,60);
      for(const [x,y] of [[11760,125],[12740,95],[edge+374,87],[15905,119]])
        stars.push({x,y,taken:false});
      stormOver(11340,15660);
      game.finish=16740;
      return;
    }
    if (level === 3) {
      game.pattern=[];
      game.loops=[];
      const loop=x=>{
        floor(x,224,294,'loop');
        const s=platforms.at(-1);
        s.knit=false;
        game.loops.push(s);
        setYarnQuiz(game,s,0);
      };
      let previousPhase=game.random()*Math.PI*2, needleIndex=0;
      const needle=(x,w,base=285,overpass=false)=>{
        floor(x,w,base,'needle');
        const s=platforms.at(-1);
        Object.assign(s,{base,overpass});
        if(overpass)return;
        // Neighbours start out of phase and drift on different clocks.
        previousPhase+=Math.PI*(.72+.56*game.random());
        s.phase=previousPhase;
        s.period=(needleIndex++%2?3.7:4.7)+.62*game.random();
        s.amplitude=57+game.random()*8;
        s.y=s.base+s.amplitude*Math.sin(s.phase);
      };
      const pin=x=>{
        foe('pin',x,0);
        Object.assign(enemies.at(-1),{action:'idle',timer:1+game.random()});
      };
      floor(-300,860,294,'wool');
      loop(560);
      loop(784);
      floor(1008,892,294,'wool');
      pin(1430);
      loop(1900);
      floor(2124,1256,294,'wool');
      const cat=2740+Math.round(game.random()*100)-50;
      foe('cat',cat,0);
      enemies.at(-1).action='idle';
      needle(cat-132,264,224,true);
      needle(3500,200);
      needle(3830,200);
      floor(4150,150,294,'wool');
      loop(4300);
      loop(4524);
      floor(4748,802,294,'wool');
      floor(5660,1090,294,'wool');
      pin(5100);
      stars.push({x:908,y:148},{x:1535,y:43,cushion:true},
        {x:3760,y:102},{x:5100,y:53});
      // The yarn mill: a short staircase above the kitten, then a river
      // crossed on three needles with independent rhythms.
      const bank=(x,w,color)=>{
        floor(x,w,294,'wool');
        platforms.at(-1).yarn=color;
      };
      const kitten=x=>{
        foe('cat',x,0);
        enemies.at(-1).action='idle';
      };
      const jitter=()=>Math.round((game.random()-.5)*68);
      kitten(6120);
      needle(5950,248,222,true);
      needle(6260,258,165,true);
      bank(6880,810,1);
      const spring=7270+jitter();
      pin(spring);
      needle(7820,190);
      needle(8130,200,game.random()<.5?280:285);
      needle(8450,210);
      bank(8780,1080,1);
      const guard=9200+jitter();
      kitten(guard);
      needle(guard-134,295,212,true);
      bank(9990,670,1);
      pin(10340);
      stars.push({x:6400,y:73},{x:spring+113,y:49,cushion:true},
        {x:8390,y:104},{x:guard,y:121});

      // A folded scarf: use the lower path to distract the kittens, or stay
      // on top of the folds. Across the stream, two cushions share one bark
      // cooldown, so wait for a sneeze or use the upper needle to pass.
      bank(10780,1050,0);
      needle(11010,250,218,true);
      needle(11340,275,178,true);
      kitten(11450);
      needle(11950,222);
      bank(12290,920,0);
      const visitor=12680+jitter();
      if(game.random()<.5)kitten(visitor);
      else pin(visitor);
      needle(visitor-138,270,218,true);
      needle(13330,230);
      bank(13690,302,1);
      needle(14110,250);
      bank(14490,1010,0);
      pin(14790);
      pin(15215);
      needle(15036,270,217,true);
      bank(15630,1102,3);
      kitten(15930);
      stars.push({x:11470,y:81},{x:visitor,y:118},
        {x:14903,y:46,cushion:true},{x:15930,y:138});
      foe('spike',vary(3100,14),24);
      stormOver(6450,9610);
      game.finish=16422;
      return;
    }
    if (level === 1) {
      // Learn the spring crossing before chaining two caps over the river.
      floor(-300,1060);
      cap(860);
      floor(1130,1150);
      cap(2400);
      floor(2680,1110);
      cap(3900);
      cap(4170);
      floor(4450,1290);
      log(1810);
      log(3150);
      foe('blob',480,40);
      foe('spike',1470,42);
      foe('blob',2110,40);
      foe('spike',2910,38);
      foe('blob',3530,44);
      foe('spike',4760,48);
      foe('blob',5240,40);
      stars.push({x:1010,y:62},{x:1970,y:43,launch:1862},
        {x:2540,y:62},{x:4040,y:80});

      // A stepping-stone crossing, then two mushroom hops with a landing
      // between them. The second mushroom shifts along the river on each attempt.
      const drift=game.random()<.5?-24:24;
      floor(5860,260,263);
      floor(6240,300,247);
      floor(6670,810);
      cap(7600);
      floor(7880,430);
      cap(8430+drift);
      floor(8720,1170);
      floor(10020,950);
      foe('blob',7100,46);
      foe('spike',9050,42);
      log(9480);
      foe('blob',10490,50);
      stars.push({x:6180,y:100},{x:7750,y:67},
        {x:8580+drift,y:68},{x:9640,y:45,launch:9532});

      // The last river winds past a triple canopy, several low islands,
      // and a pair of fixed mushrooms with a quiet grove in the middle.
      cap(11080);
      cap(11315);
      cap(11550);
      floor(11815,1085);
      floor(13010,325,265);
      floor(13450,610);
      cap(14170);
      floor(14410,710);
      cap(15240);
      floor(15480,1140);
      foe('spike',12310,45);
      foe(game.random()<.5?'blob':'spike',13760,44);
      foe('spike',14820,36);
      foe('blob',vary(15990,20),45);
      stars.push({x:11475,y:74},{x:12955,y:117},
        {x:14345,y:89},{x:15990,y:134});
      game.finish=16320;
      return;
    }
    if (level === 2) {
      floor(-300,950);
      lift(770);
      floor(1090,930);
      floor(2150,200,252);
      lift(2480);
      floor(2800,1060);
      pair(3990,4310,190,5.6);
      lift(4630);
      floor(4950,1250);
      foe('blob',426,35);
      foe('cloud',1390);
      foe('spike',1780,44);
      foe('cloud',3100);
      foe('blob',3550,52);
      foe('cloud',5250);
      foe('spike',5550,34);
      foe('cloud',5870);
      stars.push({x:690,y:135},{x:2390,y:93},{x:3910,y:120},{x:4860,y:105});
      // Staircase above the storms. The crest alternates between two heights.
      const crest=game.random()<.5?227:251;
      floor(6320,330,259);
      floor(6770,360,crest);
      lift(7250);
      floor(7550,1530);
      pair(9210,9520,190,5);
      floor(9840,1470);
      floor(11440,430,255);
      foe('cloud',7990);
      foe(game.random()<.5?'blob':'spike',8620,53);
      foe('spike',10200,48);
      foe('cloud',10820);
      stars.push({x:6710,y:87},{x:7500,y:105},{x:9460,y:105},{x:11380,y:126});

      // Slalom between lightning and the moving islands before the tower.
      const shift=game.random()<.5?-18:18;
      floor(12000,1620);
      pair(13740+shift,14050,295,4.6);
      lift(14460);
      floor(14770,1900);
      floor(16805,290,252);
      lift(17220);
      floor(17530,780);
      foe('cloud',12400);
      foe('cloud',13130);
      foe('spike',15140,46);
      foe('cloud',15740-shift);
      foe('blob',16280,42);
      stars.push({x:12790,y:202},{x:13995,y:105},{x:15140,y:198},{x:17160,y:100});
      game.finish=18000;
      return;
    }
      // Learn to clear a log and two short ditches before meeting a foe.
      floor(-300, 1200);
      floor(1000, 160);
      floor(1260, 480);
      floor(1840, 1370);
      floor(3310, 1530);
      floor(4020, 116, 230, "mushroom");
      log(466);
      log(1370);
      log(2640);
      log(4490);
      foe('blob', 2210, 100);
      foe('blob', 3000);
      foe('spike', 3680, 48);
      // A ground jump reaches y≈60. Launch from a log to reach y=43.
      stars.push({x:518,y:132},{x:1536,y:43,launch:1422},
        {x:2578,y:43,launch:2692},{x:4180,y:43,spring:4020});

      // The brook rises in three grassy steps. The high star follows
      // whichever end of the clearing has the fallen trunk this time.
      const trunk=game.random()<.5?6060:6230;
      floor(4950,290,266);
      floor(5350,260,246);
      floor(5740,1240);
      floor(7110,1670);
      floor(8890,710);
      log(trunk);
      floor(7470,116,230,'mushroom');
      floor(7675,116,230,'mushroom');
      foe('blob',vary(6700,26),40);
      foe('spike',8250,58);
      foe('blob',9220,50);
      stars.push({x:5310,y:102},{x:trunk+158,y:45,launch:trunk+52},
        {x:7640,y:48,spring:7470},{x:8850,y:118});

      // At the windmill the upper route runs from log to log. A short
      // raised bank leads to the final sprint across two small ditches.
      floor(9720,1040);
      floor(10865,310,268);
      floor(11300,930);
      floor(12360,360);
      floor(12840,1080);
      log(10050);
      log(10300);
      floor(11640,116,230,'mushroom');
      foe(game.random()<.5?'blob':'spike',11995,40);
      foe('spike',13210,55);
      stars.push({x:10212,y:49,launch:10102},{x:11240,y:121},
        {x:11795,y:48,spring:11640},{x:13210,y:140});
      game.finish=13620;

  }

  // Heights are relative to the path. Store the elevation separately so a
  // jump, a stomp and a landing use the same local units on either grade.
  function terrain(g){
    if(g.level===2||g.level===3)return [];
    // Forest streams stay level from bank to bank, including the mushrooms.
    const spans=g.level===1
      ? g.platforms.filter(s=>s.type==='ground' && s.w>=800)
        .map(s=>[Math.max(70,s.x+55),s.x+s.w-55])
      : g.level===4
      ? [[70,840],[1750,3430],[4360,5600],[6920,8060],[8980,10010],[10840,11650],[13890,14580],[15630,16650]]
      : g.stops
      ? g.stops.flatMap(({origin},i)=>[[i*5400+70,origin-120],[origin+980,(i+1)*5400-230]])
      : Array.from({length:Math.floor(g.finish/2650)},(_,i)=>[i*2650+70,i*2650+2340]);
    let dir=g.random()<.5?-1:1,base=0;
    return spans.map(([a,b],i)=>{
      const x=a+Math.round(g.random()*(i && g.level!==1?130:45));
      const end=b-Math.round(g.random()*(b-a)*(g.level===1?.08:.16));
      const change=dir*(end-x)*(.105+g.random()*.045);
      const ramp={x,end,base,change};
      base+=change;
      dir=-dir;
      return ramp;
    });
  }

  class Game {
    static agnesStepDistance = 56;

    constructor(level=0, random=Math.random) {
      this.random=random;
      this.level = level;
      this.time = 0;
      this.p = {x: 174, y: 294, vx: 0, vy: 0, dir: 1, ground: true, stride: 0};
      this.dog = {...this.p, x: 76, dash: 0, idle: 0, leap: null, scout: 0};
      this.rest = 0;
      this.recoil = 0;
      this.platforms = [];
      this.enemies = [];
      this.stars = [];
      this.events = [];
      this.status = 'play';
      this.hp = 3;
      this.count = this.invuln = this.cooldown = 0;
      this.jumpBuffer = this.coyote = this.idle = this.helpTime = 0;
      this.lastJump = this.lastPaw = this.lastYarn = false;
      this.hint = '';
      this.misses = new Map();
      this.dad=null;
      this.lastDad=false;
      layout(this);
      if(!this.hasDog)Object.assign(this.dog,{x:this.finish+96,dir:-1});
      this.grades=terrain(this);
      // Gaps and solid obstacles both need a separate jump from the dog.
      const banks = this.banks = this.platforms.filter(s => !s.overpass && s.type !== 'log' && s.type !== 'mushroom');
      this.barriers = this.platforms.filter(s => s.type === 'log' || s.type === 'mushroom');
      for (let i=1; i<banks.length; i++) {
        const x = banks[i-1].x + banks[i-1].w;
        if(banks[i].x>x)this.barriers.push({x, w:banks[i].x-x});
        else if(this.cliffs && banks[i].y!==banks[i-1].y)this.barriers.push({x,w:0,step:true});
      }
      this.spring = null;
      this.springTime = 0;
      this.safe = this.platforms[0];
      this.respawnX = this.p.x;
    }

    chooseItem(i){
      const q=this.question||this.nearScale;
      if(!q || !this.p.ground || q.pick!==null || !Number.isInteger(i) || i<0 || i>=q.options.length)return;
      this.question=q;this.nearScale=null;
      this.p.vx=0;q.pick=i;q.hover=null;q.t=0;
      this.hint='';
    }

    puzzleStep(dt){
      const q=this.question;
      this.cooldown=decay(this.cooldown,dt);
      if(q.pick===null || this.level===6 || this.dog.chasing){
        this.updateDog(dt);
        if(this.dog.ground&&!this.dog.chasing)this.dog.dir=1;
      }
      if(q.pick===null){
        q.wait+=dt;
        this.hint=this.level===6 && (q.wait>=6 || q.errors>=2)?q.hint:'';
        return;
      }
      const correct=q.options[q.pick]===q.answer;
      const before=q.t;
      q.t+=dt;
      const contact=this.level===5?3.235:.5;
      if(before<contact && q.t>=contact)this.events.push(correct?'stitch':'unravel');
      if(correct && before<contact+1 && q.t>=contact+1)this.events.push('drizzle');
      if(q.t<q.duration[q.pick])return;
      if(!correct){
        q.errors++;q.wait=0;q.pick=null;q.t=0;
        return;
      }
      q.solved=true;
      this.question=null;
      this.events.push('tick');
      this.hint='';this.idle=0;this.helpTime=0;
      if(this.level===5){
        this.p.x=q.origin+492;
        if(!this.dog.chasing)Object.assign(this.dog,{x:q.origin+64,y:294,dir:1,leap:null,dash:0,vx:0,ground:true});
      }
      this.respawnX=this.p.x;
    }

    step(dt, keys = {}) {
      this.events.length = 0;
      if (this.status !== 'play' || !Number.isFinite(dt) || dt <= 0) return;
      if(this.question){
        const q=this.question;
        if(this.level!==6 || q.pick!==null || !(keys.right||keys.left||keys.jump))
          return this.puzzleStep(Math.min(.25,dt));
        // A second deliberate move lets the player try the gap as it is.
        this.question=null;
        this.nearScale=q;
      }
      const berry=!!keys.berry, mint=!!keys.mint;
      if(this.canChoose && berry!==mint && !this.lastYarn){
        this.weave={loop:this.activeLoop,color:Number(mint),age:0};
        this.jumpBuffer=this.helpTime=this.idle=0;
        this.hint='';
        this.p.vx=0;
        this.p.dir=1;
        this.events.push('needles');
      }
      this.lastYarn=berry || mint;
      if (!this.weave && keys.jump && !this.lastJump) this.jumpBuffer = .14;
      if(this.hasDog && keys.paw && !this.lastPaw && !this.cooldown && !this.dog.chasing){
        if(this.weave)this.weave.paw=true;
        else this.attack();
      }
      if(keys.dad && !this.lastDad)this.callDad();
      this.lastDad=!!keys.dad;
      this.lastJump = !!keys.jump;
      this.lastPaw = !!keys.paw;
      const direction = Number(!!keys.right) - Number(!!keys.left);
      this.controlsHeld = !!(keys.left || keys.right || keys.jump || (this.hasDog && keys.paw));
      const n = Math.ceil(Math.min(dt, .25) / STEP);
      for (let i = 0; i < n && this.status === 'play'; i++) this.tick(Math.min(dt, .25) / n, direction);
    }

    tick(dt, direction) {
      if(this.question)return;
      const p = this.p;
      p.landing=decay(p.landing||0,dt);
      const feetBeforeLift=p.y;
      this.time+=dt;
      if(this.dad)this.updateDad(dt);
      if(this.weave){
        const w=this.weave;
        w.age+=dt;
        if(w.age>=.85){
          this.stitch(w.loop,w.color);
          this.weave=null;
          if(this.status!=='play')return;
          if(w.paw)this.attack();
        }
        direction=0;
      }
      for (const b of this.platforms) {
        if (!b.base) continue;
        b.prevY=b.y;
        let y;
        if(b.amplitude){
          y=b.base+b.amplitude*Math.sin(this.time*2*Math.PI/b.period+b.phase);
        }else if(b.side){
          const wave=Math.sin(this.time*2*Math.PI/b.period+b.phase);
          const u=clamp(wave*1.65,-1,1);
          y=b.base+b.side*60*u*(1.5-.5*u*u);
        }else{
          const swing=b.overpass?12:this.level===2?46:22;
          y=b.base+swing*Math.sin(this.time*(this.level===2?1.5:1.95)+(b.start??b.x));
        }
        if(b.slideAt)b.x=b.start+300*(1-Math.min(1,(this.time-b.slideAt)/.7))**2;
        if (p.ground && this.safe===b) p.y=y;
        b.y=y;
      }
      this.springTime = decay(this.springTime,dt);
      this.invuln = decay(this.invuln, dt);
      this.cooldown = decay(this.cooldown, dt);
      this.helpTime = decay(this.helpTime, dt);
      this.coyote = p.ground ? .115 : decay(this.coyote, dt);
      if (this.jumpBuffer && this.coyote) {
        this.jumpBuffer = this.coyote = 0;
        this.attempt = this.stars.find(s => s.launch && !s.taken &&
          Math.abs(s.x-p.x)<65 && p.y===294);
        this.loopAttempt=this.activeLoop && this.activeLoop.x-p.x<150 ? this.activeLoop : null;
        p.lead=-(p.lead||1);
        p.landing=0;
        // A shorter hop keeps her head in frame on the summit.
        p.vy = this.safe.climb ? -220 : -JUMP;
        const rock=this.nearCliff();
        if(rock && this.dad?.action==='assist' && this.dad.rock===rock){
          this.toHands={x:p.x,rock,t:0};
          p.vy=-425;
          p.dir=1;
        }
        if (this.spring && p.y === this.spring.y && onTop(p.x,this.spring)) this.bounce(this.spring);
        else this.events.push('jump');
        p.ground = false;
      }
      this.jumpBuffer = decay(this.jumpBuffer, dt);
      this.recoil=decay(this.recoil,dt);
      if(this.boostTo){
        if(p.x>=this.boostTo || direction<0 || p.ground)this.boostTo=0;
        else direction=1;
      }
      if (direction && !this.recoil) p.dir = direction;
      const prevX = p.x, prevY = p.y;
      p.vx = this.recoil ? this.push * 240 : direction * SPEED;
      p.x = Math.max(50, p.x + p.vx * dt);
      // Make room for Dad at a blocked wall as he approaches. Walking away
      // still works, and the jump itself is free to reach his palms.
      if(p.ground && this.dad?.rock){
        const d=this.dad;
        const u=d.action==='run'?Math.min(1,d.t/.42):1;
        const stop=d.rock.x-12-118*u*u*(3-2*u);
        if(p.x>stop){
          p.x=Math.max(stop,prevX-SPEED*dt);
          p.vx=(p.x-prevX)/dt;
        }
      }
      if(this.recoil) {
        // Never push Agnes off a bank during the brief loss of control.
        p.x=clamp(p.x,Math.min(prevX,this.safe.x+18),Math.max(prevX,this.safe.x+this.safe.w-18));
      }
      p.vy += GRAVITY * dt;
      p.y += p.vy * dt;
      const grounded = p.ground;
      p.ground = false;
      if(this.toHands){
        const reach=this.toHands;
        reach.t+=dt;
        const u=Math.min(1,reach.t/.28);
        p.x=reach.x+(this.dad.x-54-reach.x)*u;
        if(u===1){
          p.y=this.dad.y-76;
          p.vy=-469;
          this.boostTo=reach.rock.x+52;
          this.toHands=null;
          this.dad.action='boost';
          this.dad.t=0;
          this.events.push('boost');
        }
      }
      // Never let an approach from below tunnel into the rock.
      for (const s of this.platforms) {
        if ((s.type !== 'log' && s.type !== 'mushroom' && s.type !== 'rock') || prevY <= s.y || p.y <= s.y) continue;
        if (prevX <= s.x - 12) p.x = Math.min(p.x, s.x - 12);
        if (prevX >= s.x + s.w + 12) p.x = Math.max(p.x, s.x + s.w + 12);
      }
      if(this.loops){
        const s=this.loops.find(s=>!s.knit);
        this.activeLoop=s && s.x-p.x<=105 ? s : null;
        if(s)p.x=Math.min(p.x,s.x-5);
      }
      if (p.x === prevX) p.vx = 0;
      for (const s of this.platforms) {
        if (feetBeforeLift > (s.prevY ?? s.y) || p.y < s.y || !onTop(p.x, s)) continue;
        if(s.gate && !s.gate.solved)continue;
        if(s.type==='loop' && !s.knit)continue;
        p.y = s.y;
        p.vy = 0;
        p.ground = true;
        if (s.type==='cap' || s.type==='mushroom') {
          if (!grounded && this.spring!==s) this.bounce(s);
        } else this.spring=null;
        if (s.type !== 'log' && s.type !== 'mushroom') {
          this.safe = s;
          this.respawnX = clamp(p.x, s.x + 75, s.x + s.w - 75);
        }
      }
      if(!grounded && p.ground && !this.dad?.rock){
        const rock=this.nearCliff();
        if(rock)this.offerHelp(rock);
      }
      if (p.ground && !grounded && this.loopAttempt){
        if(!this.loopAttempt.knit && this.loopAttempt.x-p.x<150)this.offerHelp(this.loopAttempt);
        this.loopAttempt=null;
      }
      if (p.ground && !grounded){p.landing=.15;this.events.push('land')}
      if (p.ground) p.stride += Math.abs(p.x-prevX);
      this.rest = p.ground && !this.controlsHeld && !this.dad?.rock ? this.rest + dt : 0;
      const gate=this.stops?.find(q=>!q.solved);
      if(this.nearScale && p.x<this.nearScale.origin+35)this.nearScale=null;
      if(gate && !this.nearScale && p.x>=gate.origin+(this.level===5?151:107)){
        p.x=gate.origin+(this.level===5?151:107);
        if(p.ground){
          this.question=gate;
          this.dog.dir=1;
          this.p.dir=1;
          this.rest=0;p.vx=0;this.jumpBuffer=0;
          this.hint='';this.dad=null;
          return;
        }
      }
      if (p.y > 430){
        this.hurt(this.safe);
        if(this.nearScale){
          this.nearScale.errors++;
          this.nearScale=null;
        }
      }
      if (this.status !== 'play') return;

      if(this.hasDog)this.updateDog(dt);
      for (const e of this.enemies) {
        if(e.dead && e.type==='cat' && !this.dog.chasing && Math.abs(e.home-this.cameraX()-422)>510){
          Object.assign(e,{dead:false,x:e.home,y:e.floor,action:'idle',run:0});
        }
        if (e.dead) continue;
        this.updateEnemy(e, dt, prevY);
        if (this.status !== 'play') return;
      }
      this.idle = p.ground && p.x === prevX ? this.idle + dt : 0;
      for (const s of this.stars) {
        if (s.taken || Math.abs(s.x - p.x) > 40 || s.y < p.y - 122 || s.y > p.y + 16) continue;
        s.taken = true;
        this.count++;
        this.events.push('star');
      }
      if (this.attempt && p.ground) {
        const star=this.attempt;
        this.attempt=null;
        if(!star.taken && Math.abs(star.x-p.x)<85) this.offerHelp(star);
      }
      if(!this.hasDog || this.level===2 || this.dog.chasing)p.x=Math.min(p.x,this.finish);
      if (p.x >= this.finish && p.ground && !this.dog.chasing) {
        this.status = 'won';
        this.events.push('won');
      }
      const task = this.helpFor;
      if (this.helpTime && (task.climb ? this.nearCliff()!==task || !!this.dad?.rock : task.launch ? task.taken || Math.abs(task.launch-p.x)>210 || p.y===248 : task.type==='loop'
        ? task.knit || this.activeLoop!==task : task.home
        ? task.dead || task.stun || task.action==='chase' || p.x > task.x + 40
        : this.safe !== task)) this.helpTime = 0;
      this.hint = this.status !== 'play' ? '' : this.helpTime ? this.help : this.idle >= 6 ? this.tip() : '';
    }

    get hasDog(){return this.level>0}
    get canCallDad(){return this.level>=3}

    get dadHint(){
      return !!(this.hint && this.nearCliff() && !this.dad?.rock);
    }

    nearCliff(){
      return this.cliffs?.find(r=>this.p.x>=r.x-185 && this.p.x<r.x && this.safe.y===294);
    }

    callDad(){
      if(!this.canCallDad)return;
      const rock=this.nearCliff(), {p,dog,safe}=this;
      if(this.dad && (!rock || this.dad.rock===rock))return;
      const options=['wave','wink','thumb','kiss'];
      if(!dog.chasing && dog.ground && dog.y===safe.y && Math.abs(dog.x-p.x)<145 && dog.x>=safe.x+64 && dog.x<safe.x+safe.w)
        options.push('pet');
      const choices=options.filter(key=>key!==this.lastGesture);
      const gesture=rock?'assist':choices[Math.floor(this.random()*choices.length)];
      const petDir=dog.x<110?-1:1;
      const target=rock?rock.x-22:gesture==='pet'?dog.x-petDir*54:
        clamp(p.x+130<safe.x+safe.w?p.x+96:p.x-96,safe.x+30,safe.x+safe.w-30);
      const x=Math.max(safe.x+5,this.dad?.x??p.x-350);
      this.dad={x,y:safe.y,action:'run',t:0,opacity:0,
        dir:1,gesture,rock,target,petDir,surface:safe};
      this.events.push('dad');
      if(rock){
        this.helpTime=this.idle=0;
        this.hint='';
        this.misses.delete(rock);
      }
    }

    updateDad(dt){
      const d=this.dad;
      d.t+=dt;
      d.y=d.surface.y;
      d.opacity=Math.min(1,d.opacity+dt*9);
      if(d.action==='run'){
        if(d.leaving){
          d.x-=540*dt;
          d.opacity=clamp((d.x-d.surface.x)/50,0,1);
          if(!d.opacity || d.x<this.p.x-670 || d.t>2.2)this.dad=null;
          return;
        }
        const delta=d.target-d.x;
        d.dir=Math.sign(delta)||1;
        d.x+=clamp(delta,-620*dt,620*dt);
        if(d.x!==d.target)return;
        if(d.gesture==='pet' && (!this.dog.ground || Math.abs(d.x+d.petDir*54-this.dog.x)>18))
          d.gesture=this.lastGesture==='wave'?'thumb':'wave';
        d.action=d.gesture;
        d.t=0;
        d.dir=d.rock?-1:d.gesture==='pet'?d.petDir:Math.sign(this.p.x-d.x)||1;
        if(!d.rock)this.lastGesture=d.gesture;
      }
      if(d.action==='pet' && (!this.dog.ground || Math.abs(d.x+d.petDir*54-this.dog.x)>25))d.t=1.8;
      if(d.action==='boost' && d.t>=.5){d.action='assist';d.t=0}
      if(d.rock ? this.safe===d.rock || this.p.x<d.rock.x-380 : d.t>=1.8){
        d.rock=null;
        d.leaving=true;
        d.action='run';
        d.dir=-1;
        d.t=0;
      }
    }

    get canChoose(){
      return !!this.activeLoop && this.p.ground && !this.weave && !this.recoil && !this.dog.dash && !this.dog.chasing;
    }

    stitch(s,color){
      this.loopAttempt=null;
      if(color!==s.color){
        this.events.push('unravel');
        if(this.loseHeart()){
          setYarnQuiz(this,s,s.quizIndex+1);
          this.helpFor=s;
          this.helpTime=2.2;
          this.help='Нить не подошла';
        }
        return;
      }
      s.knit=true;
      s.knitAt=this.time;
      if(s===this.loops.at(-1)){
        // The last stitch pulls a needle in from the right, opening a high route.
        this.platforms.push({type:'needle',overpass:true,start:4850,x:5150,w:180,
          base:211,y:211,slideAt:this.time});
      }
      this.activeLoop=null;
      this.events.push('stitch');
      return true;
    }

    bounce(s) {
      this.spring = s;
      this.springTime = .32;
      this.p.vy = s.type==='cap' ? -518 : -432; // Keep the entire character on screen from the raised cap.
      this.p.ground = false;
      this.jumpBuffer = this.coyote = 0;
      this.events.push('bounce');
    }

    attack() {
      if(!this.hasDog)return;
      const {p, dog} = this;
      const candidates = this.enemies.filter(e => !e.dead && e.type !== 'cloud' && e.type !== 'cat' && (e.type!=='bee'||breeze.canReach(e)) &&
        Math.abs(e.x - p.x) <= 330);
      if(!candidates.length && this.enemies.some(e=>e.type==='bee'&&!e.dead&&Math.abs(e.x-p.x)<=330)){
        dog.refuse=.65;this.cooldown=.7;this.events.push('refuse');return;
      }
      dog.target = candidates.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      dog.attackDir = dog.target ? Math.sign(dog.target.x-p.x)||p.dir : p.dir;
      dog.leap = null;
      dog.scout = 0;
      dog.startX = dog.x;
      dog.startY = dog.y;
      dog.endX = dog.target?.x ?? this.dogSpot(p.x + p.dir * 170);
      if(dog.target?.type==='pin'){
        // Bark from the near side. Even a close-range command must protect
        // Agnes before she reaches the needles, not after the return dash.
        const pin=dog.target;
        dog.endX=pin.x-82*dog.attackDir;
        dog.target=null;
        if(pin.action==='soft')pin.timer=Math.max(pin.timer,2.4);
        else{
          pin.action='sniff';
          pin.timer=clamp((Math.abs(pin.x-p.x)-55)/SPEED,0,.2);
          pin.barked=true;
        }
      }
      dog.landing = null;
      dog.endY = dog.target?.y ?? this.bankY(dog.endX);
      dog.dash=.72;
      this.cooldown=15;
      this.events.push('paw');
    }

    bankY(x) {
      return this.banks.find(b=>onTop(x,b))?.y ?? this.safe.y;
    }

    dogSpot(x) {
      // Keep all four paws on grass, even when both preferred spots are blocked.
      const loop=this.loops?.find(s=>!s.knit);
      if(loop)x=Math.min(x,loop.x-39);
      const b = this.barriers.find(b => x > b.x-39 && x < b.x+b.w+39);
      if (!b) return Math.max(42,x);
      return x < b.x+b.w/2 ? b.x-39 : b.x+b.w+39;
    }

    dogDestination(x = this.p.x) {
      const {p, dog} = this;
      // Vary the distance with the journey, not a timer that would drift at rest.
      const distance = 98 + 17 * Math.sin(p.stride / 116);
      if (dog.scout && p.dir !== dog.scoutDir) dog.scout = 0;
      if(this.safe.type==='rock'){
        const left=this.safe.x+40, right=this.safe.x+this.safe.w-40;
        const behind=clamp(x-p.dir*distance,left,right);
        return Math.abs(x-behind)>=70?behind:clamp(x+p.dir*distance,left,right);
      }
      const onLog = this.barriers.some(b => b.type && onTop(x,b));
      const side = onLog ? Math.sign(dog.x-x) || -p.dir : dog.scout ? p.dir : -p.dir;
      // Tuck in behind Agnes as the camera frames the puzzle.
      const gate=this.stops?.find(q=>!q.solved && x>q.origin-150 && x<=q.origin+151);
      if(gate && side===-1){
        const at=this.level===5?151:107;
        const u=clamp((x-gate.origin+150)/(at+150),0,1);
        return x-(distance+(at-(this.level===5?64:39)-distance)*u);
      }
      const preferred = this.dogSpot(x + side * distance);
      if (Math.abs(preferred-x) >= 76 && Math.abs(preferred-x) < 150) return preferred;
      const other = this.dogSpot(x - side * distance);
      return Math.abs(other-x) >= 76 ? other : preferred;
    }

    followDog(dt, goal) {
      const {dog, p} = this;
      const delta = goal - dog.x;
      // Accelerate into a run and decelerate beside the player.
      const desired = clamp(delta * 6 + p.vx, -375, 375);
      dog.vx += clamp(desired - dog.vx, -1850*dt, 1850*dt);
      if (!p.vx && Math.abs(delta)<1 && Math.abs(dog.vx)<8) dog.vx=0;
      const next = dog.x + dog.vx*dt;
      for (const b of this.barriers) {
        const left=b.x-39, right=b.x+b.w+39;
        if (next<=left || next>=right) continue;
        const dir=dog.x<=left ? 1 : -1;
        dog.x = dir===1 ? left : right;
        const far = dir===1 ? b.x+b.w : b.x;
        // Wait on this side if Agnes is still on the log or turned back.
        if ((p.x-far)*dir < (p.vx*dir>0 ? -30 : 0)) return;
        dog.leap={from:dog.x,to:far+dir*45,elapsed:0};
        return;
      }
      dog.x=Math.max(42,next);
    }

    elevation(x){
      let y=0;
      for(const s of this.grades){
        if(x<=s.x)break;
        if(x<s.end){
          // Round the joins to the level stretches, keeping the middle straight.
          const u=(x-s.x)/(s.end-s.x),r=.12;
          const v=u<r?u*u/(2*r):u>1-r?1-r-(1-u)**2/(2*r):u-r/2;
          return s.base+s.change*v/(1-r);
        }
        y=s.base+s.change;
      }
      return y;
    }

    cameraX(){
      const {p,level,stops,finish}=this;
      // Keep the return jump visible to the right of the hearts.
      const lookBack=132*Math.max(0,1-Math.max(0,Math.abs(p.x-2650)-118)/300);
      let cam=Math.max(0,Math.min(p.x-222-lookBack,finish-645));
      if(stops){
        // Ease into the touch coordinates and follow Agnes again past the crossing.
        // Keep tracking monotone even when she turns around to pick up a star.
        cam=Math.max(0,Math.min(p.x-222,finish-645));
        for(const q of stops){
          const dx=p.x-q.origin,at=level===5?151:107;
          if(dx<at-400 || dx>1250)continue;
          if(dx<at){
            const u=(at-dx)/400;
            const span=400+222-at;
            cam=q.origin-u*u*(span+(2*span-400)*(1-u));
          }else if(dx<=492)cam=q.origin;
          else{
            const u=(dx-492)/758;
            cam=q.origin+u*u*(1028+1298*(1-u));
          }
        }
      }
      return cam;
    }

    chaseStride(actor,x){
      const dx=x-actor.x;
      actor.x=x;
      actor.dir=Math.sign(dx)||actor.dir;
      actor.stride=(actor.stride||0)+Math.abs(dx);
      actor.ground=true;
      actor.y=this.bankY(x);
      // Adjacent unfinished stitches form one gap, without a landing in the middle.
      if(this.loops){
        for(const [i,s] of this.loops.entries()){
          if(s.knit || x<s.x-38)continue;
          let last=s;
          for(let j=i+1;j<this.loops.length;j++){
            const next=this.loops[j];
            if(next.knit || next.x!==last.x+last.w)break;
            last=next;
          }
          if(x>last.x+last.w+38)continue;
          const u=(x-s.x+38)/(last.x+last.w-s.x+76);
          actor.y=s.y-4*u*(1-u)*92;
          actor.ground=false;
          return;
        }
      }
      for(const b of this.barriers){
        const left=b.x-38, right=b.x+b.w+38;
        if(x<=left||x>=right)continue;
        const u=(x-left)/(right-left);
        actor.y=this.bankY(left)*(1-u)+this.bankY(right)*u-4*u*(1-u)*(b.type?83:69);
        actor.ground=false;
        break;
      }
    }

    runAfterCat(dt){
      const d=this.dog,c=d.chasing,{cat,dir}=c;
      const prev=c.t;
      c.t+=dt;
      const edge=this.cameraX()+(dir>0?918:-74);
      const oldX=d.x,oldY=d.y;
      // The exit can move farther away as the camera follows, but cannot pull the chase back.
      c.exitDistance=Math.max(c.exitDistance??96,(edge-c.start)*dir);
      const exit=c.start+dir*c.exitDistance;
      // The cat gets a head start. Both leave through the same side of the screen.
      const duration=dir>0?1.38:.93;
      if(!cat.dead){
        const u=Math.min(1,c.t/duration);
        this.chaseStride(cat,c.start+(exit-c.start)*u);
        cat.run=cat.stride/96%1;
        cat.y-=12*Math.sin(Math.PI*cat.run);
        if(u===1)cat.dead=true;
      }
      if(prev<.76 && c.t>=.76)this.events.push('chaseBark');
      if(prev<2.36 && c.t>=2.36)this.events.push('farBark');
      const returnAt=c.duration-1.35;
      if(prev<returnAt && c.t>=returnAt)this.events.push('backBark');
      if(c.t<.36){
        const u=c.t/.36;
        d.x=d.startX+(c.start-d.startX)*u;
        d.y=d.startY+(c.floor-d.startY)*u-4*68*u*(1-u);
        d.ground=false;d.dir=dir;
      }else if(c.t<duration+.36){
        const u=(c.t-.36)/duration;
        this.chaseStride(d,c.start+(exit-c.start)*u);
      }else if(c.t<returnAt){
        d.away=true;d.ground=false;d.vx=d.vy=0;
        return;
      }else{
        d.away=false;
        const u=Math.min(1,(c.t-returnAt)/1.35);
        const home=this.dogSpot(this.p.x+dir*94);
        this.chaseStride(d,home+(edge-home)*(1-u)**2);
        if(u===1){
          d.chasing=null;
          d.scout=dir===this.p.dir ? .8 : 0;d.scoutDir=dir;
        }
      }
      d.vx=clamp((d.x-oldX)/dt,-650,650);
      d.vy=(d.y-oldY)/dt;
    }

    updateDog(dt) {
      if(this.dog.chasing)return this.runAfterCat(dt);
      const {p, dog} = this;
      const prevX = dog.x, prevY = dog.y;
      dog.refuse=decay(dog.refuse||0,dt);
      dog.scout = decay(dog.scout,dt);
      const followY = this.bankY(dog.x);
      if (dog.dash) {
        dog.dash = decay(dog.dash, dt);
        const t = 1 - dog.dash / .72;
        const e = dog.target;
        if (e && !e.dead) {
          dog.endX = e.x;
          dog.endY = e.y;
          if (t >= .5) {
            if(e.type==='wind'||e.type==='bee'){
              breeze.paw(this,e);
            }else if (e.type === 'spike') {
              e.stun = 2.4;
              e.action='patrol';
              e.timer=0;
              this.events.push('stun');
            } else {
              this.defeat(e);
              // After a successful charge, briefly lead on clear grass.
              const scoutX = p.x + p.dir * 240;
              const clearRun = !this.barriers.some(b => b.x < Math.max(p.x, scoutX) &&
                b.x+b.w > Math.min(p.x, scoutX));
              if (clearRun && scoutX > 42 && dog.attackDir===p.dir) {
                dog.scout = 1.05;
                dog.scoutDir = p.dir;
              }
            }
            dog.target = null;
          }
        }
        // Commit to one landing spot when turning around. A player reversal
        // during the return must not move that spot across an obstacle.
        if (t >= .5 && dog.landing === null) {
          dog.landing = this.dogDestination(p.x+p.vx*.36);
        }
        const followX = dog.landing ?? dog.endX;
        const u = Math.min(1, t * 2), v = Math.max(0, t * 2 - 1);
        dog.x = dog.startX + u * (dog.endX - dog.startX) + v * (followX - dog.endX);
        dog.y = dog.startY + u * (dog.endY - dog.startY) + v * (this.bankY(followX) - dog.endY)
          - 75 * Math.abs(Math.sin(t * Math.PI * 2));
      } else {
        if (!dog.leap) this.followDog(dt,this.dogDestination());
        if (dog.leap) {
          const hop=dog.leap;
          hop.elapsed+=dt;
          const t=Math.min(1,hop.elapsed/.66);
          dog.x=hop.from+(hop.to-hop.from)*t;
          dog.y=this.bankY(hop.from)*(1-t)+this.bankY(hop.to)*t-4*86*t*(1-t);
          if(t===1) dog.leap=null;
        } else dog.y=this.bankY(dog.x);
      }
      if(this.activeLoop && !dog.dash && !dog.leap)dog.x=Math.min(dog.x,this.activeLoop.x-39);
      dog.vx = (dog.x - prevX) / dt;
      if (!dog.ground && prevY !== followY && dog.y === followY) dog.vx = 0;
      dog.vy = (dog.y - prevY) / dt;
      dog.ground = !dog.dash && !dog.leap;
      dog.dir = dog.dash>.25 && dog.dash<.47 ? dog.attackDir :
        dog.vx ? Math.sign(dog.vx) : Math.sign(p.x-dog.x) || p.dir;
      dog.idle = dog.ground && !dog.vx ? dog.idle+dt : 0;
      if (dog.ground) dog.stride += Math.abs(dog.x-prevX);
    }

    moveBlob(e,dt) {
      const dx=this.p.x-e.x;
      e.timer=decay(e.timer,dt);
      if(e.action==='rest'){
        if(!e.timer)e.action='patrol';
        return;
      }
      if(e.action==='windup'){
        if(!e.timer){
          e.action='rush';
          e.timer=e.duration;
          if(e.hop)this.events.push('hop');
          this.events.push('blobRush');
        }
        return;
      }
      if(e.action==='rush'){
        const x=e.x+e.dir*e.speed*dt;
        const u=e.timer/e.duration;
        if(e.hop)e.y=e.floor-4*u*(1-u)*e.height;
        const blocked=this.barriers.some(b=>x>b.x-34 && x<b.x+b.w+34);
        if(!blocked)e.x=x;
        if(!e.timer || blocked){
          e.action='rest';
          e.y=e.floor;
          e.timer=.98+this.random()*.54;
        }
        return;
      }
      if(this.idle>.35 && Math.abs(dx)>=230 && Math.abs(this.p.x-e.home)<345 &&
        onTop(e.home,this.safe) && this.safe.y===e.floor && !this.nearCliff() &&
        !this.barriers.some(b=>b.type && b.x<Math.max(e.x,this.p.x) && b.x+b.w>Math.min(e.x,this.p.x))){
        e.dir=Math.sign(dx);
        e.x+=e.dir*117*dt;
        return;
      }
      if(Math.abs(dx)<230 && !this.invuln){
        e.action='windup';
        // Commit before the warning. No retargeting or surprise changes mid-attack.
        e.hop=this.level>0 && this.random()<.42;
        e.height=32+this.random()*20;
        e.timer=e.hop ? .67+this.random()*.15 : .51+this.random()*(this.level ? .21 : .08);
        e.duration=.56+this.random()*.11;
        e.speed=e.hop ? 254 : 292+this.random()*40;
        e.dir=Math.sign(dx)||e.dir;
        return;
      }
      if(Math.abs(e.x-e.home)>e.range)e.dir=Math.sign(e.home-e.x);
      e.x+=e.dir*52*dt;
      if((e.x-e.home)*e.dir>=e.range)e.dir=-e.dir;
    }

    storm(e,dt) {
      // Pursue within this storm's stretch, without towing it to the next island.
      const offset=this.p.x-e.home;
      if(Math.abs(offset)>=370){
        e.x+=clamp(e.home-e.x,-125*dt,125*dt);
        e.phase=0;
        e.warn=e.bolt=false;
        return;
      }
      if(!e.phase){
        e.strike=(this.level===2?1.25:1.88)+this.random()*.53;
        e.warning=e.strike-(.92+this.random()*.23);
        e.double=this.random()<.34;
        e.echo=e.strike+.26+.65+this.random()*.19;
        e.end=(e.double?e.echo:e.strike)+.26;
        e.period=e.end+1.25+this.random()*.55;
      }
      e.phase+=dt;
      // Commit to one column before the flash, including the echo. Once
      // spent, the cloud can chase Agnes again but cannot hurt her yet.
      if(e.phase<e.strike-.82 || e.phase>=e.end){
        const dx=this.p.x-e.x;
        const speed=e.phase>=e.end?205:110;
        e.x+=clamp(dx,-speed*dt,speed*dt);
      }
      const second=e.double && e.phase>=e.strike+.26;
      const strike=second?e.echo:e.strike;
      e.warn=e.phase>=e.warning && e.phase<strike;
      const bolt=e.phase>=strike && e.phase<strike+.26;
      if(bolt && !e.bolt)this.events.push('thunder');
      e.bolt=bolt;
      if(bolt && Math.abs(e.x-this.p.x)<38 && this.p.y<=e.floor+12)this.hurt(e);
      if(e.phase>=e.period)e.phase=0;
    }

    moveSpike(e,dt) {
      e.timer=decay(e.timer,dt);
      // Commit to the spot where Agnes stopped. A jump or a dash can dodge
      // the roll. A bark cancels it by switching the spike back to patrol.
      if(e.action==='patrol' && e.pursuit!=null){
        const dx=e.home-e.x;
        if(Math.abs(dx)>1){
          e.dir=Math.sign(dx);
          e.x+=clamp(dx,-112*dt,112*dt);
          return;
        }
        e.pursuit=null;
        e.timer=0;
      }
      const {p,safe}=this;
      if(e.action==='patrol' && this.idle>.5 && p.ground && !this.invuln &&
        Math.abs(p.x-e.home)<290 && Math.abs(p.x-e.x)>40 &&
        p.y===e.floor && safe.y===e.floor && onTop(e.home,safe) &&
        // Waiting for a lightning strike to pass is part of the tower route.
        !this.enemies.some(c=>c.type==='cloud' && Math.abs(c.home-p.x)<370) &&
        !this.barriers.some(b=>b.type && b.x-34<Math.max(p.x,e.home) && b.x+b.w+34>Math.min(p.x,e.home))){
        const right=safe.x+safe.w;
        // Leave the entire Dad prompt, plus the collision radius, clear.
        const edge=this.cliffs?.some(r=>r.x===right)?right-230:right-36;
        const target=clamp(p.x,safe.x+36,edge);
        if(Math.abs(target-e.home)>e.range){
          e.pursuit=target;
          e.dir=Math.sign(target-e.x);
          e.action='curl';
          e.timer=.43+this.random()*.32;
        }
      }
      if(e.pursuit!=null){
        if(e.action==='curl' && e.timer)return;
        if(e.action==='curl'){
          e.action='roll';
          e.speed=170+this.random()*44;
        }
        const dx=clamp(e.pursuit-e.x,-e.speed*dt,e.speed*dt);
        e.x+=dx;
        e.spin=(e.spin||0)+dx/24;
        if(e.x===e.pursuit)e.action='patrol';
        return;
      }
      if(!e.timer){
        if(e.action==='curl'){
          e.action='roll';
          e.timer=.36+this.random()*.27;
          e.speed=96+this.random()*25;
        }else if(e.action==='patrol' && Math.abs(e.x-this.p.x)<360 &&
          (e.x-e.home)*Math.sign(this.p.x-e.x)<e.range-26 && this.random()<.55){
          e.action='curl';
          e.timer=.48+this.random()*.45;
          e.dir=Math.sign(this.p.x-e.x)||e.dir;
        }else{
          e.action='patrol';
          e.timer=.63+this.random()*.82;
          e.speed=40+14*this.level+this.random()*25;
        }
      }
      if(e.action==='curl')return;
      e.x+=e.dir*e.speed*dt;
      if(e.action==='roll')e.spin=(e.spin||0)+e.dir*dt*9;
      if ((e.x-e.home)*e.dir>=e.range){
        e.x=e.home+e.dir*e.range;
        e.dir*=-1;
        if(e.action==='roll')e.timer=0;
      }
    }

    pin(e,dt,prevY){
      const p=this.p;
      const previous=e.timer;
      e.timer=decay(e.timer,dt);
      // Preserve the recorded gap between the intake and the sneeze.
      if(e.action==='sniff' && e.timer<=.43 && previous>.43 && Math.abs(e.x-p.x)<430)
        this.events.push('inhale');
      const close=Math.abs(p.x-e.x)<43 && p.y>e.floor-60 && p.y<=e.floor+15;
      if(!e.timer){
        if(e.action==='idle'){
          e.action='sniff';
          e.timer=.65+this.random()*.35;
        }else if(e.action==='sniff'){
          e.action='soft';
          e.timer=e.barked ? 2.4 : 1.65+this.random()*.55;
          e.barked=false;
          if(Math.abs(e.x-p.x)<430)this.events.push('sneeze');
        }else if(!close){
          e.action='idle';
          e.timer=1.1+this.random()*1.25;
        }
      }
      if(!close)return;
      if(e.action!=='soft')this.hurt(e);
      else if(p.vy>0 && prevY<=e.floor-35 && p.y>=e.floor-35){
        p.y=e.floor-35;
        p.vy=-508;
        p.ground=false;
        this.jumpBuffer=this.coyote=0;
        this.events.push('bounce');
      }
    }

    cat(e,dt){
      const {p,dog}=this;
      if(e.action==='chase')return;
      // Start on the lower route, after the first-encounter camera has had room to open.
      if(this.hasDog && !dog.chasing && !dog.dash && !this.weave && p.ground &&
         Math.abs(p.x-e.x)<=155 && Math.abs(p.y-e.floor)<=56){
        const duration=10+10*this.random();
        const dir=Math.sign(e.x-p.x)||p.dir;
        dog.chasing={cat:e,t:0,duration,dir,start:e.x,floor:e.floor};
        dog.startX=dog.x;
        dog.startY=dog.y;
        dog.target=dog.leap=dog.landing=null;
        dog.idle=dog.scout=dog.refuse=0;
        e.action='chase';e.bound=null;e.wait=0;
        this.cooldown=Math.max(this.cooldown,duration);
        this.events.push('meow');
        return;
      }
      const approach=this.idle>.35 && p.ground && p.y===e.floor &&
        onTop(e.home,this.safe) && Math.abs(p.x-e.home)<250 && !this.weave;
      if(e.bound){
        const b=e.bound;
        b.age=Math.min(b.duration,b.age+dt);
        const u=b.age/b.duration;
        e.x=b.start+(b.end-b.start)*u;
        e.y=e.floor-4*u*(1-u)*b.height;
        if(u===1){e.bound=null;e.wait=.18}
      }else if(e.wait>0)e.wait=decay(e.wait,dt);
      else{
        const dx=clamp((approach?p.x-Math.sign(p.x-e.x)*49:e.home)-e.x,-94,94);
        if(Math.abs(dx)>3 && (!approach || Math.abs(p.x-e.x)>53)){
          if(approach && e.x===e.home)this.events.push('meow');
          e.dir=Math.sign(dx);
          e.bound={start:e.x,end:e.x+dx,age:0,duration:.19+Math.abs(dx)/540,height:6+Math.abs(dx)*.18};
        }else if(!approach)e.x=e.home;
      }
      const dx=p.x-e.x;
      if(!e.bound && Math.abs(dx)>24)e.dir=Math.sign(dx);
      // Walking into the yarn blocks the player. Jumping over must not snap
      // Agnes back to the side the kitten happened to be facing.
      if(Math.abs(dx)<47 && p.y>e.floor-55){
        p.x=e.x+47*(Math.sign(dx)||e.dir);
        p.vx=0;
      }
    }

    updateEnemy(e, dt, prevY) {
      const {p} = this;
      if(e.type==='wind'||e.type==='bee')return breeze.step(this,e,dt);
      if (e.type === 'cloud') return this.storm(e,dt);
      if (e.type === 'pin') return this.pin(e,dt,prevY);
      if (e.type === 'cat') return this.cat(e,dt);
      // Never extend the spikes underneath Agnes as she walks past.
      if (!(e.stun && e.stun <= dt && Math.abs(e.x-p.x)<=42 && p.y>e.y-55))
        e.stun = decay(e.stun, dt);
      if(e.type==="blob")this.moveBlob(e,dt);
      else if (!e.stun) this.moveSpike(e,dt);
      if (Math.abs(e.x - p.x) > 40 || p.y < e.y - 52 || p.y > e.y + 78) return;
      if (p.vy > 0 && prevY <= e.y - 32 && (e.type === 'blob' || e.stun)) {
        this.events.push('stomp');
        this.defeat(e);
        p.vy = -350;
        p.ground = false;
        this.coyote = 0;
      } else if (!e.stun) this.hurt(e);
    }

    defeat(e) {
      e.dead = true;
      this.defeated=e;
      this.events.push('defeat');
    }

    loseHeart(){
      this.hp--;
      this.events.push('hit');
      if(this.hp)return true;
      this.status = 'lost';
      this.hint = '';
      this.events.push('lost');
      return false;
    }

    hurt(obstacle) {
      const p = this.p;
      const fell = !obstacle.home;
      if (this.invuln && !fell) return;
      if(!this.loseHeart())return;
      this.invuln = 1.55;
      if (!fell) {
        this.push=Math.sign(p.x-obstacle.x)||-p.dir;
        this.recoil=.32;
        this.jumpBuffer=this.coyote=0;
        p.vy=-286;
        p.ground=false;
        if(obstacle.type==='blob'){
          obstacle.y=obstacle.floor;
          obstacle.action='rest';
          obstacle.timer=1.25;
        }
      } else {
        this.recoil=0;
        p.x = this.respawnX;
        p.y = this.safe.y;
        p.vy = 0;
        p.ground = true;
        this.dog.dash = this.dog.idle = this.dog.vx = this.dog.scout = 0;
        this.dog.leap = null;
        if(this.hasDog && !this.dog.chasing){
          this.dog.x = this.dogDestination();
          this.dog.y = this.bankY(this.dog.x);
        }
      }
      this.attempt=null;
      this.offerHelp(obstacle);
    }

    offerHelp(obstacle) {
      const misses = (this.misses.get(obstacle) || 0) + 1;
      this.misses.set(obstacle, misses);
      if (misses >= 2) {
        this.helpTime = 3;
        this.helpFor = obstacle;
        this.help = obstacle.launch ? 'Попробуй с бревна!' : this.tip(obstacle);
      }
    }

    tip(obstacle) {
      const x = this.p.x;
      if(this.nearScale)return this.nearScale.hint;
      if(this.nearCliff())return this.dad?.rock?'Прыгни с ладоней!':'Позови папу!';
      if(this.level===3){
        if(this.activeLoop && (obstacle===this.activeLoop || this.activeLoop.x-x<190))
          return 'Продолжи узор';
        if(!obstacle && this.stars.some(s=>s.cushion && !s.taken && Math.abs(x-s.x)<165))
          return 'После чиха прыгни на Пыхтю!';
        const foe=obstacle || this.enemies.find(e=>e.x>x-48 && e.x<x+210);
        if(foe?.type==='pin')return 'У Пыхти нажми на Клюкву!';
        if(this.safe.amplitude)return 'Поднимись на спице и прыгай!';
        if(this.safe.x+this.safe.w-x<155 || obstacle)return 'С края прыгни на спицу!';
      }
      if(this.level===0 && !obstacle){
        const high=this.stars.find(s=>s.spring && !s.taken && x>=s.spring-220 && x<s.x+180);
        if(high){
          if(x<high.spring)return 'Прыгни на гриб!';
          return x>high.spring+128 ? 'Вернись на гриб!' : 'С гриба прыгни вправо!';
        }
      }
      if(this.level===1 && !obstacle?.home && (obstacle || this.safe.x+this.safe.w-x<160)){
        if(this.safe.type==='cap')return 'Прыгни вправо с гриба!';
        const bank=this.banks[this.banks.indexOf(this.safe)+1];
        if(bank?.type==='cap')return 'С края прыгни на гриб!';
      }
      const high = this.stars.find(s => s.launch && !s.taken && Math.abs(s.launch-x)<200);
      if (!obstacle && high) {
        if (this.p.y === 248) return high.x < x ? 'Прыгни с бревна влево!' : 'Прыгни с бревна вправо!';
        return 'А если прыгнуть с бревна?';
      }
      const next = obstacle || [...this.enemies, ...this.platforms]
        .filter(o => !o.dead && o.x >= x - 8 && o.x < x + 235 &&
          ['log', 'spike', 'blob', 'cloud'].includes(o.type) && (o.home || o.type === 'log'))
        .sort((a, b) => a.x - b.x)[0];
      if (next?.type === 'cloud' && next.home) return 'Следи за Тучей!';
      if(!this.hasDog && next?.type==='spike')return 'Перепрыгни Колючку!';
      if(!this.hasDog && next?.type==='blob')return 'Прыгни на Ворчуна!';
      if (next?.type === 'spike') return next.stun ? 'Беги мимо!' : 'Нажми на Клюкву или перепрыгни!';
      if (next?.type === 'blob') return 'Прыгни на Ворчуна или позови Клюкву!';
      if (next?.type === 'log') return 'Держи → и нажми ↑!';
      if(this.safe.side===this.p.dir){
        const toEdge=this.p.dir===1?this.safe.x+this.safe.w-x:x-this.safe.x;
        if(!obstacle && toEdge>=155)return 'Подойди к краю!';
        return 'Прыгни, когда будешь выше!';
      }
      if(this.safe.base && !obstacle && this.safe.x+this.safe.w-x>=155)return 'Подойди к краю!';
      if(this.level===2 && (obstacle || this.safe.x+this.safe.w-x<155)){
        const nextBank=this.banks[this.banks.indexOf(this.safe)+1];
        if(nextBank?.base)return 'Прыгни, когда облако ниже!';
        if(this.safe.base)return 'Прыгни с верхней точки!';
      }
      if (obstacle || this.safe.x + this.safe.w - x < 155) return 'У края держи → и нажми ↑!';
      return 'Держи стрелку вправо!';
    }
  }

  globalThis.Game = Game;
})();
