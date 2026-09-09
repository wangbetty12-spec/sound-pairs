(async function(){
const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

const positionLabels = {all:'全部位置', initial:'词首', medial:'词中', final:'词尾'};
const categoryLabels = {all:'全部特征', vowel:'元音音质', voicing:'清浊', place:'部位', manner:'方式'};
const fallbackInventory = {consonants:['p','b','t','d','k','ɡ','tʃ','dʒ','f','v','θ','ð','s','z','ʃ','ʒ','h','m','n','ŋ','l','ɹ','w','j'], vowels:['i','ɪ','eɪ','ɛ','æ','aɪ','aʊ','oʊ','ɑ','ɔ','ʊ','u','ʌ','ə','ɝ','ɚ']};

let catalog;
let audioMap;
let phonemeGuideData;
let phonemeGuide = {};
let phonemeAudioDefaults = {};
let visible = [];
let currentAudio = null;
let token = 0;
let noticeTimer;
let cancelPending;

const state = {phonemeA:'', phonemeB:'', activeSlot:'A', category:'all', position:'all', search:'', reverse:false};

function notify(message) {
  clearTimeout(noticeTimer);
  $('#status').textContent = message;
  noticeTimer = setTimeout(() => $('#status').textContent = '', 4500);
}

function stop() {
  token += 1;
  if (cancelPending) { cancelPending(); cancelPending = null; }
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  document.querySelectorAll('.play').forEach((button) => {
    button.textContent = '▶';
    button.removeAttribute('aria-busy');
  });
  document.querySelectorAll('.phoneme-btn').forEach((button) => {
    button.classList.remove('is-playing');
    button.removeAttribute('aria-busy');
  });
  document.querySelectorAll('.guide-play').forEach((button) => {
    button.classList.remove('is-playing');
    button.removeAttribute('aria-busy');
  });
}

function assets(word) {
  const asset = audioMap?.[word];
  return asset ? [asset, ...(asset.alternatives || [])].filter((item) => item.status === 'licensed' && item.kind === 'human' && item.accent === 'en-US' && item.url && item.licenseUrl && item.speaker) : [];
}

function phonemeAssets(symbol) {
  const guide = phonemeGuide?.[symbol];
  const sampleFile = guide?.sampleFile || guide?.audioFile || (guide?.sampleUrl ? 'Sounds American phonemes.mp3' : null);
  if (!sampleFile) return [];
  const file = sampleFile.replace(/ /g, '_');
  const encodedFile = encodeURIComponent(file);
  const source = guide.source || phonemeAudioDefaults.source || 'Wikimedia Commons';
  const license = guide.license || phonemeAudioDefaults.license || 'CC BY-SA 3.0';
  const licenseUrl = guide.licenseUrl || phonemeAudioDefaults.licenseUrl || 'https://creativecommons.org/licenses/by-sa/3.0/';
  const isSprite = Boolean(guide.sampleUrl);
  return [{
    status:'licensed',
    kind:isSprite ? 'human-phoneme-sprite' : guide.sampleType === 'word-context' ? 'human-phoneme-context' : 'human-phoneme',
    accent:guide.accent || phonemeAudioDefaults.accent || 'phonetic reference',
    speaker:guide.speaker || phonemeAudioDefaults.speaker || 'Wikimedia Commons contributor',
    source,
    sourcePage:guide.sampleSourcePage || `https://commons.wikimedia.org/wiki/File:${encodedFile}`,
    url:guide.sampleUrl || `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodedFile}`,
    license,
    licenseUrl,
    changes:guide.changes || phonemeAudioDefaults.changes || 'None; original recording',
    sampleNote:guide.sampleNote || '',
    sampleWord:guide.sampleWord || '',
    samplePosition:guide.samplePosition || '',
    offset:Number.isFinite(guide.sampleStart) ? guide.sampleStart : null,
    clipDuration:Number.isFinite(guide.sampleDuration) ? guide.sampleDuration : null,
    checkedAt:phonemeAudioDefaults.checkedAt || '2026-09-09',
  }];
}

function phonemeChoices(symbol) {
  const direct = phonemeAssets(symbol);
  if (direct.length) return {choices:direct, exampleWord:null};
  const exampleWord = phonemeGuide?.[symbol]?.exampleWord;
  return {choices:exampleWord ? assets(exampleWord) : [], exampleWord};
}

function isReady(pair) { return pair.wordIds.every((word) => assets(word).length > 0); }

function pairDiff(pair) {
  const [left, right] = pair.wordIds.map((id) => catalog.words[id].phonemes);
  if (left.length !== right.length) return null;
  const differences = [];
  left.forEach((phoneme, index) => { if (phoneme !== right[index]) differences.push(index); });
  return differences.length === 1 ? {index:differences[0], left:left[differences[0]], right:right[differences[0]]} : null;
}

function selectedPair(pair) {
  if (!state.phonemeA || !state.phonemeB || state.phonemeA === state.phonemeB) return false;
  const diff = pairDiff(pair);
  if (!diff) return false;
  return new Set([diff.left, diff.right]).size === 2 && new Set([diff.left, diff.right]).has(state.phonemeA) && new Set([diff.left, diff.right]).has(state.phonemeB);
}

function pairCategory(pair) {
  const contrast = catalog.contrasts.find((item) => item.id === pair.contrastId);
  return contrast?.category || 'all';
}

function countForPhoneme(phoneme) {
  return catalog.pairs.filter((pair) => {
    const diff = pairDiff(pair);
    return diff && isReady(pair) && (diff.left === phoneme || diff.right === phoneme);
  }).length;
}

function renderPicker() {
  const inventory = catalog.phonemes || fallbackInventory;
  for (const [id, list] of [['consonants', inventory.consonants], ['vowels', inventory.vowels]]) {
    const container = $(`#${id}`);
    container.innerHTML = list.map((phoneme) => {
      const selectedA = state.phonemeA === phoneme;
      const selectedB = state.phonemeB === phoneme;
      const selected = selectedA || selectedB;
      const classes = ['phoneme-btn'];
      if (!countForPhoneme(phoneme)) classes.push('unavailable');
      if (selectedA) classes.push('slot-a');
      if (selectedB) classes.push('slot-b');
      const label = `${phoneme}${selectedA ? '，音素 A' : ''}${selectedB ? '，音素 B' : ''}，${countForPhoneme(phoneme)} 组词对`;
      return `<button class="${classes.join(' ')}" data-phoneme="${esc(phoneme)}" aria-pressed="${selected}" aria-label="点击选择并播放 /${esc(phoneme)}/；${esc(label)}" title="点击选择并播放 /${esc(phoneme)}/"><span>${esc(phoneme)}</span><small class="phoneme-count">${countForPhoneme(phoneme)}</small><em class="phoneme-play" aria-hidden="true">▶</em></button>`;
    }).join('');
  }
  for (const [id, phoneme, slot] of [['slot-a',state.phonemeA,'A'],['slot-b',state.phonemeB,'B']]) {
    const button = $(`#${id}`);
    button.classList.toggle('active', state.activeSlot === slot);
    button.setAttribute('aria-pressed', String(state.activeSlot === slot));
    button.querySelector('strong').textContent = phoneme || '—';
  }
}

function hintForSelection() {
  if (!state.phonemeA || !state.phonemeB) return '从上方音标图中选择音素 A 和音素 B。';
  const contrast = catalog.contrasts.find((item) => new Set(item.phonemes).size === 2 && item.phonemes.includes(state.phonemeA) && item.phonemes.includes(state.phonemeB));
  return contrast?.hint || '词库会按这两个音素的实际位置寻找只差一个音的词对。';
}

function guideCard(symbol, slot) {
  const guide = phonemeGuide[symbol] || {};
  const choice = phonemeChoices(symbol);
  const hasAudio = choice.choices.length > 0;
  const contextSample = choice.choices[0]?.kind === 'human-phoneme-context';
  const spriteSample = choice.choices[0]?.kind === 'human-phoneme-sprite';
  const contextWord = choice.choices[0]?.sampleWord || guide.sampleWord;
  const audioLabel = choice.exampleWord
    ? `播放示例词 ${choice.exampleWord}`
    : spriteSample
      ? '播放真人音素样本'
    : contextSample && contextWord
      ? `播放真人 ${contextWord} 样本`
      : '播放音素样本';
  const sourceNote = choice.exampleWord
    ? `暂无合适的孤立音素样本，使用真人示例词 “${choice.exampleWord}” 播放。`
    : hasAudio
      ? `${choice.choices[0].sampleNote || '孤立音素样本'} · ${choice.choices[0].source || phonemeAudioDefaults.source || 'Wikimedia Commons'} · ${choice.choices[0].license || phonemeAudioDefaults.license || 'CC BY-SA 3.0'}`
      : '暂未找到可播放的真人音频。';
  const sourceLink = hasAudio && choice.choices[0].sourcePage
    ? ` <a href="${esc(choice.choices[0].sourcePage)}" target="_blank" rel="noopener">查看来源 ↗</a>${spriteSample ? ' <a href="https://soundsamerican.net/article/terms_of_use" target="_blank" rel="noopener">许可条款 ↗</a>' : ''}`
    : '';
  const speakerNote = hasAudio && choice.choices[0].speaker ? ` · ${choice.choices[0].speaker}` : '';
  return `<article class="guide-card"><div class="guide-top"><div><span class="guide-slot">${esc(slot)}</span><h3>/${esc(symbol)}/</h3><p class="guide-name">${esc(guide.name || '发音说明')}</p></div><button class="guide-play" data-guide-phoneme="${esc(symbol)}" ${hasAudio ? '' : 'disabled'} aria-label="${esc(audioLabel)}">▶ ${esc(audioLabel)}</button></div><p class="guide-summary">${esc(guide.summary || '')}</p><dl class="guide-facts"><dt>舌位</dt><dd>${esc(guide.tongue || '保持自然放松')}</dd><dt>嘴形</dt><dd>${esc(guide.lips || '保持自然')}</dd><dt>开口</dt><dd>${esc(guide.jaw || '中等开口')}</dd><dt>部位</dt><dd>${esc(guide.place || '口腔')}</dd><dt>声带</dt><dd>${esc(guide.voice || '根据音素调整')}</dd><dt>方式</dt><dd>${esc(guide.manner || '气流连续')}</dd></dl><p class="guide-source-note">${esc(sourceNote + speakerNote)}${sourceLink}</p></article>`;
}

function renderArticulation(hasSelection) {
  const panel = $('#articulation');
  if (!panel) return;
  if (!hasSelection) {
    panel.hidden = true;
    panel.open = false;
    return;
  }
  panel.hidden = false;
  const symbols = state.reverse ? [state.phonemeB, state.phonemeA] : [state.phonemeA, state.phonemeB];
  $('#articulation-content').innerHTML = `<p class="guide-intro">把注意力放在舌位、唇形和声带的变化上；详情里的 ▶ 也可以单独播放这个音。</p><div class="guide-grid">${guideCard(symbols[0], '音素 A') }<div class="guide-bridge" aria-hidden="true"><b>↔</b><small>听出动作差异</small></div>${guideCard(symbols[1], '音素 B')}</div>`;
}

function save() {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(state)) params.set(key, String(value));
  history.replaceState(null, '', `?${params}`);
}

function highlightedIpa(word, pair) {
  const diff = pairDiff(pair);
  return word.phonemes.map((phoneme, index) => `${index === word.stressIndex ? 'ˈ' : ''}${diff && index === diff.index ? `<mark>${esc(phoneme)}</mark>` : esc(phoneme)}`).join('');
}

function render() {
  stop();
  save();
  renderPicker();
  const hasSelection = state.phonemeA && state.phonemeB && state.phonemeA !== state.phonemeB;
  const footerStats = $('#footer-stats');
  if (footerStats) footerStats.textContent = `${catalog.pairs.filter(isReady).length} 组真人录音词对 · ${Object.values(catalog.phonemes || {}).flat().length} 个可选音素`;
  $('#practice').hidden = !hasSelection;
  renderArticulation(hasSelection);
  $('#contrast-title').textContent = hasSelection ? (state.reverse ? `/${state.phonemeB}/ ↔ /${state.phonemeA}/` : `/${state.phonemeA}/ ↔ /${state.phonemeB}/`) : state.phonemeA ? `/${state.phonemeA}/ ↔ 选择第二个音` : '先选择两个音素';
  $('#hint').textContent = hintForSelection();
  visible = hasSelection ? catalog.pairs.filter((pair) => {
    const matchesCategory = state.category === 'all' || pairCategory(pair) === state.category;
    const matchesPosition = state.position === 'all' || pair.position === state.position;
    const matchesSearch = pair.wordIds.some((word) => `${word} ${catalog.words[word].meaning}`.toLowerCase().includes(state.search.trim().toLowerCase()));
    return selectedPair(pair) && isReady(pair) && matchesCategory && matchesPosition && matchesSearch;
  }) : [];
  $('#count').textContent = hasSelection ? `${visible.length} 组词对 · 全部为真人美音` : '等待选择两个音素';
  $('#cards').innerHTML = visible.map((pair, index) => {
    const ids = state.reverse ? [...pair.wordIds].reverse() : pair.wordIds;
    const category = pairCategory(pair);
    return `<article class="pair"><div class="pair-top"><span>${String(index + 1).padStart(2,'0')}　${positionLabels[pair.position]} · ${categoryLabels[category]}</span><button data-sequence="${esc(pair.id)}" ${isReady(pair) ? '' : 'disabled'} aria-label="连播 ${esc(ids.join(' 然后 '))}">▶ A → B 连播</button></div><div class="pair-words">${ids.map((id) => {
      const word = catalog.words[id];
      const asset = assets(id)[0];
      return `<div class="word"><div class="word-main"><div><h3>${esc(word.text)}</h3><div class="ipa">/${highlightedIpa(word, pair)}/</div></div><button class="play" data-word="${esc(id)}" ${asset ? '' : 'disabled'} aria-label="播放 ${esc(id)} 真人美音">▶</button></div><div class="meaning">${esc(word.meaning)}</div><span class="badge ${asset ? '' : 'missing'}">${asset ? '真人 · US' : '待补录'}</span><button class="source" data-source="${esc(id)}">${asset ? '来源与许可 ↗' : '查看缺口 ↗'}</button></div>`;
    }).join('')}</div></article>`;
  }).join('');
  $('#empty').hidden = visible.length > 0 || !hasSelection;
  $('#copy').disabled = visible.length === 0;
  document.querySelectorAll('[data-position]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.position === state.position)));
}

function playAsset(asset, myToken, label) {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    currentAudio = audio;
    let done = false;
    let segmentTimer = null;
    const finish = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      clearTimeout(segmentTimer);
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      audio.onloadedmetadata = null;
      if (currentAudio === audio) currentAudio = null;
      cancelPending = null;
      error ? reject(error) : resolve();
    };
    const timeout = setTimeout(() => { audio.pause(); finish(new Error('timeout')); }, 15000);
    cancelPending = () => { audio.pause(); finish(new Error('cancelled')); };
    audio.onended = () => finish();
    audio.onerror = () => finish(new Error('media'));
    audio.onplaying = () => { if (myToken !== token) { audio.pause(); return; } notify(`正在播放 ${label} · 真人音频`); };
    const start = () => {
      if (done) return;
      if (Number.isFinite(asset.offset)) {
        try { audio.currentTime = asset.offset; } catch (error) { finish(error); return; }
      }
      audio.play().catch(finish);
      if (Number.isFinite(asset.clipDuration) && asset.clipDuration > 0) {
        segmentTimer = setTimeout(() => { audio.pause(); finish(); }, asset.clipDuration * 1000 + 80);
      }
    };
    audio.onloadedmetadata = Number.isFinite(asset.offset) ? start : null;
    audio.preload = 'auto';
    audio.src = asset.url;
    if (!Number.isFinite(asset.offset)) start();
  });
}

async function playWord(word, myToken) {
  const choices = assets(word);
  if (!choices.length) throw new Error('missing');
  for (let index = 0; index < choices.length; index += 1) {
    if (myToken !== token) throw new Error('cancelled');
    try {
      document.querySelectorAll(`[data-word="${CSS.escape(word)}"]`).forEach((button) => { button.textContent = '◼'; button.setAttribute('aria-busy', 'true'); });
      await playAsset(choices[index], myToken, word);
      return;
    } catch (error) {
      if (myToken !== token || index === choices.length - 1) throw error;
    } finally {
      document.querySelectorAll(`[data-word="${CSS.escape(word)}"]`).forEach((button) => { button.textContent = '▶'; button.removeAttribute('aria-busy'); });
    }
  }
}

async function playPhoneme(symbol) {
  stop();
  const myToken = token;
  const choice = phonemeChoices(symbol);
  if (!choice.choices.length) {
    notify(`/${symbol}/ 暂无可播放的真人音频`);
    return;
  }
  const selector = `[data-phoneme="${CSS.escape(symbol)}"],[data-guide-phoneme="${CSS.escape(symbol)}"]`;
  document.querySelectorAll(selector).forEach((button) => { button.classList.add('is-playing'); button.setAttribute('aria-busy', 'true'); });
  try {
    for (const asset of choice.choices) {
      if (myToken !== token) return;
      const label = choice.exampleWord ? `/${symbol}/ · 示例词 ${choice.exampleWord}` : `/${symbol}/ · 音素样本`;
      try {
        await playAsset(asset, myToken, label);
        if (myToken === token) notify(choice.exampleWord ? `/${symbol}/ 使用真人示例词 ${choice.exampleWord}` : `/${symbol}/ 音素样本播放完成`);
        return;
      } catch (error) {
        if (myToken !== token || asset === choice.choices.at(-1)) throw error;
      }
    }
  } catch (error) {
    if (myToken === token && error.message !== 'cancelled') notify(`/${symbol}/ 音频暂时无法播放，请重试或查看来源。`);
  } finally {
    document.querySelectorAll(selector).forEach((button) => { button.classList.remove('is-playing'); button.removeAttribute('aria-busy'); });
  }
}

async function run(words) {
  stop();
  const myToken = token;
  try {
    for (const word of words) { if (myToken !== token) return; await playWord(word, myToken); }
    if (myToken === token) notify('播放完成');
  } catch (error) {
    if (myToken === token && error.message !== 'cancelled') notify('录音暂时无法播放，请重试或打开「来源与许可」。');
  }
}

function showSource(word) {
  const wordData = catalog.words[word];
  const primary = audioMap[word];
  const approved = assets(word);
  $('#source-content').innerHTML = `<h3>${esc(wordData.text)} /${esc(wordData.ipa)}/</h3>` + (approved.length ? `<dl><dt>录音作者 / 口音</dt><dd>${esc(primary.speaker)} · ${esc(primary.accent)}</dd><dt>文件来源</dt><dd><a href="${esc(primary.sourcePage)}" target="_blank" rel="noopener">${esc(primary.source)} · 原始文件页面 ↗</a></dd><dt>许可</dt><dd><a href="${esc(primary.licenseUrl)}" target="_blank" rel="noopener">${esc(primary.license)}</a></dd><dt>修改情况</dt><dd>${esc(primary.changes)}</dd><dt>审核记录</dt><dd>来源与许可已核对（${esc(primary.checkedAt)}）；逐条听感审核待完成。</dd></dl>` : '<p>尚无已核准的真人美音录音。这个词已列入补录清单。</p><p>维护者可在 audio-map.json 中补充经许可核对的录音；本页不会使用合成语音代替。</p>');
  $('#source-dialog').showModal();
}

function reset() {
  Object.assign(state, {phonemeA:'', phonemeB:'', activeSlot:'A', category:'all', position:'all', search:'', reverse:false});
  $('#search').value = '';
  $('#category').value = 'all';
  render();
}

function choosePhoneme(phoneme) {
  const wasComplete = Boolean(state.phonemeA && state.phonemeB && state.phonemeA !== state.phonemeB);
  if (state.activeSlot === 'A') {
    if (phoneme === state.phonemeB) { notify('音素 A 与 B 需要不同'); return; }
    state.phonemeA = phoneme;
    state.activeSlot = 'B';
  } else {
    if (phoneme === state.phonemeA) { notify('音素 A 与 B 需要不同'); return; }
    state.phonemeB = phoneme;
    state.activeSlot = 'A';
  }
  const becomesComplete = Boolean(state.phonemeA && state.phonemeB && state.phonemeA !== state.phonemeB) && !wasComplete;
  render();
  if (becomesComplete) requestAnimationFrame(() => $('#practice')?.scrollIntoView({behavior:'smooth', block:'start'}));
}

$('#consonants').onclick = (event) => { const button = event.target.closest('[data-phoneme]'); if (button) { choosePhoneme(button.dataset.phoneme); playPhoneme(button.dataset.phoneme); } };
$('#vowels').onclick = (event) => { const button = event.target.closest('[data-phoneme]'); if (button) { choosePhoneme(button.dataset.phoneme); playPhoneme(button.dataset.phoneme); } };
$('#slot-a').onclick = () => { state.activeSlot = 'A'; renderPicker(); };
$('#slot-b').onclick = () => { state.activeSlot = 'B'; renderPicker(); };
$('#clear-selection').onclick = () => { state.phonemeA = ''; state.phonemeB = ''; state.activeSlot = 'A'; render(); };
document.querySelectorAll('[data-position]').forEach((button) => { button.onclick = () => { state.position = button.dataset.position; render(); }; });
$('#search').oninput = (event) => { state.search = event.target.value; render(); };
$('#category').onchange = (event) => { state.category = event.target.value; render(); };
$('#swap').onclick = () => { if (!state.phonemeA || !state.phonemeB) return; [state.phonemeA, state.phonemeB] = [state.phonemeB, state.phonemeA]; render(); };
$('#articulation').onclick = (event) => { const button = event.target.closest('[data-guide-phoneme]'); if (button) playPhoneme(button.dataset.guidePhoneme); };
$('#cards').onclick = (event) => {
  const wordButton = event.target.closest('[data-word]');
  const sourceButton = event.target.closest('[data-source]');
  const sequenceButton = event.target.closest('[data-sequence]');
  if (wordButton) { if (wordButton.getAttribute('aria-busy') === 'true') { stop(); notify('已停止'); } else run([wordButton.dataset.word]); }
  if (sourceButton) showSource(sourceButton.dataset.source);
  if (sequenceButton) { const pair = catalog.pairs.find((item) => item.id === sequenceButton.dataset.sequence); if (pair) run(state.reverse ? [...pair.wordIds].reverse() : pair.wordIds); }
};
$('#close-dialog').onclick = () => $('#source-dialog').close();
$('#reset').onclick = reset;
$('#clear-empty').onclick = reset;
$('#copy').onclick = async () => {
  const text = visible.map((pair) => (state.reverse ? [...pair.wordIds].reverse() : pair.wordIds).map((word) => `${word} /${catalog.words[word].ipa}/`).join(' ↔ ')).join('\n');
  try { await navigator.clipboard.writeText(text); notify(`已复制 ${visible.length} 组词对`); } catch { notify('浏览器未允许复制，请手动选择词对文字。'); }
};
window.addEventListener('pagehide', stop);

async function loadData() {
  if (window.__SOUND_PAIRS_CATALOG__ && window.__SOUND_PAIRS_AUDIO_MAP__ && window.__SOUND_PAIRS_PHONEME_GUIDE__) return [window.__SOUND_PAIRS_CATALOG__, window.__SOUND_PAIRS_AUDIO_MAP__, window.__SOUND_PAIRS_PHONEME_GUIDE__];
  return Promise.all(['data/catalog.json','data/audio-map.json','data/phoneme-guide.json'].map((path) => fetch(path).then((response) => { if (!response.ok) throw new Error(response.status); return response.json(); })));
}

try {
  const responses = await loadData();
  [catalog, audioMap, phonemeGuideData] = responses;
  phonemeGuide = phonemeGuideData?.phonemes || {};
  phonemeAudioDefaults = phonemeGuideData?.audioDefaults || {};
  const query = new URLSearchParams(location.search);
  const oldContrast = query.get('contrast');
  const contrast = catalog.contrasts.find((item) => item.id === oldContrast);
  state.phonemeA = query.get('phonemeA') || query.get('a') || contrast?.phonemes?.[0] || state.phonemeA;
  state.phonemeB = query.get('phonemeB') || query.get('b') || contrast?.phonemes?.[1] || state.phonemeB;
  for (const key of ['activeSlot','category','position','search']) if (query.has(key)) state[key] = query.get(key);
  if (query.has('reverse')) state.reverse = query.get('reverse') === 'true';
  if (!Object.keys(categoryLabels).includes(state.category)) state.category = 'all';
  if (!Object.keys(positionLabels).includes(state.position)) state.position = 'all';
  if (!['A','B'].includes(state.activeSlot)) state.activeSlot = 'A';
  $('#search').value = state.search;
  $('#category').value = state.category;
  render();
} catch (error) {
  $('#contrast-title').textContent = '词库暂时未能加载';
  $('#hint').textContent = '请刷新页面；如果数据仍未显示，再通过本地网站服务打开本页。';
  notify('加载失败，请检查数据文件或本地服务。');
}
})();
