(async function(){
const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

const positionLabels = {all:'全部位置', initial:'词首', medial:'词中', final:'词尾'};
const categoryLabels = {all:'全部特征', vowel:'元音音质', voicing:'清浊', place:'部位', manner:'方式'};
const fallbackInventory = {consonants:['consonant-p','consonant-b','consonant-t','consonant-d','consonant-k','consonant-g','consonant-ch','consonant-j','consonant-f','consonant-v','consonant-th','consonant-dh','consonant-s','consonant-z','consonant-sh','consonant-zh','consonant-h','consonant-m','consonant-n','consonant-ng','consonant-l','consonant-r','consonant-w','consonant-y'], vowels:['vowel-fleece','vowel-kit','vowel-face','vowel-dress','vowel-trap','vowel-price','vowel-mouth','vowel-goat','vowel-lot','vowel-thought','vowel-foot','vowel-goose','vowel-strut','vowel-schwa','vowel-nurse','vowel-r-colored-schwa']};
const notationLabels = {ipa:'Modern IPA', dj:'DJ', kk:'KK', modernBritish:'Modern British', modernAmerican:'Modern American'};
const notationKeys = ['ipa','dj','kk','modernBritish','modernAmerican'];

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

const state = {soundA:'', soundB:'', activeSlot:'A', category:'all', position:'all', search:'', reverse:false, notation:'ipa'};

function soundData(soundId) { return catalog?.sounds?.[soundId] || {}; }
function guideData(soundId) { return phonemeGuide?.[soundId] || {}; }
function notationFor(soundId, mode = state.notation) {
  const sound = soundData(soundId);
  return sound.notations?.[mode] || sound.notations?.modernAmerican || sound.notations?.ipa || soundId;
}
function notationMarkup(soundId, mode = state.notation) {
  if (mode !== 'compare') return `/${esc(notationFor(soundId, mode))}/`;
  return `<span class="notation-compare-inline">${notationKeys.map((key) => `<span><small>${esc(notationLabels[key])}</small> /${esc(notationFor(soundId, key))}/</span>`).join('')}</span>`;
}
function notationRows(soundId) {
  return notationKeys.map((key) => `<div class="notation-row"><span>${esc(notationLabels[key])}</span><strong>/${esc(notationFor(soundId, key))}/</strong></div>`).join('');
}
function legacySoundId(value) {
  if (!value) return '';
  if (catalog?.sounds?.[value]) return value;
  return Object.entries(catalog?.sounds || {}).find(([, sound]) => sound.notations?.ipa === value || sound.notations?.modernAmerican === value)?.[0] || '';
}

function ensureNavigationUi() {
  const header = document.querySelector('header');
  const aboutLink = header?.querySelector('a[href="#about"]');
  if (header && !header.querySelector('.notation-switcher')) {
    const tools = document.createElement('div');
    tools.className = 'header-tools';
    tools.innerHTML = `<div class="notation-switcher" role="group" aria-label="Notation Display Switcher"><span>Notation Display</span><button data-notation="ipa" aria-pressed="true">Modern IPA</button><button data-notation="dj" aria-pressed="false">DJ</button><button data-notation="kk" aria-pressed="false">KK</button><button data-notation="compare" aria-pressed="false">Compare</button></div><a href="notation-comparison.html">音标体系对照 ↗</a>`;
    if (aboutLink) {
      tools.append(aboutLink);
    } else {
      const link = document.createElement('a');
      link.href = '#about';
      link.textContent = '关于真人录音 ↗';
      tools.append(link);
    }
    header.append(tools);
  }
  const workspace = document.querySelector('.workspace');
  if (workspace && !document.querySelector('.sound-first-note')) {
    const note = document.createElement('section');
    note.className = 'sound-first-note';
    note.setAttribute('aria-labelledby', 'sound-first-title');
    note.innerHTML = `<div><div class="eyebrow">SOUND-FIRST, SYMBOL-SECOND</div><h2 id="sound-first-title">Sound ≠ Symbol</h2><p>同一个英语音素，在不同转写传统中可能采用不同符号。不要学习三套声音，而要学习一个 sound，并认识它的不同 labels。</p></div><div class="transcription-key"><p><code>/ /</code> = phonemic transcription · 音位转写，表示语言系统中的对立。</p><p><code>[ ]</code> = phonetic transcription · 语音转写，表示更具体的实际发音。</p><a class="compare-link" href="notation-comparison.html">打开音标体系对照 / Notation Comparison ↗</a></div>`;
    workspace.before(note);
  }
}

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

function soundAssets(soundId) {
  const guide = guideData(soundId);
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

function soundChoices(soundId) {
  const direct = soundAssets(soundId);
  if (direct.length) return {choices:direct, exampleWord:null};
  const exampleWord = guideData(soundId)?.exampleWord;
  return {choices:exampleWord ? assets(exampleWord) : [], exampleWord};
}

function isReady(pair) { return pair.wordIds.every((word) => assets(word).length > 0); }

function pairDiff(pair) {
  const [left, right] = pair.wordIds.map((id) => catalog.words[id].sound_ids);
  if (left.length !== right.length) return null;
  const differences = [];
  left.forEach((soundId, index) => { if (soundId !== right[index]) differences.push(index); });
  return differences.length === 1 ? {index:differences[0], left:left[differences[0]], right:right[differences[0]]} : null;
}

function selectedPair(pair) {
  if (!state.soundA || !state.soundB || state.soundA === state.soundB) return false;
  const diff = pairDiff(pair);
  if (!diff) return false;
  return new Set([diff.left, diff.right]).size === 2 && new Set([diff.left, diff.right]).has(state.soundA) && new Set([diff.left, diff.right]).has(state.soundB);
}

function pairCategory(pair) {
  const contrast = catalog.contrasts.find((item) => item.id === pair.contrastId);
  return contrast?.category || 'all';
}

function countForSound(soundId) {
  return catalog.pairs.filter((pair) => {
    const diff = pairDiff(pair);
    return diff && isReady(pair) && (diff.left === soundId || diff.right === soundId);
  }).length;
}

function renderPicker() {
  const inventory = catalog.soundInventory || fallbackInventory;
  for (const [id, list] of [['consonants', inventory.consonants], ['vowels', inventory.vowels]]) {
    const container = $(`#${id}`);
    container.innerHTML = list.filter((soundId) => !soundData(soundId).hidden).map((soundId) => {
      const selectedA = state.soundA === soundId;
      const selectedB = state.soundB === soundId;
      const selected = selectedA || selectedB;
      const classes = ['phoneme-btn'];
      if (!countForSound(soundId)) classes.push('unavailable');
      if (selectedA) classes.push('slot-a');
      if (selectedB) classes.push('slot-b');
      const label = `${notationFor(soundId)}${selectedA ? '，音素 A' : ''}${selectedB ? '，音素 B' : ''}，${countForSound(soundId)} 组词对`;
      return `<button class="${classes.join(' ')}" data-sound-id="${esc(soundId)}" aria-pressed="${selected}" aria-label="点击选择并播放 /${esc(notationFor(soundId))}/；${esc(label)}" title="点击选择并播放 /${esc(notationFor(soundId))}/"><span class="picker-notation">${notationMarkup(soundId)}</span><small class="phoneme-count">${countForSound(soundId)}</small><em class="phoneme-play" aria-hidden="true">▶</em></button>`;
    }).join('');
  }
  for (const [id, soundId, slot] of [['slot-a',state.soundA,'A'],['slot-b',state.soundB,'B']]) {
    const button = $(`#${id}`);
    button.classList.toggle('active', state.activeSlot === slot);
    button.setAttribute('aria-pressed', String(state.activeSlot === slot));
    button.querySelector('strong').innerHTML = soundId ? notationMarkup(soundId) : '—';
  }
  document.querySelectorAll('[data-notation]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.notation === state.notation)));
}

function hintForSelection() {
  if (!state.soundA || !state.soundB) return '从上方音标图中选择音素 A 和音素 B。';
  const contrast = catalog.contrasts.find((item) => new Set(item.sound_ids).size === 2 && item.sound_ids.includes(state.soundA) && item.sound_ids.includes(state.soundB));
  return contrast?.hint || '词库会按这两个音素的实际位置寻找只差一个音的词对。';
}

function guideCard(soundId, slot) {
  const sound = soundData(soundId);
  const guide = guideData(soundId);
  const choice = soundChoices(soundId);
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
  return `<article class="guide-card" data-sound-id="${esc(soundId)}"><div class="guide-top"><div><span class="guide-slot">${esc(slot)} · ${esc(soundId)}</span><h3>${notationMarkup(soundId)}</h3><p class="guide-name">${esc(sound.lexical_set || guide.name || '发音说明')}</p></div><button class="guide-play" data-guide-sound="${esc(soundId)}" ${hasAudio ? '' : 'disabled'} aria-label="${esc(audioLabel)}">▶ ${esc(audioLabel)}</button></div><p class="guide-summary">${esc(guide.summary || sound.summary || '')}</p><section class="notation-comparison" aria-label="Notation Comparison"><h4>Notation Comparison</h4><div class="notation-grid">${notationRows(soundId)}</div></section><dl class="guide-facts"><dt>舌位</dt><dd>${esc(guide.tongue || '保持自然放松')}</dd><dt>嘴形</dt><dd>${esc(guide.lips || '保持自然')}</dd><dt>开口</dt><dd>${esc(guide.jaw || '中等开口')}</dd><dt>部位</dt><dd>${esc(guide.place || '口腔')}</dd><dt>声带</dt><dd>${esc(guide.voice || '根据音素调整')}</dd><dt>方式</dt><dd>${esc(guide.manner || '气流连续')}</dd></dl><p class="guide-source-note">${esc(sourceNote + speakerNote)}${sourceLink}</p></article>`;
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
  const soundIds = state.reverse ? [state.soundB, state.soundA] : [state.soundA, state.soundB];
  $('#articulation-content').innerHTML = `<p class="guide-intro">把注意力放在舌位、唇形和声带的变化上；详情里的 ▶ 也可以单独播放这个 sound。</p><div class="guide-grid">${guideCard(soundIds[0], '音素 A') }<div class="guide-bridge" aria-hidden="true"><b>↔</b><small>听出动作差异</small></div>${guideCard(soundIds[1], '音素 B')}</div>`;
}

function save() {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(state)) params.set(key, String(value));
  history.replaceState(null, '', `?${params}`);
}

function highlightedIpa(word, pair, mode = state.notation) {
  const diff = pairDiff(pair);
  return word.sound_ids.map((soundId, index) => `${index === word.stressIndex ? 'ˈ' : ''}${diff && index === diff.index ? `<mark>${esc(notationFor(soundId, mode))}</mark>` : esc(notationFor(soundId, mode))}`).join('');
}

function wordNotationMarkup(word, pair) {
  if (state.notation !== 'compare') return `/${highlightedIpa(word, pair)}/`;
  return `<span class="word-notation-line"><small>IPA</small> /${highlightedIpa(word, pair, 'ipa')}/</span><span class="word-notation-line"><small>Modern American</small> /${highlightedIpa(word, pair, 'modernAmerican')}/</span>`;
}

function plainWordNotation(word, mode = state.notation) {
  return word.sound_ids.map((soundId, index) => `${index === word.stressIndex ? 'ˈ' : ''}${notationFor(soundId, mode)}`).join('');
}

function wordCopyNotation(word, pair) {
  if (state.notation !== 'compare') return `/${plainWordNotation(word)}/`;
  return `/${plainWordNotation(word, 'ipa')}/ [Modern American /${plainWordNotation(word, 'modernAmerican')}/]`;
}

function render() {
  stop();
  save();
  renderPicker();
  const hasSelection = state.soundA && state.soundB && state.soundA !== state.soundB;
  const footerStats = $('#footer-stats');
  if (footerStats) footerStats.textContent = `${catalog.pairs.filter(isReady).length} 组真人录音词对 · ${Object.values(catalog.soundInventory || {}).flat().length} 个可选音素`;
  $('#practice').hidden = !hasSelection;
  renderArticulation(hasSelection);
  $('#contrast-title').textContent = hasSelection ? (state.reverse ? `/${notationFor(state.soundB)}/ ↔ /${notationFor(state.soundA)}/` : `/${notationFor(state.soundA)}/ ↔ /${notationFor(state.soundB)}/`) : state.soundA ? `/${notationFor(state.soundA)}/ ↔ 选择第二个音` : '先选择两个音素';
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
      return `<div class="word"><div class="word-main"><div><h3>${esc(word.text)}</h3><div class="ipa">${wordNotationMarkup(word, pair)}</div></div><button class="play" data-word="${esc(id)}" ${asset ? '' : 'disabled'} aria-label="播放 ${esc(id)} 真人美音">▶</button></div><div class="meaning">${esc(word.meaning)}</div><span class="badge ${asset ? '' : 'missing'}">${asset ? '真人 · US' : '待补录'}</span><button class="source" data-source="${esc(id)}">${asset ? '来源与许可 ↗' : '查看缺口 ↗'}</button></div>`;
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

async function playSound(soundId) {
  stop();
  const myToken = token;
  const choice = soundChoices(soundId);
  const symbol = notationFor(soundId);
  if (!choice.choices.length) {
    notify(`/${symbol}/ 暂无可播放的真人音频`);
    return;
  }
  const selector = `[data-sound-id="${CSS.escape(soundId)}"],[data-guide-sound="${CSS.escape(soundId)}"]`;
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

ensureNavigationUi();

function reset() {
  Object.assign(state, {soundA:'', soundB:'', activeSlot:'A', category:'all', position:'all', search:'', reverse:false});
  $('#search').value = '';
  $('#category').value = 'all';
  render();
}

function chooseSound(soundId) {
  const wasComplete = Boolean(state.soundA && state.soundB && state.soundA !== state.soundB);
  if (state.activeSlot === 'A') {
    if (soundId === state.soundB) { notify('音素 A 与 B 需要不同'); return; }
    state.soundA = soundId;
    state.activeSlot = 'B';
  } else {
    if (soundId === state.soundA) { notify('音素 A 与 B 需要不同'); return; }
    state.soundB = soundId;
    state.activeSlot = 'A';
  }
  const becomesComplete = Boolean(state.soundA && state.soundB && state.soundA !== state.soundB) && !wasComplete;
  render();
  if (becomesComplete) requestAnimationFrame(() => $('#practice')?.scrollIntoView({behavior:'smooth', block:'start'}));
}

$('#consonants').onclick = (event) => { const button = event.target.closest('[data-sound-id]'); if (button) { chooseSound(button.dataset.soundId); playSound(button.dataset.soundId); } };
$('#vowels').onclick = (event) => { const button = event.target.closest('[data-sound-id]'); if (button) { chooseSound(button.dataset.soundId); playSound(button.dataset.soundId); } };
document.querySelectorAll('[data-notation]').forEach((button) => { button.onclick = () => { state.notation = button.dataset.notation; render(); }; });
$('#slot-a').onclick = () => { state.activeSlot = 'A'; renderPicker(); };
$('#slot-b').onclick = () => { state.activeSlot = 'B'; renderPicker(); };
$('#clear-selection').onclick = () => { state.soundA = ''; state.soundB = ''; state.activeSlot = 'A'; render(); };
document.querySelectorAll('[data-position]').forEach((button) => { button.onclick = () => { state.position = button.dataset.position; render(); }; });
$('#search').oninput = (event) => { state.search = event.target.value; render(); };
$('#category').onchange = (event) => { state.category = event.target.value; render(); };
$('#swap').onclick = () => { if (!state.soundA || !state.soundB) return; [state.soundA, state.soundB] = [state.soundB, state.soundA]; render(); };
$('#articulation').onclick = (event) => { const button = event.target.closest('[data-guide-sound]'); if (button) playSound(button.dataset.guideSound); };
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
  const text = visible.map((pair) => (state.reverse ? [...pair.wordIds].reverse() : pair.wordIds).map((wordId) => `${wordId} ${wordCopyNotation(catalog.words[wordId], pair)}`).join(' ↔ ')).join('\n');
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
  phonemeGuide = phonemeGuideData?.sounds || {};
  phonemeAudioDefaults = phonemeGuideData?.audioDefaults || {};
  const query = new URLSearchParams(location.search);
  const oldContrast = query.get('contrast');
  const contrast = catalog.contrasts.find((item) => item.id === oldContrast);
  state.soundA = legacySoundId(query.get('soundA') || query.get('phonemeA') || query.get('a')) || contrast?.sound_ids?.[0] || state.soundA;
  state.soundB = legacySoundId(query.get('soundB') || query.get('phonemeB') || query.get('b')) || contrast?.sound_ids?.[1] || state.soundB;
  for (const key of ['activeSlot','category','position','search','notation']) if (query.has(key)) state[key] = query.get(key);
  if (query.has('reverse')) state.reverse = query.get('reverse') === 'true';
  if (!Object.keys(categoryLabels).includes(state.category)) state.category = 'all';
  if (!Object.keys(positionLabels).includes(state.position)) state.position = 'all';
  if (!['A','B'].includes(state.activeSlot)) state.activeSlot = 'A';
  if (!['ipa','dj','kk','modernBritish','modernAmerican','compare'].includes(state.notation)) state.notation = 'ipa';
  $('#search').value = state.search;
  $('#category').value = state.category;
  render();
} catch (error) {
  $('#contrast-title').textContent = '词库暂时未能加载';
  $('#hint').textContent = '请刷新页面；如果数据仍未显示，再通过本地网站服务打开本页。';
  notify('加载失败，请检查数据文件或本地服务。');
}
})();
