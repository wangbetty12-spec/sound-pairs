/* Midsagittal schematic, facing left. All coordinates are authored in this
   viewBox, including the tongue targets. A gesture is an ordered sequence of
   articulatory targets, independent of the duration of the recording. */
(() => {
  'use strict';
  const drawing = `
  <svg viewBox="0 0 640 282" id="tract" role="img" aria-label="口腔侧面图，左侧为嘴唇，粉色为舌头" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="skin" x1="0" x2="1" y1="0" y2=".3">
        <stop stop-color="#ffddd2"/><stop offset=".48" stop-color="#ffe7db"/><stop offset="1" stop-color="#ffece3"/>
      </linearGradient>
      <linearGradient id="tissue" x1=".2" x2=".8" y1="0" y2="1">
        <stop stop-color="#fbbda8"/><stop offset="1" stop-color="#ffddd0"/>
      </linearGradient>
      <linearGradient id="cavity" x1="0" x2=".1" y1="0" y2="1">
        <stop stop-color="#ad6879"/><stop offset=".51" stop-color="#7b415b"/><stop offset="1" stop-color="#b66574"/>
      </linearGradient>
      <linearGradient id="nasal" x1="0" x2="1" y1=".5" y2=".1">
        <stop stop-color="#cb7983"/><stop offset="1" stop-color="#df9292"/>
      </linearGradient>
      <linearGradient id="tongueGradient" x2=".25" y2="1">
        <stop stop-color="#ff8b8b"/><stop offset=".49" stop-color="#fa687b"/><stop offset="1" stop-color="#f64e6e"/>
      </linearGradient>
      <linearGradient id="lip" x2=".2" y2="1">
        <stop stop-color="#ffac9f"/><stop offset="1" stop-color="#f48486"/>
      </linearGradient>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="white" stop-opacity="0"/><stop offset=".1" stop-color="white"/>
        <stop offset=".88" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="sideFade"><stop offset=".7" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
      <mask id="topMask"><rect width="640" height="282" fill="url(#fade)"/></mask>
      <mask id="sideMask"><rect width="520" height="282" fill="url(#sideFade)"/></mask>
      <marker id="airTip" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0 0L5 3 0 6" fill="none" stroke="#119aaf" stroke-linejoin="round" stroke-width="1.4"/></marker>
    </defs>
    <g mask="url(#topMask)">
    <g mask="url(#sideMask)" stroke="#ce8580" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path id="face" fill="url(#skin)"/>
      <path fill="#ffd3c4" stroke="none" d="M270 1C266 42 245 65 210 90Q195 99 211 101C236 103 260 63 290 44C334 18 388 18 449 40Q399 5 380 0Z"/>
      <path fill="url(#tissue)" stroke="#e6a699" d="M235 111C263 97 272 35 340 32C383 30 405 39 428 59C459 86 458 175 446 218L447 290H392L354 225L265 183L242 149Z"/>
      <!-- The airway is continuous behind the tongue. The velum closes
           the passage to the nose except for the nasal consonants. -->
      <path id="airway" fill="url(#cavity)" stroke="#a6606d"/>
      <path fill="url(#nasal)" stroke="#b46974" d="M223 100C255 94 274 46 319 42C348 38 389 42 403 54Q413 63 418 89L421 100C373 86 347 78 304 89C281 95 263 104 233 106Z"/>
      <g fill="#f8b1a6" stroke="#ce7880" stroke-width="1.6">
        <path d="M276 79C310 46 369 49 390 62C354 57 345 61 328 63Q310 65 305 72C298 79 287 82 276 79Z"/>
        <path d="M271 92C300 83 327 62 369 70L390 76C352 70 325 82 309 84Q285 94 271 92Z"/>
      </g>
      <path d="M212 107Q222 101 232 104Q227 110 215 110" fill="#a55662" stroke="none"/>
      <path id="palate" fill="url(#tissue)" stroke="#c47879"/>
      <path d="M255 120C278 100 321 87 359 95" fill="none" stroke="#ffebe0" stroke-width="5"/>
      <path id="floor" fill="url(#tissue)" stroke="#e9a293"/>
      <path id="epiglottis" fill="#f29d95" d="M392 267Q399 252 393 237C390 218 401 202 406 210Q407 220 403 232L410 268Z"/>
      <path id="body" fill="url(#tongueGradient)" stroke="#c54564" stroke-width="2.3"/>
      <path id="rim" fill="none" stroke="#ffb0aa" stroke-width="3.2" opacity=".91"/>
      <path id="muscle" fill="none" stroke="#db4763" stroke-width="1.7" opacity=".38"/>
      <path id="upperLip" fill="url(#lip)" stroke="#c96873"/>
      <path id="lowerLip" fill="url(#lip)" stroke="#c96873"/>
      <g fill="#fffef9" stroke="#b88582" stroke-width="1.7">
        <path d="M239 128Q245 122 253 127L256 146Q255 151 250 151L241 151Q237 151 237 147Z"/>
        <path id="lowerTooth" d="M244 180L241 161Q242 157 246 157L254 157Q258 157 258 161L257 180Q252 186 244 180Z"/>
      </g>
      <path id="cords" fill="#f9b1a2" stroke="#b8646c"/>
      <path d="M429 264Q441 261 448 264M429 274Q441 271 448 274" stroke="#d6867c" stroke-width="2.2" fill="none"/>
    </g></g>
    <g id="flow" fill="none" stroke-linecap="round" stroke="#5ee4ef" stroke-width="3" stroke-dasharray="5 7">
      <path id="airInside"/><path id="airOutside" stroke="#119aaf" marker-end="url(#airTip)"/>
    </g>
    <g id="lines" fill="none" stroke-width="1.45" stroke-linejoin="round">
      <g stroke="#857ba0"><path d="M324 99L390 53H500"/><path id="toLip"/><path d="M416 244L471 216H500"/></g>
      <path id="toTongue" stroke="#e44d71" stroke-width="1.8"/>
      <g fill="#756991" stroke="#fff" stroke-width="2">
        <circle cx="324" cy="99" r="4.4"/><circle id="lipPin" r="4.4"/><circle cx="416" cy="244" r="4.4"/>
        <circle id="tonguePin" r="5.1" fill="#e43963"/>
      </g>
    </g>
    <g id="frontView" transform="translate(95 215)">
      <circle r="39.5" fill="#fffcfc" stroke="#ecd8dd" stroke-width="1.5"/>
      <path id="lipBorder" fill="url(#lip)" stroke="#d26573" stroke-width="1.2"/>
      <clipPath id="openingClip"><path id="opening"/></clipPath>
      <g id="frontalCavity" clip-path="url(#openingClip)">
        <rect x="-37" width="74" y="-34" height="68" fill="#8d4759"/>
        <ellipse id="tipFront" fill="#ff7786" cx="0" cy="8" rx="15" ry="4"/>
        <path id="toothFront" fill="#fffdf8"/>
      </g>
      <use href="#opening" fill="none" stroke="#b54f61" stroke-width="1.3"/>
    </g>
    <g class="labels" fill="#564f71" font-size="15" font-weight="550">
      <text x="509" y="58">硬腭</text><text id="motionLabel" x="509" y="140" fill="#cf335f">舌面前部</text>
      <text x="509" y="221">声带</text><text text-anchor="middle" x="95" y="273">正面唇形</text>
      <text id="flowLabel" fill="#087f98" text-anchor="end" x="111" y="159">气流</text>
    </g>
  </svg>`;

  // [tip x,y, blade y, front y, mid y, back y, root x,
  //  jaw opening, lip protrusion, bilabial seal, raised lower lip, lowered velum]
  const rest = [263,171,164,149,145,157,394,8,0,0,0,0];
  const open = [269,187,186,182,172,163,402,30,0,0,0,0];
  const highI = [261,161,137,111,119,143,388,1,0,0,0,0];
  const relaxedI = [261,164,149,128,130,147,389,6,0,0,0,0];
  const roundU = [269,163,159,145,126,120,402,2,13,0,0,0];
  const roundNear = [268,166,160,146,133,131,401,7,11,0,0,0];
  const r = [277,135,142,151,133,132,402,6,6,0,0,0];
  const lipSeal = [266,165,159,148,144,155,394,1,3,1,0,0];
  const dental = [225,152,153,151,145,155,394,10,0,0,0,0];
  const teethLip = [265,169,162,154,147,158,391,5,0,0,1,0];
  const ridge = [268,117,124,143,148,155,394,4,0,0,0,0];
  const velar = [268,168,159,141,107,101,407,6,0,0,0,0];
  const s = [260,152,125,133,142,148,395,0,0,0,0,0];
  const sh = [269,137,120,124,137,145,396,3,7,0,0,0];
  const affricate = [272,124,107,119,137,145,397,3,6,0,0,0];
  const vowel = {
    fleece:highI, kit:relaxedI, dress:[262,173,163,149,154,164,393,14,0,0,0,0],
    trap:[263,185,177,170,176,181,394,27,0,0,0,0],
    lot:[273,187,185,182,171,156,407,30,0,0,0,0],
    thought:[272,178,175,170,154,143,405,19,13,0,0,0],
    foot:roundNear, goose:roundU, strut:[266,175,168,162,157,163,398,18,0,0,0,0],
    schwa:[265,168,161,150,143,151,393,9,0,0,0,0], nurse:r,
    'r-colored-schwa':[276,144,148,151,137,138,399,5,1,0,0,0]
  };
  const slides = {
    face:[[262,169,156,138,139,153,391,11,0,0,0,0],relaxedI],
    price:[open,relaxedI], mouth:[open,roundNear],
    goat:[[269,174,171,162,143,134,404,15,7,0,0,0],roundNear]
  };
  const nasal = pose => [...pose.slice(0,11),1];
  const consonant = {
    p:lipSeal,b:lipSeal,t:ridge,d:ridge,k:velar,g:velar,ch:affricate,j:affricate,
    f:teethLip,v:teethLip,th:dental,dh:dental,s,z:s,sh,zh:sh,h:vowel.trap,
    m:nasal(lipSeal),n:nasal(ridge),ng:nasal(velar),
    l:[268,116,138,155,150,145,400,6,0,0,0,0],r,w:roundU,
    y:[261,161,140,107,111,144,384,2,0,0,0,0]
  };
  const plosives = new Set(['p','b','t','d','k','g']);
  const voiceless = new Set(['p','t','k','ch','f','th','s','sh','h']);
  const blend = (a,b,k) => a.map((v,i)=>v+(b[i]-v)*k);
  function ease(f,a,b) {
    const t = Math.max(0,Math.min(1,(f-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function poseAt(key,t) {
    const target = slides[key]?.[0] || vowel[key] || consonant[key] || rest;
    const closing = blend(rest,target,ease(t,0,.34));
    if (slides[key]) return blend(closing,slides[key][1],ease(t,.41,.94));
    if (key==='ch'||key==='j') return blend(closing,sh,ease(t,.57,.79));
    if (plosives.has(key)) return blend(closing,rest,ease(t,.59,.77));
    if (key==='w'||key==='y') return blend(closing,rest,ease(t,.68,.98));
    return closing;
  }
  function focus(key,p,t) {
    if (['t','d','n','l','th','dh','r','nurse','r-colored-schwa'].includes(key)) return [p[0]+4,p[1]+7,'舌尖'];
    if (['s','z','sh','zh','ch','j'].includes(key)) return [key==='s'||key==='z'?275:292,p[2]+5,'舌端'];
    if (['k','g','ng','w','foot','goose','goat','thought','lot'].includes(key)||(key==='mouth'&&t>.6)) return [372,p[5]+5,'舌面后部'];
    if (['face','fleece','kit','dress','trap','y','h'].includes(key)||(key==='price'&&t>.6)) return [310,p[3]+8,'舌面前部'];
    return [341,p[4]+8,'舌面中部'];
  }

  window.createTract = (host, update) => {
    host.innerHTML = drawing;
    const nodes = Object.fromEntries([...host.querySelectorAll('[id]')].map(e=>[e.id,e]));
    const path = (name, d)=>nodes[name].setAttribute('d',d);
    const pin = (name,x,y)=>{
      nodes[name].setAttribute('cx',x);
      nodes[name].setAttribute('cy',y);
    };
    let key='fleece', frame=0, t=1, speed=1, last=0;
    // A frontal view makes the difference between spreading and rounding
    // visible even when the midsagittal aperture is similar.
    function frontView(jaw,round,seal,bite,tip){
      const spread=['fleece','kit','face','dress','trap','price','s','z','y'].includes(key)
        ?ease(t,0,.38)*(key==='price'?ease(t,.4,.88):1):0;
      const width=25+spread*6-round*.76;
      const opening=(1-seal)*Math.max(1.2,3.6+jaw*.4+round*.17-bite*3.7);
      const height=opening+7+round*.28;
      const side=width*.62, w=width-2, sideY=spread*-4;
      path('lipBorder',`M${-width} ${sideY}C${-side} ${sideY-2} ${-side*.6} ${-height-5} 0 ${-height+1.7}C${side*.6} ${-height-5} ${side} ${sideY-2} ${width} ${sideY}C${side} ${height*.9} ${side*.6} ${height+1} 0 ${height+1}C${-side*.6} ${height+1} ${-side} ${height*.9} ${-width} ${sideY}Z`);
      path('opening',`M${-w} ${sideY}Q${-side} ${-opening-1} 0 ${-opening}Q${side} ${-opening-1} ${w} ${sideY}Q${side*.62} ${opening+1} 0 ${opening}Q${-side*.62} ${opening+1} ${-w} ${sideY}Z`);
      nodes.opening.style.display=seal>.9?'none':'';
      nodes.frontalCavity.style.display=seal>.9?'none':'';
      const teeth=-opening+(1-round/14)*(3.6+spread*1.6);
      path('toothFront',`M-23 -20H23V${teeth-3}Q0 ${teeth+2} -23 ${teeth-3}Z`);
      nodes.tipFront.setAttribute('cy',tip<236?1:opening+2.5);
      nodes.tipFront.setAttribute('rx',tip<236?10:14);
    }
    function draw() {
      const p = poseAt(key,t);
      const [x,y,b,f,c,k,root,jaw,round,seal,bite,nose] = p;
      frontView(jaw,round,seal,bite,x);
      const dx=jaw*.16, lip=216-round, chin=jaw*.78;
      const top=151+seal*4+round*.14;
      const gap= (8+jaw*.79-round*.23)*(1-seal);
      const bottom=top+gap-bite*14-seal*3;
      const lower=lip+5+dx+bite*19;
      const lowTooth=157+jaw;
      const velumX=427-nose*41, velumY=109+nose*25;
      path('face',`M245 -3Q249 20 240 35C232 50 221 67 194 87C182 97 182 108 197 111Q211 113 222 111Q232 115 ${lip+4} 135Q${lip+3} 146 ${lip+12} ${top}L${lower+6} ${bottom}Q${lower-8} ${bottom+11} ${228+dx} ${183+chin}C${244+dx} ${201+chin} ${220+dx} ${206+chin} ${234+dx} ${224+chin}C${253+dx} ${249+chin} 316 ${216+chin} 344 ${241+chin}Q355 ${251+chin} 352 295H520V-3Z`);
      path('airway',`M${lip+10} ${top-4}L254 129Q310 91 377 100L391 77L414 77C452 91 414 195 429 287H396L367 210L268 ${184+jaw}L${lower} ${bottom}Z`);
      path('palate',`M222 112C266 111 289 83 336 85Q367 85 ${velumX-3} ${velumY-10}C${velumX+4} ${velumY-5} ${velumX+3} ${velumY+7} ${velumX-6} ${velumY+6}C${velumX-14} ${velumY+6} 383 101 347 100C322 99 304 100 286 109Q270 118 265 126Q261 137 249 136L227 138Z`);
      path('floor',`M${lower+3} ${bottom+4}L${259+dx} ${lowTooth+8}Q345 ${210+jaw} 397 246L394 288L366 288Q362 ${227+chin} 313 ${220+chin}Q251 ${238+chin} ${244+dx} ${209+chin}Z`);
      const firstX=Math.min(x+18,290);
      const bladeX=x+Math.min(17,(306-x)*.4);
      // Monotone Hermite interpolation prevents surface ripples between
      // adjacent tongue targets and avoids overshooting the palate.
      const anchors=[[x+2,y],[bladeX,b],[310,f],[344,c],[371,k]];
      const slope=(a,b)=>(b[1]-a[1])/(b[0]-a[0]);
      const tangent=anchors.map((pt,i)=>{
        if(i===0) return 0;
        if(i===anchors.length-1) return Math.max(0,Math.min(1.2,slope(anchors[i-1],pt)));
        const left=slope(anchors[i-1],pt), right=slope(pt,anchors[i+1]);
        return left*right>0?2*left*right/(left+right):0;
      });
      let surface=`M${x} ${y+6}Q${x-5} ${y} ${x+2} ${y}`;
      for(let i=1;i<anchors.length;i++){
        const [ax,ay]=anchors[i-1], [bx,by]=anchors[i], delta=(bx-ax)/3;
        surface+=`C${ax+delta} ${ay+delta*tangent[i-1]} ${bx-delta} ${by-delta*tangent[i]} ${bx} ${by}`;
      }
      const arc=Math.max(10,root-373);
      surface+=`C${371+arc} ${k+arc*tangent[4]} ${root+6} 188 ${root-2} 210`;
      path('body',surface+`Q${root-6} 222 392 239C374 224 348 ${215+chin} 314 ${208+chin}C279 ${201+chin} ${firstX+4} ${y+20} ${firstX-4} ${y+14}Q${x+3} ${y+10} ${x} ${y+6}Z`);
      path('rim',surface);
      nodes.rim.setAttribute('transform','translate(1 3.6)');
      path('muscle',`M${x+24} ${b+18}Q${x+43} ${b+43} 335 ${198+chin}M349 ${203+chin}Q323 ${f+49} 325 ${f+24}M363 ${205+chin}Q354 ${c+45} 366 ${k+28}`);
      path('upperLip',`M${lip+4} 135Q${lip+12} 131 241 136L238 149C${lip+21} ${top} ${lip-6} ${top+4} ${lip-5} ${top-4}Q${lip-6} 142 ${lip+4} 135Z`);
      path('lowerLip',`M${lower-5} ${bottom+2}C${lower-2} ${bottom-3} 240 ${bottom} ${244+dx} ${lowTooth+4}L${247+dx} ${lowTooth+16}Q${lower-6} ${bottom+24} ${lower-5} ${bottom+2}Z`);
      nodes.lowerTooth.setAttribute('transform',`translate(${dx} ${jaw})`);
      const vib=voiceless.has(key)?0:3+Math.sin(t*172)*2;
      path('cords',`M396 238L${406+vib} 243L396 250M432 237L${425-vib} 243L431 249`);
      const [tx,ty,label]=focus(key,p,t);
      pin('tonguePin',tx,ty);
      pin('lipPin',lower+2,bottom+8);
      path('toTongue',`M${tx} ${ty}L465 135H500`);
      path('toLip',`M${lower+2} ${bottom+8}L166 215H136`);
      nodes.motionLabel.textContent=label;
      const isNasal=nose>.3;
      const isStop=plosives.has(key)||key==='ch'||key==='j';
      const streamY=isNasal?103:bite>.5?150:x<235?153:top+gap*.46;
      const blocked=isStop && t<.63;
      const flowStart=isNasal?220:lip;
      const airPath=isNasal?
        'M416 240Q412 183 412 135T412 94C407 67 304 97 275 99L219 103':
        `M415 240C415 181 423 ${(k+105)/2} 368 ${(k+105)/2}Q343 ${(c+98)/2} 311 ${(f+99)/2}Q285 ${(b+105)/2} 265 ${(y+131)/2}Q254 ${streamY} 239 ${streamY}L${lip} ${streamY}`;
      const lateral=key==='l';
      path('airInside',blocked?'M415 240L413 200':airPath);
      nodes.airInside.style.opacity=(lateral||key==='dh'||key==='th') ? .48 : 1;
      path('airOutside',`M${flowStart} ${streamY}H128`);
      nodes.airOutside.style.display=blocked?'none':'';
      nodes.flowLabel.setAttribute('y',streamY+5);
      nodes.flowLabel.textContent=blocked?(t<.3?'准备':'蓄气'):isNasal?'鼻腔气流':lateral?'两侧气流':'气流';
      nodes.flow.setAttribute('stroke-dashoffset',-t*150);
      update(t,!!frame,speed);
    }
    function tick(ms){
      if(last) t=Math.min(1,t+Math.min(64,ms-last)*speed/2350);
      last=ms;
      frame=t===1?0:requestAnimationFrame(tick);
      draw();
    }
    function pause(){cancelAnimationFrame(frame); frame=0; last=0;}
    function play(){
      pause();
      if(t>=.999) t=0;
      frame=requestAnimationFrame(tick);
      draw();
    }
    return {
      select(id,animate){
        pause();
        key=id.replace(/^(vowel|consonant)-/,'');
        t=animate?0:(plosives.has(key)||['ch','j','w','y'].includes(key)) ? .5 : 1;
        if(animate) play(); else draw();
      },
      pause(){pause(); draw();},
      toggle(){if(frame){pause();draw();} else play();},
      seek(progress){pause();t=progress;draw();},
      speed(){speed=speed===1 ? .5 : 1;draw();}
    };
  };
})();
