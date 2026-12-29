(function app() {
  'use strict';
  const $ = sel=>document.querySelector(sel);
  const $$ = sel=>Array.from(document.querySelectorAll(sel));
  const icons = {
    chart:'M4 10v4m4-9v14m4-16v18m4-14v10m4-7v4',
    ear:'M3 14v-2a9 9 0 0 1 18 0v2M3 13h3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2zm18 0h-3a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1a2 2 0 0 0 2-2z',
    book:'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',
    help:'M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0M9.3 9a2.75 2.75 0 1 1 4 2.5Q12 12 12 14M12 17h.01',
    pointer:'M8 13V5a1.65 1.65 0 0 1 3.3 0v6-2a1.55 1.55 0 0 1 3.1 0v2.5-1a1.55 1.55 0 0 1 3.1 0v1.5a1.65 1.65 0 0 1 3.3 0v3q0 6-6 6h-2q-3 0-5-2l-4-5q-.9-2.5 2-2l2.2 2M3 6H1m3-4 1 1m10 0 1-1',
    arrow:'M4 12h16m-7-7 7 7-7 7', down:'M12 4v16m-7-7 7 7 7-7',
    volume:'M3 9H7L12 5V19L7 15H3ZM16 8q3 4 0 8M19 5q5 7 0 14',
    left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
    maximize:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',close:'M6 6l12 12M18 6 6 18',
    play:'M6.5 4.8Q6.5 3.3 8 4L20 11Q21.5 12 20 13L8 20Q6.5 20.7 6.5 19.2Z',
    pause:'M7 5h3v14H7zM14 5h3v14h-3z',stop:'M5 5h14v14H5Z',
    replay:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
    tongue:'M2 10Q4 5 8 5Q10 5 12 6Q14 5 16 5Q20 5 22 10Q21 12 18 13M6 13Q3 12 2 10M4 10Q12 8 20 10M7 10v5a5 5 0 0 0 10 0v-5M12 10v5',
    lips:'M2 12C5 10 7 5 10 7L12 8L14 7C17 5 19 10 22 12C18 20 6 20 2 12ZM3 12Q8 13 12 12Q16 13 21 12',
    wave:'M2 12h3l3-8 4 16 4-13 3 5h3',
    bulb:'M9 18q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4zm1 3h4m-2-8v5m-2-7 2 2 2-2',
    type:'M3 19 9 4l6 15M5 14h8M16 11q5-2 5 2v6m0-5c-8 0-6 7 0 4',
    zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6M7 10h6m-3-3v6',
    swap:'M3 8h17l-4-4M21 16H4l4 4',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
    copy:'M9 9h11v12H9zM5 16H3V3h12v2',
    external:'M6 18 18 6M7 6h11v11'
  };
  const icon = name=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="${['play','pause','stop'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
  $$('[data-icon]').forEach(node=>node.outerHTML=icon(node.dataset.icon));
  const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const catalog = window.__SOUND_PAIRS_CATALOG__, audio = window.StudioAudio;
  const {words, sounds, soundInventory, contrasts} = catalog;
  const teaching = window.TEACHING;
  const ids = [...soundInventory.vowels,...soundInventory.consonants];
  const modes = ['ipa','dj','kk','modernBritish','modernAmerican'];
  const pairs = catalog.pairs.filter(p=>p.wordIds.every(id=>audio.assets(id).length));
  const first = ids[0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 960px)');
  const marked = text=>esc(text).replace(/\*([^*]+)\*/g,'<em>$1</em>');
  const example = id=>teaching[id].examples[0].replace(/\*/g,'');
  const symbol = (id,mode=state.notation)=>sounds[id]?.notations[mode]||'';
  const phon = (id,mode)=>`<span class="ipa">/${symbol(id,mode)}/</span>`;
  const soundId = val=>ids.includes(val)?val:ids.find(id=>symbol(id,'ipa')===val)||'';
  const keyAt = (pair,word)=>words[word].sound_ids[pair.changedIndex];
  const matches = (pair,a,b)=>pair.wordIds.every(w=>[a,b].includes(keyAt(pair,w)));
  const withSound = id=>pairs.filter(p=>p.wordIds.some(w=>keyAt(p,w)===id));
  const partners = id=>[...new Set(withSound(id).flatMap(p=>p.wordIds.map(w=>keyAt(p,w))).filter(x=>x!==id))];
  const positions = {all:'全部位置',initial:'词首',medial:'词中',final:'词尾'};
  const categories = {all:'全部特征',vowel:'元音',voicing:'清浊',place:'部位',manner:'方式'};
  const viewTitles = {learn:'音标学习',pairs:'词对练习',compare:'音标对照'};
  function fromURL(){
    const q = new URLSearchParams(location.search);
    const contrast = contrasts.find(c=>c.id===q.get('contrast'));
    let a = soundId(q.get('soundA')||q.get('phonemeA')||q.get('a'))||contrast?.sound_ids[0]||'';
    let b = soundId(q.get('soundB')||q.get('phonemeB')||q.get('b'))||contrast?.sound_ids[1]||'';
    if(a===b)b='';
    if(q.get('reverse')==='true') [a,b]=[b,a];
    const page = Object.hasOwn(viewTitles,q.get('view'))?q.get('view'):(q.get('notation')==='compare'?'compare':a&&b?'pairs':'learn');
    const notation = q.get('notation');
    const checked = (key,options)=>Object.hasOwn(options,q.get(key))?q.get(key):'all';
    return {
      page, selected:soundId(q.get('focus'))||a||b||first,
      a,b,slot:q.get('activeSlot')==='B'?'B':q.get('activeSlot')==='A'?'A':a?'B':'A',
      category:checked('category',categories),position:checked('position',positions),search:q.get('search')||'',
      notation:notation==='modernBritish'?'dj':['dj','kk'].includes(notation)?notation:'ipa'
    };
  }
  let state = fromURL();
  let auto = true;
  try {auto = localStorage.getItem('emma-auto')!=='off';} catch {}
  $('#automatic').setAttribute('aria-checked',String(auto));
  $('#automatic').onclick=()=>{
    auto=!auto;
    if(!auto) audio.stop();
    $('#automatic').setAttribute('aria-checked',String(auto));
    try {localStorage.setItem('emma-auto',auto?'on':'off');} catch {}
  };
  function save(push=false){
    const s=state, p=new URLSearchParams({
      soundA:s.page==='learn'&&!s.b?s.selected:s.a, soundB:s.b,
      activeSlot:s.page==='learn'&&!s.b?'B':s.slot, category:s.category,position:s.position,
      search:s.search,reverse:false,notation:s.notation,view:s.page,focus:s.selected
    });
    try {history[push?'pushState':'replaceState'](null,'','?'+p);} catch {}
  }
  function scrollToPart(node){
    node.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
  }
  let notice;
  function notify(msg){
    clearTimeout(notice);
    $('#status').textContent=msg;
    notice=setTimeout(()=>$('#status').textContent='',3800);
  }
  const modal=$('#modal');
  function dialog(title,html,kind=''){
    modal.className=kind;
    $('#modal-title').textContent=title;
    $('#content').innerHTML=html;
    modal.showModal();
    modal.scrollTop=0;
  }
  $('#close').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{
    const b=modal.getBoundingClientRect();
    if(e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close();
  });
  modal.onclose=()=>{
    if(modal.className==='cinema'){
      $('#stage-slot').append($('#stage'));
      $('#stage-slot').style.minHeight='';
      $('#model').scrollLeft=0;
      $('#expand').focus({preventScroll:true});
    }
    $('#content').replaceChildren();
  };
  document.addEventListener('studio-audio-error',({detail})=>notify(detail));
  document.addEventListener('studio-audio',({detail})=>{
    $$('[data-sound],[data-play],[data-word]').forEach(el=>{
      const isPlaying=detail && (detail.type==='word'?el.dataset.word===detail.id:(el.dataset.sound||el.dataset.play)===detail.id);
      el.classList.toggle('playing',!!isPlaying);
      el.setAttribute('aria-busy',String(!!isPlaying));
      if(el.classList.contains('speaker')||el.hasAttribute('data-word')) el.innerHTML=icon(isPlaying?'stop':'volume');
    });
  });
  function listen(id){
    const current=audio.current();
    if(current?.type==='sound'&&current.id===id) audio.stop();
    else audio.playSound(id);
  }

  const slides=['vowel-price','vowel-mouth','vowel-face','vowel-goat'];
  const stops=['p','b','k','g','t','d','ch','j'].map(k=>'consonant-'+k);
  let lastState;
  const tract=window.createTract($('#model'),(t,playing,speed)=>{
    const control=$('#animate');
    if(playing!==lastState){
      const name=playing?'暂停动画':'播放动画';
      control.innerHTML=icon(playing?'pause':'play');
      control.setAttribute('aria-label',name);
      control.title=name;
      lastState=playing;
    }
    $('#timeline').value=Math.round(t*1000);
    $('#timeline').style.setProperty('--p',t*100+'%');
    $('#timeline').setAttribute('aria-valuetext',Math.round(t*100)+'%');
    const id=state.selected;
    const phase=t<.28?'准备':slides.includes(id)?(t<.46?'起音':t<.91?'滑动':'收音'):stops.includes(id)?(t<.6?'闭塞':'释放'):'发音';
    if($('#phase').textContent!==phase) $('#phase').textContent=phase;
    if($('#speed').textContent!==speed+'×')$('#speed').textContent=speed+'×';
  });
  $('#animate').onclick=()=>tract.toggle();
  $('#target').onclick=()=>tract.seek(.38);
  $('#replay').onclick=()=>tract.select(state.selected,true);
  $('#timeline').oninput=e=>tract.seek(+e.target.value/1000);
  $('#speed').onclick=()=>tract.speed();
  $('#expand').onclick=()=>{
    if(modal.open){modal.close();return;}
    $('#stage-slot').style.minHeight=$('#stage-slot').getBoundingClientRect().height+'px';
    dialog(`/${symbol(state.selected)}/　${sounds[state.selected].name}`,'','cinema');
    $('#content').append($('#stage'));
    const viewport=$('#model');
    viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2;
    const note=document.createElement('p');
    note.textContent=(viewport.scrollWidth>viewport.clientWidth?'左右滑动查看图中标注。':'')+teaching[state.selected].tongue+'。'+teaching[state.selected].lips+'。';
    $('#content').append(note);
  };

  const pairCounts=Object.fromEntries(ids.map(id=>[id,withSound(id).length]));
  function board(){
    const lesson=state.page==='learn';
    for(const group of ['vowels','consonants']){
      const pane=$('#'+group);
      if(!pane.childElementCount){
        pane.innerHTML=soundInventory[group].map(id=>`<button data-sound="${id}" class="key"><span class="ipa"></span><small lang="en">${example(id)}</small></button>`).join('');
      }
      for(const key of pane.children){
        const id=key.dataset.sound;
        const slot=lesson?'':state.a===id?'A':state.b===id?'B':'';
        const active=lesson?state.selected===id:!!slot;
        const n=pairCounts[id];
        key.dataset.choice=slot;
        key.firstElementChild.textContent=symbol(id);
        key.setAttribute('aria-pressed',String(active));
        const label=`/${symbol(id)}/，${example(id)}，${sounds[id].name}，${n} 组词对`;
        key.setAttribute('aria-label',label);
        key.title=label;
      }
    }
    $$('[data-notation]').forEach(el=>el.setAttribute('aria-pressed',String(state.notation===el.dataset.notation)));
    $('#board-note span').textContent=!lesson?`点击音标设置 ${state.slot} 音，选择两个不同的音进行对比`:state.notation==='dj'?'DJ 显示教材常见写法，录音与口形仍按美音示范':'点击音标，查看舌位动画和发音要点';
  }
  function lesson(animate){
    const id=state.selected, data=teaching[id];
    $('#symbol').innerHTML=`<span>/</span>${symbol(id)}<span>/</span>`;
    $('#listen').dataset.play=id;
    $('#sound-name').textContent=sounds[id].name;
    $('#examples').innerHTML=data.examples.map(e=>`<span>${marked(e)}</span>`).join('<b>·</b>');
    for(const k of ['tongue','lips','voice','tip'])$('#'+k).textContent=data[k];
    const partner=partners(id)[0];
    const p=partner&&pairs.find(p=>matches(p,id,partner));
    $('#suggestion').innerHTML=p?ordered(p,id).map(w=>`${w} ${phon(keyAt(p,w),'ipa')}`).join(' <span>与</span> '):`用 sheep 和 ship 练习辨音`;
    const cue=$('#target');
    const stop=stops.includes(id);
    cue.hidden=!stop && !/^consonant-(w|y)$/.test(id) && !slides.includes(id);
    cue.textContent=stop?'看闭塞':'看起音';
    tract.select(id,animate&&!reduced.matches);
    printPanel();
  }
  function pick(id,fromGrid=false){
    audio.stop();
    state.selected=id;
    if(state.page==='pairs'){
      const other=state.slot==='A'?state.b:state.a;
      if(other===id) {
        notify('这个音已选中。点击 A 或 B 可以切换要替换的音。');
      } else {
        state[state.slot.toLowerCase()]=id;
        state.slot=state.slot==='A'?'B':'A';
        clearFilters();
        board();
        practice();
        if(state.a&&state.b&&mobile.matches)scrollToPart($('#practice'));
      }
    } else {
      board();
      lesson(true);
      if(fromGrid&&mobile.matches)scrollToPart($('#lesson'));
    }
    save();
    if(auto)audio.playSound(id);
  }
  $('#board').onclick=e=>{
    const sound=e.target.closest('[data-sound]')?.dataset.sound;
    const mode=e.target.closest('[data-notation]')?.dataset.notation;
    if(sound)pick(sound,true);
    if(mode){state.notation=mode; render(); save();}
  };
  $('#choose-again').onclick=()=>scrollToPart($('#board'));
  $('#jump-print').onclick=()=>scrollToPart($('#print'));
  $('#prev').onclick=()=>pick(ids[(ids.indexOf(state.selected)+ids.length-1)%ids.length]);
  $('#next').onclick=()=>pick(ids[(ids.indexOf(state.selected)+1)%ids.length]);
  $('#listen').onclick=()=>listen(state.selected);

  const styles=[
    ['Text','衬线体','Gentium Plus'],['Book','书刊体','Charis SIL'],['School','教材体','Andika'],
    ['Sans','无衬线体','Noto Sans'],['Mono','等宽体','Noto Sans Mono'],['Italic','斜体','Noto Serif Italic']
  ];
  const extra={
    fleece:['iː','i:'],goose:['uː','u:'],thought:['ɔː','ɔ:'],lot:['ɑː','ɑ:'],
    nurse:['ɝː','ɜr','ɜːr'],'r-colored-schwa':['ər','ə(r)'],
    ch:['t͡ʃ','t͜ʃ','ʧ'],j:['d͡ʒ','d͜ʒ','ʤ'],price:['ai'],mouth:['au']
  };
  const longForm={fleece:'iː',goose:'uː',thought:'ɔː',lot:'ɑː'};
  let specimen, variants;
  function printPanel(){
    const id=state.selected, key=id.replace(/^(vowel|consonant)-/,'');
    variants=[...new Set([symbol(id),...modes.map(mode=>symbol(id,mode)),...extra[key]||[]])];
    specimen=longForm[key]||symbol(id);
    $('#spelling').textContent=teaching[id].spelling;
    $('#variants').innerHTML=variants.length>1?variants.map((v,i)=>`<button class="ipa" data-variant="${i}" title="用六种字体查看 ${v}">${v}</button>`).join(''):'';
    $('#forms').innerHTML=modes.map((m,i)=>`<span>${['美式 IPA','教材 DJ','KK','常见英式','常见美式'][i]} ${phon(id,m)}</span>`).join('');
    drawFonts();
  }
  function fontChoice(font){
    return `<span class="sample" style="font-family:'Studio ${font}';--length:${Math.max(2,Array.from(specimen).length)}">${specimen}</span>`;
  }
  function drawFonts(){
    $$('[data-variant]').forEach(el=>el.setAttribute('aria-pressed',String(specimen===variants[el.dataset.variant])));
    $('#fonts').innerHTML=styles.map(([font,label,origin],idx)=>`<button data-font="${idx}" title="放大查看 ${origin}">${fontChoice(font)}<small>${label}</small><span lang="en">${origin}</span></button>`).join('');
  }
  function magnify(index=0){
    const [font,label,origin]=styles[index];
    const colon=variants.some(v=>v.endsWith(':'));
    const vowel=variants.find(v=>v.endsWith(':'))?.slice(0,-1);
    const info=colon?`<div class="lengths">${[[vowel+'ː','IPA 长音号','ː　U+02D0'],[vowel+':','普通冒号排法',':　U+003A'],[vowel+'ˑ','半长号，时长不同','ˑ　U+02D1']].map(([char,desc,code])=>`<div><strong style="font-family:'Studio ${font}'">${char}</strong>${desc}<small>${code}</small></div>`).join('')}</div><p>正式标注长音用 <b>ː</b>，它和普通冒号 <b>:</b> 是两个不同的字符。只有一个小三角的 <b>ˑ</b> 表示半长。</p>`:'';
    const body=`<div class="type-choice">${styles.map(([,label],i)=>`<button aria-pressed="${i===index}" data-font="${i}">${label}</button>`).join('')}</div>
      <div class="enlarged">${fontChoice(font)}<span>${label} · ${origin}</span></div>
      <div class="type-choice">${variants.map((v,i)=>`<button data-variant="${i}" class="ipa" aria-pressed="${v===specimen}">${v}</button>`).join('')}</div>
      <p>${esc(teaching[state.selected].spelling)}</p>${info}
      <button class="link" id="copy-symbol">${icon('copy')}复制符号 ${specimen}</button>`;
    if(!modal.open) dialog('放大辨认',body,'typography');
    else $('#content').innerHTML=body;
    $('#content').dataset.fontIndex=index;
    $('#copy-symbol').onclick=()=>copy(specimen,'已复制 '+specimen);
  }
  $('#magnify').onclick=()=>magnify();
  function switchType(e){
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.hasAttribute('data-font'))magnify(+btn.dataset.font);
    if(btn.hasAttribute('data-variant')){
      specimen=variants[+btn.dataset.variant];
      drawFonts();
      if(modal.open)magnify(+$('#content').dataset.fontIndex);
    }
  }
  $('#print').addEventListener('click',switchType);
  $('#content').addEventListener('click',switchType);
  function table(kind='all'){
    $$('[data-kind]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.kind===kind)));
    $('#rows').innerHTML=ids.filter(id=>kind==='all'||sounds[id].category===kind).map(id=>`<tr><th scope="row"><button data-play="${id}">${icon('volume')}${example(id)}</button></th>${modes.map(mode=>`<td class="${symbol(id,mode)!==symbol(id,'ipa')?'diff':''}">${phon(id,mode)}</td>`).join('')}<td><button data-learn="${id}" class="link">查看${icon('right')}</button></td></tr>`).join('');
  }
  $$('[data-kind]').forEach(el=>el.onclick=()=>table(el.dataset.kind));
  const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  function about(guide){
    dialog(guide?'使用帮助':'真人录音与资料来源',`${guide?`<h3>听一个音</h3><p>点音标听美式真人示范。拖动动画进度条可以停在任意舌位，点 1× 切换半速。粉色表示舌头，蓝色虚线表示气流方向。动画为放慢的侧面示意，左下角是正面唇形，实际发音时长以录音为准。</p>
    <h3>读懂不同写法</h3><p>切换 IPA、DJ 和 KK 可以看同一例词常见的标音，声音始终示范美音。/ / 标音位，[ ] 记录更具体的发音。这里的 DJ 采用常见英式教材写法，KK 采用美式写法。口音和版本可能不同，请结合例词与书前说明。</p>
    <h3>练一组词对</h3><p>在词对练习中点 A 或 B，再从音标表中选一个音。可以单听，也可以顺序连播。搜索和位置筛选只作用于当前词对。</p>`:''}
    <h3>音素与单词录音</h3>
    <p>40 个音素来自 ${link('https://soundsamerican.net/','Sounds American')} 的 General American 音标图，按原始音频的时间段播放，未剪辑。${link('https://creativecommons.org/licenses/by-nc-nd/4.0/','CC BY-NC-ND 4.0')}，仅限非商业使用。${link('https://soundsamerican.net/article/terms_of_use','使用条款')}</p>
    <p>${pairs.length} 组词对使用 Wikimedia Commons 的真人美音。点击每个词下方的「来源」可看到作者和许可。录音需要联网，尚未逐条人工听审。</p>
    <h3>标音与发音参考</h3><p>${link('https://www.internationalphoneticassociation.org/content/ipa-chart','国际音标表')} · ${link('https://dictionary.cambridge.org/help/phonetics.html','剑桥词典')} · ${link('https://iastate.pressbooks.pub/teachingpronunciation/chapter/chapter-3-vowels/','元音')} · ${link('https://iastate.pressbooks.pub/teachingpronunciation/chapter/4-consonants/','辅音')} · ${link('https://doi.org/10.6519/TJL.2014.12(1).2','DJ 与 KK')}。</p>
    <p>透视图为教学示意，只选取一种常见动作。不同说话人的实际舌位会有差别，尤其是美式 r 音。本站保留原有 40 个常用音素。</p>
    <h3>字体</h3><p>本地字体子集取自 ${styles.map(s=>s[2]).join('、')}，采用 ${link('https://openfontlicense.org/','SIL OFL 1.1')} 许可。</p>`);
  }
  $('#help').onclick=()=>about(true);
  $('#about').onclick=()=>about(false);
  async function copy(text,done){
    try{ await navigator.clipboard.writeText(text); }
    catch{
      const area=document.createElement('textarea');
      area.value=text;
      (modal.open?modal:document.body).append(area);
      area.select();
      const ok=document.execCommand('copy'); area.remove();
      if(!ok){notify('浏览器未允许复制，请手动选择文字'); return;}
    }
    if(modal.open)$('#copy-symbol').textContent=done;
    else notify(done);
  }
  let visible=[];
  function ordered(pair,firstSound=state.a){
    const list=pair.wordIds;
    return keyAt(pair,list[0])===firstSound?list:list.slice().reverse();
  }
  function transcription(id,changedIndex){
    const w=words[id];
    return '/'+w.sound_ids.map((k,i)=>{
      const sym=symbol(k,'ipa');
      return (i===w.stressIndex?'ˈ':'')+(i===changedIndex?`<mark>${sym}</mark>`:sym);
    }).join('')+'/';
  }
  function source(id){
    const a=audio.assets(id)[0];
    dialog(`${words[id].text} ${transcription(id)} · 录音来源`,`<p>${esc(words[id].meaning)}</p><h3>作者与口音</h3><p>${esc(a.speaker)} · ${esc(a.accent)}</p>
    <h3>原始文件与许可</h3><p>${link(a.sourcePage,a.source)}　${link(a.licenseUrl,a.license)}</p>
    <p>直接播放原始录音，未作修改。许可信息核对于 ${esc(a.checkedAt)}，逐条听感审核待完成。</p>`);
  }
  function chips(a){
    return (partners(a).length?partners(a).map(b=>[a,b]):[['vowel-fleece','vowel-kit'],['consonant-l','consonant-r'],['consonant-s','consonant-sh']])
      .map(([a,b])=>`<button data-quick="${a},${b}">${phon(a)} ↔ ${phon(b)}</button>`).join('');
  }
  function wordCard(id,p){
    const w=words[id];
    return `<div class="word"><div class="row"><h3>${esc(w.text)}</h3><button class="icon" data-word="${id}" aria-label="播放 ${esc(w.text)}">${icon('volume')}</button></div>
    <div class="ipa">${transcription(id,p.changedIndex)}</div><span>${esc(w.meaning)}</span> <button class="source" data-source="${id}">来源${icon('external')}</button></div>`;
  }
  function results(){
    const s=state, ready=s.a&&s.b;
    const list=ready?pairs.filter(p=>matches(p,s.a,s.b)):[];
    visible=list.filter(p=>(s.position==='all'||s.position===p.position)&&
      (s.category==='all'||contrasts.find(c=>c.id===p.contrastId)?.category===s.category)&&
      p.wordIds.some(w=>(w+' '+words[w].meaning).toLowerCase().includes(s.search.trim().toLowerCase())));
    $('#count').textContent=`${visible.length} 组词对 · 真人美音 IPA`;
    $('#copy').disabled=!visible.length;
    $('#cards').innerHTML=visible.map((p,n)=>{
      const ids=ordered(p);
      return `<article class="pair"><div class="row spread"><span>${String(n+1).padStart(2,'0')}　${positions[p.position]}</span>
      <button data-sequence="${ids.join(',')}" class="link">${icon('play')}A → B 连播</button></div><div class="pair-words">${ids.map(id=>wordCard(id,p)).join('')}</div></article>`;
    }).join('');
    $('#empty').hidden=!!visible.length;
    $('#empty strong').textContent=!ready?'可以从这些组合开始':list.length?'当前筛选没有结果':'这两个音暂无录音齐全的词对，试试以下组合';
    $('.chips').innerHTML=list.length?'<button data-reset>清除筛选</button>':chips(s.a||s.b);
  }
  function practice(){
    const {a,b,slot}=state;
    const ready=a&&b;
    for(const [name,id] of [['A',a],['B',b]]){
      const el=$(`[data-slot="${name}"]`);
      el.setAttribute('aria-pressed',String(name===slot));
      el.innerHTML=`<b>${name}</b>${id?phon(id):'<small>选择音标</small>'}${id?icon('volume'):''}`;
    }
    $('#swap').disabled=!ready;
    const c=contrasts.find(c=>c.sound_ids.includes(a)&&c.sound_ids.includes(b));
    $('#hint').textContent=ready?(c?.hint||'点击 A 或 B，再从音标表选一个音进行替换。'):`请在音标表中选择 ${slot} 音。`;
    $('#duo').hidden=!ready;
    $('#compare-points').innerHTML=ready?[a,b].map(id=>`<div><button class="link" data-learn="${id}">${phon(id)}查看透视图 ${icon('right')}</button>${['tongue','lips','voice'].map(k=>`<p>${esc(teaching[id][k])}</p>`).join('')}</div>`).join(''):'';
    for(const id of ['search','category','position'])$('#'+id).value=state[id];
    results();
  }
  function clearFilters(){Object.assign(state,{search:'',category:'all',position:'all'});}
  function updatePractice(){
    audio.stop(); board(); practice(); save();
  }
  $('#practice').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    const {word,source:id,sequence,slot,quick}=btn.dataset;
    if(slot){
      state.slot=slot;
      const val=state[slot.toLowerCase()];
      updatePractice();
      if(val&&auto)audio.playSound(val);
      if(mobile.matches)scrollToPart($('#board'));
    }
    if(word){
      if(audio.current()?.type==='word'&&audio.current().id===word) audio.stop();
      else audio.playWords([word]);
    }
    if(sequence)audio.playWords(sequence.split(','));
    if(id)source(id);
    if(quick){[state.a,state.b]=quick.split(',');state.slot='A';clearFilters();updatePractice();}
    if(btn.hasAttribute('data-reset')||btn.id==='reset'){clearFilters();updatePractice();}
  };
  $('#swap').onclick=()=>{[state.a,state.b]=[state.b,state.a];updatePractice();};
  $('#clear-pair').onclick=()=>{
    Object.assign(state,{a:'',b:'',slot:'A'});clearFilters();updatePractice();
    if(mobile.matches)scrollToPart($('#board'));
  };
  $('#copy').onclick=()=>copy(visible.map(p=>ordered(p).map(w=>`${w} ${transcription(w)}`).join(' ↔ ')).join('\n'),`已复制 ${visible.length} 组词对`);
  for(const id of ['search','category','position'])$('#'+id).oninput=e=>{
    audio.stop();state[id]=e.target.value;results();save();
  };
  function render(){
    audio.stop();
    const active=state.page;
    document.title=`${viewTitles[active]} · Emma’s Minimal Pairs Studio`;
    $$('[data-page]').forEach(btn=>{
      if(btn.dataset.page===active)btn.setAttribute('aria-current','page');
      else btn.removeAttribute('aria-current');
    });
    document.body.dataset.view=active;
    $('#workspace').hidden=active==='compare';
    $('#lesson').hidden=$('#launch').hidden=$('#print').hidden=active!=='learn';
    $('#practice').hidden=active!=='pairs';
    $('#comparison').hidden=active!=='compare';
    if(active!=='learn')tract.pause();
    if(active==='compare'){table();return;}
    board();
    if(active==='learn')lesson(false);
    else practice();
  }
  function go(page,fromLesson=false){
    if(page==='pairs'&&(fromLesson||!state.a||!state.b)){
      const a=state.selected, b=partners(a)[0];
      state.a=b?a:first;
      state.b=b||ids[1];
      state.slot='A';clearFilters();
    }
    state.page=page;save(true);render();
    if(mobile.matches&&page==='pairs'&&state.a&&state.b)scrollToPart($('#practice'));
    else window.scrollTo(0,0);
  }
  $('#launch').onclick=()=>go('pairs',true);
  $$('[data-page]').forEach(el=>el.onclick=()=>{if(state.page!==el.dataset.page)go(el.dataset.page);});
  document.addEventListener('click',e=>{
    const id=e.target.closest('[data-learn]')?.dataset.learn;
    if(id){
      state.selected=id;
      go('learn');
      if(mobile.matches)scrollToPart($('#lesson'));
    }
    const play=e.target.closest('#rows [data-play]');
    if(play)listen(play.dataset.play);
  });
  window.onpopstate=()=>{if(modal.open)modal.close();state=fromURL();render();};
  render();
  if(mobile.matches && location.hash!=='#about'){
    const linkedLesson=state.page==='learn'&&(state.a||state.b||new URLSearchParams(location.search).has('focus'));
    if(linkedLesson||state.page==='pairs'&&state.a&&state.b){
      requestAnimationFrame(()=>$(linkedLesson?'#lesson':'#practice').scrollIntoView({block:'start'}));
    }
  }
  if(location.hash==='#about')about(false);
})();
