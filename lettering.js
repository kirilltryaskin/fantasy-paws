'use strict';
// Hand-drawn centre lines. Each glyph has its own advance, with 100 units
// from the cap line to the baseline. Optional bounds describe accents & tails.
(() => {
  const signs = {
    А:[83,'M0 100Q15 48 36 6Q42 -6 48 6Q69 53 83 100M12 69Q43 64 72 66'],
    Б:[63,'M58 0Q27 -1 1 2L0 99Q63 106 63 71Q63 40 1 46'],
    В:[64,'M1 99L0 2C70 -11 73 43 9 46C83 36 84 106 1 99Z'],
    Г:[58,'M1 100L0 2Q25 -1 58 0'],
    Д:[89,'M10 93Q29 68 29 3L73 1V94M0 114V95Q45 92 89 94V114',0,114],
    Е:[58,'M58 0L1 2L0 99Q28 101 58 99M1 51L47 49'],
    Ё:[58,'M58 0L1 2L0 99Q28 101 58 99M1 51L47 49M13 -26v1M46 -27v1',-27],
    Ж:[106,'M53 0V100M5 2Q23 50 53 47Q80 48 101 1M0 99Q24 47 53 47Q81 47 106 100'],
    З:[62,'M2 12C21 -7 60 -4 57 21Q56 43 17 47C83 39 73 100 30 100Q13 100 0 90'],
    И:[73,'M0 0L2 98Q3 104 8 96L65 5Q72 -6 72 4L73 100'],
    Й:[73,'M0 0L2 98Q3 104 8 96L65 5Q72 -6 72 4L73 100M16 -30Q35 -9 56 -30',-30],
    К:[71,'M1 1L0 100M4 54Q40 44 66 0M33 42Q55 62 71 99'],
    Л:[78,'M0 100Q18 89 26 9Q27 0 37 1L74 0L78 100'],
    М:[97,'M0 100L8 4Q8 -4 14 4L47 66L82 4Q88 -4 89 5L97 100'],
    Н:[68,'M0 0L1 100M68 0L67 100M1 52L67 49'],
    О:[77,'M38 0C-12 0 -14 100 36 100C89 100 91 0 38 0Z'],
    П:[69,'M0 100L1 2Q36 -1 68 1L69 100'],
    Р:[64,'M1 100L0 3C84 -17 85 67 2 58'],
    С:[69,'M68 11C48 -11 1 -1 0 54C-1 99 40 112 69 88'],
    Т:[78,'M0 2Q46 -1 78 1M39 2L38 100'],
    У:[75,'M0 1Q18 34 39 62M75 0C52 54 28 101 6 100'],
    Ф:[99,'M50 -3V104M49 10C-16 10 -16 88 49 88C115 88 115 10 49 10Z',-3,104],
    Х:[74,'M2 1L74 99M71 0Q36 53 0 100'],
    Ц:[82,'M0 0L1 96H68L67 1M67 96H82V115',0,115],
    Ч:[65,'M0 1C-2 51 9 62 65 48M65 0L64 100'],
    Ш:[99,'M0 1L2 99Q44 101 98 99L99 0M49 4L50 99'],
    Щ:[113,'M0 0L1 96H98V0M49 4V95M98 96H112L113 115',0,115],
    Ъ:[84,'M0 2L23 1V98C106 112 104 31 24 46'],
    Ы:[91,'M0 0L1 99C81 111 80 32 2 46M91 0L90 100'],
    Ь:[63,'M0 0L1 99C83 111 84 31 2 46'],
    Э:[70,'M0 11C28 -14 69 4 70 50C71 95 33 115 0 89M19 48H68'],
    Ю:[105,'M0 0V100M0 49H32M69 0C21 0 20 100 68 100C117 100 119 0 69 0Z'],
    Я:[67,'M66 100L67 2C-18 -12 -15 66 64 55M35 54L0 100'],
    0:[67,'M35 0C-9 0 -13 100 32 100C76 100 81 0 35 0Z'],
    1:[67,'M5 28L42 1L41 99M13 100H65'],
    2:[67,'M1 21C9 -8 63 -7 63 22C63 51 4 66 1 99L67 98'],
    3:[67,'M2 11Q12 0 34 0C75 0 71 45 21 47C76 39 82 100 32 100Q13 100 0 89'],
    4:[67,'M40 1L1 66H69M54 31L53 100'],
    5:[67,'M62 0L10 2L5 46C72 21 88 98 33 100Q10 100 0 89'],
    6:[67,'M56 2C26 -6 0 26 0 64C0 113 68 111 67 68C66 31 11 32 0 64'],
    7:[67,'M0 1Q35 -1 67 2Q32 61 19 100'],
    8:[67,'M34 46C-7 39 -5 0 34 0C73 0 72 37 34 46C-11 56 -11 100 34 100C79 100 78 54 34 46Z'],
    9:[67,'M12 98C43 106 67 74 67 36C67 -13 -1 -11 0 32C1 69 57 68 67 36'],
    ':':[5,'M2 32v2M2 84v2'], ',':[9,'M9 96L0 116',0,116],
    '.':[4,'M2 98v2'], '/':[44,'M44 0L0 100'], '!':[8,'M6 0L3 62M2 98v2'],
    '?':[65,'M0 21C6 -5 61 -10 63 20C65 44 30 43 30 65M30 98v2'],
    '—':[75,'M0 55H75'], '–':[55,'M0 55H55'], '-':[36,'M0 55H36'],
    '↑':[72,'M36 100V5M0 41L36 5L72 41'], '→':[98,'M0 52H98M61 15L98 52L61 89'],
    '←':[98,'M98 52H0M37 15L0 52L37 89'], '+':[78,'M0 50H78M39 11V89'],
    '…':[65,'M0 98v2M32 98v2M64 98v2']
  };
  // Softer handwritten alternates for the character names and large titles.
  // Hexadecimal release IDs share four glyphs with the Russian alphabet.
  Object.assign(signs,{A:signs.А,B:signs.В,C:signs.С,E:signs.Е,
    D:[71,'M1 99L0 1C95 -7 94 108 1 99Z'],
    F:[58,'M58 0L1 2L0 99M1 51L47 49']
  });
  const display = {
    А:[92,'M0 100Q15 56 39 6Q46 -7 53 6Q76 59 92 100M6 72Q33 60 81 63'],
    К:[79,'M5 0Q-1 49 1 100M2 54Q47 47 73 0M37 42Q62 61 79 99'],
    У:[82,'M0 3C5 45 18 70 58 53M82 0C68 61 44 107 7 100'],
    а:[78,'M75 16C53 -12 3 -5 0 52C-2 112 58 116 75 55M76 3Q72 64 78 99'],
    в:[66,'M1 99L0 5C67 -17 75 38 8 46C85 36 88 105 1 99Z'],
    г:[61,'M1 100Q-2 53 2 10Q4 2 14 2Q37 -1 61 2'],
    е:[76,'M4 55C31 55 74 52 75 29C74 -16 1 -9 0 53C0 98 44 113 74 87'],
    к:[73,'M0 0Q-1 52 2 100M0 59Q39 47 70 0M32 43Q57 61 73 99'],
    л:[84,'M0 99Q15 95 27 33Q31 3 49 1Q66 -1 70 25L84 99'],
    н:[73,'M1 0L0 100M73 1L72 100M0 53Q38 46 72 48'],
    р:[82,'M2 5Q-1 84 4 135M2 43C15 -16 84 -16 82 51C80 111 20 116 3 78',0,135],
    с:[72,'M70 13C48 -12 3 0 0 51C-2 95 39 115 72 85'],
    у:[78,'M0 2Q1 67 34 67Q57 67 76 23M78 1C78 89 62 150 7 126',0,134],
    ю:[114,'M0 0L1 100M0 53L37 50M76 0C24 0 24 100 74 100C126 100 128 0 76 0Z']
  };
  const escape = s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const round = n=>Math.round(n*100)/100;

  globalThis.ink = (text,{color='currentColor',weight=.16,playful=false,outline}={})=>{
    const value=String(text);
    const stroke=100*Math.min(.32,Math.max(.06,Number(weight)||.16));
    let x=0, top=0, bottom=100, i=0;
    const paths=[];
    for(const c of value){
      if(/\s/.test(c)){x+=46;continue}
      const capital=c.toUpperCase();
      const [width,path,min=0,max=100]=(playful && display[c])||signs[capital]||signs['?'];
      const small=capital!==c;
      const scale=small?(playful?[.79,.74,.83,.77,.81][i%5]:.85):1;
      const tilt=playful?[-6,3,-4,1,-2][i%5]:0;
      const y=100-100*scale+(playful?[0,-2,2,-3,1][i%5]:0);
      const w=round(width*scale);
      const offset=playful?' rotate('+tilt+' '+w/2+' 50) skewX(-6)':'';
      const transform='translate('+round(x)+' '+round(y)+')'+offset+' scale('+scale+')';
      paths.push('<path transform="'+transform+'" d="'+path+'" stroke-width="'+round(stroke/scale)+'"/>');
      top=Math.min(top,y+min*scale);
      bottom=Math.max(bottom,y+max*scale);
      x+=w+stroke+(playful?10:14);
      i++;
    }
    const edge=outline?12:0;
    const margin=stroke/2+edge+(playful?10:3);
    const left=margin+(playful?11:0);
    const length=Math.max(1,x-stroke-(playful?10:14)+left+margin);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" class="ink" role="img" aria-label="'+escape(value)+
      '" preserveAspectRatio="xMidYMid meet" viewBox="'+[-left,top-margin,length,bottom-top+2*margin].map(round).join(' ')+
      '" stroke-linecap="round" stroke-linejoin="round" fill="none">';
    const letters=paths.join('');
    const border=outline?'<g stroke="'+escape(outline)+'">'+letters.replace(/stroke-width="([\d.]+)"/g,
      (_,n)=>'stroke-width="'+round(Number(n)*(1+edge*2/stroke))+'"')+'</g>':'';
    return svg+border+'<g stroke="'+escape(color)+'">'+letters+'</g></svg>';
  };
})();
