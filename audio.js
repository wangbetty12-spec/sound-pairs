/* Keep each recording at its original URL. A single media element also lets
   mobile browsers carry a user-initiated play into the second word of a pair. */
(() => {
  'use strict';

  const player = new Audio();
  let active = null;
  let generation = 0;
  let cancel;

  function assets(id) {
    const entry = window.__SOUND_PAIRS_AUDIO_MAP__?.[id];
    if (!entry) return [];
    return [entry, ...(entry.alternatives || [])].filter(a =>
      a.status === 'licensed' && a.kind === 'human' && a.accent === 'en-US' &&
      a.url && a.sourcePage && a.speaker && a.license && a.licenseUrl
    );
  }

  function soundAssets(id) {
    const guide = window.__SOUND_PAIRS_PHONEME_GUIDE__;
    const item = guide?.sounds?.[id];
    if (!item || item.hidden) return [];
    const a = {...guide.audioDefaults, ...item};
    if (!a.speaker || !a.license || !a.licenseUrl) return [];
    if (a.sampleUrl) {
      const {sampleUrl: url, sampleStart: start, sampleDuration: duration} = a;
      if (!Number.isFinite(start) || start < 0 || !Number.isFinite(duration) || duration <= 0) return [];
      return [{url, start, end: start + duration}];
    }
    const file = a.sampleFile || a.audioFile;
    if (!file) return [];
    return [{url: 'https://commons.wikimedia.org/wiki/Special:Redirect/file/' +
      encodeURIComponent(file.replace(/ /g, '_'))}];
  }

  function announce(item) {
    if (active === item) return;
    active = item;
    document.dispatchEvent(new CustomEvent('studio-audio', {detail: active}));
  }

  function stop() {
    generation++;
    cancel?.();
    announce(null);
  }

  function playRecording({url, start = 0, end}) {
    return new Promise((resolve, reject) => {
      let done = false;
      let tick;
      const timeout = setTimeout(() => finish(new Error('timeout')), 15000);
      function finish(error) {
        if (done) return;
        done = true;
        clearTimeout(timeout);
        clearTimeout(tick);
        player.onloadedmetadata = player.onplaying = player.ontimeupdate = null;
        player.onended = player.onerror = player.onpause = null;
        cancel = null;
        player.pause();
        if (error) reject(error);
        else resolve();
      }
      cancel = () => finish(new Error('cancelled'));

      // Network and seek delays must never count against the length of a
      // phoneme. Recheck the media clock if buffering interrupts playback.
      function checkEnd() {
        if (done || end == null || player.seeking || !player.readyState) return;
        clearTimeout(tick);
        const left = (end - player.currentTime) * 1000;
        if (left <= 1) finish();
        else tick = setTimeout(checkEnd, Math.min(100, Math.max(8, left)));
      }

      function seek() {
        if (end != null && start >= player.duration) return finish(new Error('range'));
        try { player.currentTime = start; }
        catch (error) { finish(error); }
      }

      player.onended = () => { if (player.ended) finish(); };
      player.onerror = () => { if (player.error) finish(new Error('media')); };
      player.onpause = () => { if (player.paused && !player.ended) finish(new Error('paused')); };
      player.onplaying = player.ontimeupdate = checkEnd;
      try {
        if (player.src !== url || player.error) player.src = url;
        if (player.readyState) seek();
        else if (start) player.onloadedmetadata = seek;
        // Call play in the click handler itself, including on the first load.
        if (!done) player.play().catch(finish);
      } catch (error) { finish(error); }
    });
  }

  async function run(type, ids) {
    stop();
    const session = generation;
    try {
      for (const id of ids) {
        const options = type === 'sound' ? soundAssets(id) : assets(id);
        if (!options.length) throw new Error('missing');
        announce(Object.freeze({type, id}));
        for (const [index, asset] of options.entries()) {
          if (generation !== session) return false;
          try {
            await playRecording(asset);
            break;
          } catch (error) {
            if (generation !== session || error.message === 'paused' ||
                error.name === 'NotAllowedError' || index + 1 === options.length) throw error;
          }
        }
        if (generation !== session) return false;
      }
      return true;
    } catch (error) {
      if (generation !== session || error.message === 'paused') return false;
      const label = type === 'sound' ? '音素' : '单词';
      const detail = error.name === 'NotAllowedError' ? '请允许浏览器播放声音，再点一次试听。'
        : error.message === 'missing' ? '这个' + label + '暂时没有可用的真人录音。'
        : label + '录音加载失败，请检查网络或稍后重试。';
      document.dispatchEvent(new CustomEvent('studio-audio-error', {detail}));
      return false;
    } finally {
      if (generation === session) announce(null);
    }
  }

  window.StudioAudio = Object.freeze({
    playSound: id => run('sound', [id]),
    playWords: ids => run('word', [...ids]),
    current: () => active,
    assets,
    stop
  });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
