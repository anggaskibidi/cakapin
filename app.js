/* Cakapin — UI layer. Butuh window.CakapinEngine dari engine.js. */
(function () {
  'use strict';

  var Engine = window.CakapinEngine;
  var TONES = (Engine && Engine.TONES) || ['santai', 'gaul', 'sopan', 'formal'];

  var SETTINGS_KEY = 'cakapin.settings.v1';
  var HISTORY_KEY = 'cakapin.history.v1';
  var COOLDOWN_KEY = 'cakapin.aiCooldown';
  var HISTORY_LIMIT = 12;
  var SOURCE_LIMIT = 800;

  var PRESETS = {
    openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
    groq: { baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
    deepseek: { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    custom: { baseUrl: '', model: '' }
  };

  var DEFAULTS = {
    mode: 'auto',
    dir: 'id-en',
    tone: 'santai',
    profile: '',
    preset: 'openai',
    baseUrl: PRESETS.openai.baseUrl,
    model: PRESETS.openai.model,
    apiKey: ''
  };

  var DIRS = {
    'id-en': {
      src: 'ID',
      tgt: 'EN',
      inputLang: 'id',
      speechLang: 'en-US',
      inputLabel: 'Tulis pesan bahasa Indonesia',
      placeholder: 'Tulis pesan santai lo di sini…',
      bubblePlaceholder: 'Hasil terjemahannya bakal muncul di sini. Santai aja, nggak bakal kaku.'
    },
    'en-id': {
      src: 'EN',
      tgt: 'ID',
      inputLang: 'en',
      speechLang: 'id-ID',
      inputLabel: 'Tulis pesan bahasa Inggris',
      placeholder: 'Type your English message here…',
      bubblePlaceholder: 'Hasil terjemahannya bakal muncul di sini, dalam bahasa Indonesia yang santai.'
    }
  };

  var TONE_META = {
    santai: { label: 'Santai', hint: 'Gaya: Santai — kayak ngobrol sama temen.' },
    gaul: { label: 'Gaul', hint: 'Gaya: Gaul — lebih santai, ada slang Gen Z.' },
    sopan: { label: 'Sopan', hint: 'Gaya: Sopan — ramah dan tetap rapi.' },
    formal: { label: 'Formal', hint: 'Gaya: Formal — baku dan profesional.' }
  };

  var EXAMPLES = {
    'id-en': [
      'gimana sih lo, udah makan belum? wkwk',
      'gue lagi gabut banget nih, ada ide gak?',
      'makasih ya udah bantuin gue, coy',
      'anjir gila, dia beneran jago banget mainnya!'
    ],
    'en-id': [
      "yo bro, what's up? ngl i'm so tired rn lol",
      'thanks a lot for helping me yesterday, i really owe you one',
      "idk man, she's gonna be mad at me tbh",
      'no cap, this food slaps! wanna grab some later?'
    ]
  };

  var $ = function (id) { return document.getElementById(id); };

  var el = {
    input: $('inputText'),
    inputLabel: $('inputLabel'),
    charCount: $('charCount'),
    chips: $('exampleChips'),
    btnClear: $('btnClear'),
    outputBubble: $('outputBubble'),
    outputText: $('outputText'),
    bubbleLang: $('bubbleLang'),
    bubbleTone: $('bubbleTone'),
    badge: $('engineBadge'),
    statusNote: $('statusNote'),
    resultHint: $('resultHint'),
    btnCopy: $('btnCopy'),
    btnSpeak: $('btnSpeak'),
    historySection: $('historySection'),
    historyList: $('historyList'),
    historyCount: $('historyCount'),
    btnClearHistory: $('btnClearHistory'),
    btnSettings: $('btnSettings'),
    enginePill: $('enginePill'),
    enginePillName: $('enginePillName'),
    engineDot: $('engineDot'),
    toast: $('toast'),
    modal: $('settingsModal'),
    btnCloseSettings: $('btnCloseSettings'),
    btnCancelSettings: $('btnCancelSettings'),
    btnSaveSettings: $('btnSaveSettings'),
    profileText: $('profileText'),
    customFields: $('customFields'),
    aiPreset: $('aiPreset'),
    aiModel: $('aiModel'),
    aiBaseUrl: $('aiBaseUrl'),
    aiApiKey: $('aiApiKey')
  };

  var dirButtons = Array.prototype.slice.call(document.querySelectorAll('.seg[data-dir]'));
  var toneButtons = Array.prototype.slice.call(document.querySelectorAll('.seg[data-tone]'));

  var state = {
    dir: 'id-en',
    tone: 'santai',
    settings: Object.assign({}, DEFAULTS),
    history: [],
    seq: 0,
    busy: false,
    last: { src: '', out: '', dir: 'id-en', tone: 'santai', engine: '', provider: '' },
    opener: null
  };

  var debounceTimer = null;
  var retryTimer = null;
  var toastTimer = null;
  var speaking = false;

  /* ---------- Storage ---------- */

  function loadSettings() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch (e) { raw = null; }
    var s = Object.assign({}, DEFAULTS, raw && typeof raw === 'object' ? raw : {});
    if (['auto', 'classic', 'custom'].indexOf(s.mode) < 0) s.mode = 'auto';
    if (!DIRS[s.dir]) s.dir = 'id-en';
    if (TONES.indexOf(s.tone) < 0) s.tone = 'santai';
    if (!PRESETS[s.preset]) s.preset = 'openai';
    if (typeof s.profile !== 'string') s.profile = '';
    if (typeof s.apiKey !== 'string') s.apiKey = '';
    return s;
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings)); } catch (e) { /* storage penuh / diblokir */ }
  }

  function loadHistory() {
    try {
      var raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (h) {
        return h && typeof h.src === 'string' && typeof h.out === 'string' && DIRS[h.dir] && TONES.indexOf(h.tone) >= 0;
      }).slice(0, HISTORY_LIMIT);
    } catch (e) { return []; }
  }

  function saveHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history)); } catch (e) { /* abaikan */ }
  }

  function cooldownLeft() {
    try { return Math.max(0, (parseInt(localStorage.getItem(COOLDOWN_KEY), 10) || 0) - Date.now()); } catch (e) { return 0; }
  }
  function setCooldown(ms) {
    try { localStorage.setItem(COOLDOWN_KEY, String(Date.now() + ms)); } catch (e) { /* abaikan */ }
  }
  function clearCooldown() {
    try { localStorage.removeItem(COOLDOWN_KEY); } catch (e) { /* abaikan */ }
  }

  /* ---------- Small UI helpers ---------- */

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    el.toast.style.animation = 'none';
    void el.toast.offsetWidth;
    el.toast.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 2400);
  }

  function setBadge(text, kind) {
    el.badge.textContent = text;
    el.badge.dataset.kind = kind || 'idle';
  }

  function setStatus(text, kind) {
    if (!text) {
      el.statusNote.hidden = true;
      el.statusNote.textContent = '';
      el.statusNote.className = 'status-note';
      return;
    }
    el.statusNote.hidden = false;
    el.statusNote.textContent = text;
    el.statusNote.className = 'status-note' + (kind ? ' is-' + kind : '');
  }

  function updateCharCount() {
    var len = el.input.value.length;
    el.charCount.textContent = len + '/' + SOURCE_LIMIT;
    el.charCount.classList.toggle('is-near', len >= SOURCE_LIMIT * 0.9);
  }

  function updateEnginePill() {
    var s = state.settings;
    var name;
    var dot;
    if (s.mode === 'classic') {
      name = 'Klasik · instan';
      dot = 'classic';
    } else if (s.mode === 'custom') {
      name = 'AI sendiri · ' + (s.model || 'custom');
      dot = state.busy ? 'busy' : (s.apiKey ? 'good' : 'cooling');
    } else {
      name = 'Auto · AI gratis';
      dot = state.busy ? 'busy' : (cooldownLeft() > 0 ? 'cooling' : 'good');
    }
    if (el.enginePillName.textContent !== name) el.enginePillName.textContent = name;
    if (el.engineDot.dataset.state !== dot) el.engineDot.dataset.state = dot;
    var titles = {
      auto: 'Auto: hasil klasik langsung muncul, terus dirapihin AI gratis kalau kuota tersedia. Klik buat ganti mesin.',
      classic: 'Klasik: instan, tanpa AI. Klik buat ganti mesin.',
      custom: 'AI sendiri: pakai API key dan model pilihan lo. Klik buat ganti setelan.'
    };
    el.enginePill.title = titles[s.mode];
  }

  /* ---------- Rendering ---------- */

  function applyDir(dir) {
    state.dir = dir;
    var d = DIRS[dir];
    dirButtons.forEach(function (b) {
      var on = b.dataset.dir === dir;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    el.input.placeholder = d.placeholder;
    el.input.lang = d.inputLang;
    el.inputLabel.textContent = d.inputLabel;
    el.bubbleLang.textContent = d.tgt;
    renderExamples();
  }

  function applyTone(tone) {
    state.tone = tone;
    toneButtons.forEach(function (b) {
      var on = b.dataset.tone === tone;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    el.bubbleTone.textContent = TONE_META[tone].label;
    el.resultHint.textContent = TONE_META[tone].hint;
  }

  function renderExamples() {
    el.chips.textContent = '';
    var frag = document.createDocumentFragment();
    EXAMPLES[state.dir].forEach(function (ex) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = ex;
      b.title = 'Klik buat coba contoh ini';
      b.addEventListener('click', function () {
        el.input.value = ex;
        updateCharCount();
        clearTimeout(debounceTimer);
        runTranslate();
      });
      frag.appendChild(b);
    });
    el.chips.appendChild(frag);
  }

  function showIdle() {
    state.last = { src: '', out: '', dir: state.dir, tone: state.tone, engine: '', provider: '' };
    el.outputText.textContent = DIRS[state.dir].bubblePlaceholder;
    el.outputText.classList.add('is-placeholder');
    el.outputBubble.classList.remove('is-swapping');
    el.bubbleLang.textContent = DIRS[state.dir].tgt;
    el.bubbleTone.textContent = TONE_META[state.tone].label;
    setBadge('Siap', 'idle');
    setStatus('', '');
    stopSpeaking();
    el.btnCopy.disabled = true;
    el.btnSpeak.disabled = true;
  }

  function showResult(result, opts) {
    opts = opts || {};
    var src = el.input.value.replace(/\r\n?/g, '\n').trim();
    el.outputText.classList.remove('is-placeholder');
    el.outputText.textContent = result.text;
    el.outputBubble.classList.remove('is-swapping');
    void el.outputBubble.offsetWidth;
    el.outputBubble.classList.add('is-swapping');
    el.bubbleLang.textContent = DIRS[state.dir].tgt;
    el.bubbleTone.textContent = TONE_META[state.tone].label;
    setBadge(opts.kind === 'ai' ? 'AI · gratis' : 'Klasik', opts.kind || 'classic');
    setStatus(opts.note || '', opts.noteState || '');
    var speakable = 'speechSynthesis' in window && !!result.text;
    el.btnCopy.disabled = !result.text;
    el.btnSpeak.disabled = !speakable;
    state.last = {
      src: src,
      out: result.text,
      dir: state.dir,
      tone: state.tone,
      engine: result.engine || '',
      provider: result.provider || ''
    };
    addHistory(state.last);
  }

  function errorMessage(err) {
    var code = err && err.code;
    if (code === 'NO_KEY') return 'API key belum diisi. Buka Setelan buat pasang API key lo dulu.';
    if (code === 'BAD_KEY') return 'API key lo ditolak provider. Cek lagi di Setelan, ya.';
    if (code === 'RATE_LIMIT') return 'Provider AI lo lagi kena limit. Tunggu bentar, atau ganti model di Setelan.';
    if (code === 'NETWORK') return 'Gagal nyambung ke mesin terjemahan. Cek koneksi lo, terus coba lagi (Ctrl + Enter).';
    return (err && err.message) ? err.message : 'Ada yang gagal. Coba lagi bentar, ya.';
  }

  function showError(err) {
    state.last = { src: '', out: '', dir: state.dir, tone: state.tone, engine: '', provider: '' };
    el.outputText.textContent = 'Belum berhasil diterjemahin. ' + errorMessage(err);
    el.outputText.classList.add('is-placeholder');
    setBadge('Gagal', 'error');
    setStatus('', '');
    stopSpeaking();
    el.btnCopy.disabled = true;
    el.btnSpeak.disabled = true;
  }

  function addHistory(item) {
    var entry = {
      src: item.src.slice(0, 240),
      out: item.out.slice(0, 400),
      dir: item.dir,
      tone: item.tone,
      engine: item.engine,
      ts: Date.now()
    };
    var list = state.history.filter(function (h) {
      return !(h.src === entry.src && h.dir === entry.dir && h.tone === entry.tone);
    });
    list.unshift(entry);
    state.history = list.slice(0, HISTORY_LIMIT);
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    el.historyList.textContent = '';
    var items = state.history;
    el.historySection.hidden = items.length === 0;
    el.historyCount.textContent = items.length ? '(' + items.length + ')' : '';
    if (!items.length) return;
    var frag = document.createDocumentFragment();
    items.forEach(function (h) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'history-item';
      b.title = 'Klik buat buka lagi terjemahan ini';
      b.setAttribute('aria-label', 'Buka riwayat: ' + h.src);
      var meta = document.createElement('span');
      meta.className = 'history-meta';
      var dirTag = document.createElement('span');
      dirTag.textContent = DIRS[h.dir].src + ' → ' + DIRS[h.dir].tgt;
      var dot = document.createElement('span');
      dot.textContent = '·';
      var toneTag = document.createElement('span');
      toneTag.className = 'tag';
      toneTag.textContent = TONE_META[h.tone].label;
      meta.appendChild(dirTag);
      meta.appendChild(dot);
      meta.appendChild(toneTag);
      var src = document.createElement('span');
      src.className = 'history-src';
      src.textContent = h.src.replace(/\s+/g, ' ');
      var out = document.createElement('span');
      out.className = 'history-out';
      out.textContent = h.out;
      b.appendChild(meta);
      b.appendChild(src);
      b.appendChild(out);
      b.addEventListener('click', function () { openHistoryItem(h); });
      frag.appendChild(b);
    });
    el.historyList.appendChild(frag);
  }

  function openHistoryItem(h) {
    clearTimeout(debounceTimer);
    cancelPending();
    if (state.dir !== h.dir) {
      applyDir(h.dir);
      state.settings.dir = h.dir;
    }
    applyTone(h.tone);
    state.settings.tone = h.tone;
    saveSettings();
    el.input.value = h.src;
    updateCharCount();
    showIdle();
    runTranslate();
  }

  /* ---------- Translation flow ---------- */

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) { /* abaikan */ }
    }
    speaking = false;
    if (el.btnSpeak) el.btnSpeak.textContent = 'Dengerin';
  }

  function cancelPending() {
    state.seq += 1;
    clearTimeout(retryTimer);
    retryTimer = null;
    stopSpeaking();
    state.busy = false;
    updateEnginePill();
  }

  function coolNote(ms) {
    var secs = Math.max(1, Math.ceil(ms / 1000));
    return 'AI gratis lagi cooldown ±' + secs + ' detik. Hasil klasik tetep dipake, nanti otomatis dicoba lagi.';
  }

  function scheduleRetry(waitMs) {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(function () {
      retryTimer = null;
      updateEnginePill();
      var cur = el.input.value.replace(/\r\n?/g, '\n').trim();
      var stillAuto = state.settings.mode === 'auto';
      if (stillAuto && cur && cur === state.last.src && state.last.engine === 'classic' && cooldownLeft() <= 0) {
        runTranslate();
      }
    }, Math.max(1000, waitMs + 400));
  }

  function finishBusy() {
    state.busy = false;
    updateEnginePill();
  }

  function runTranslate() {
    var src = el.input.value.replace(/\r\n?/g, '\n').trim();
    if (!src) {
      cancelPending();
      clearTimeout(debounceTimer);
      showIdle();
      return;
    }
    clearTimeout(debounceTimer);
    clearTimeout(retryTimer);
    retryTimer = null;
    stopSpeaking();

    var seq = ++state.seq;
    var dir = state.dir;
    var tone = state.tone;
    var mode = state.settings.mode;
    state.busy = true;
    updateEnginePill();

    if (mode === 'classic') {
      setBadge('Menerjemahkan…', 'busy');
      setStatus('', '');
      Engine.translateClassic(src, { dir: dir, tone: tone }).then(function (r) {
        if (seq !== state.seq) return;
        showResult(r, { kind: 'classic' });
        finishBusy();
      }).catch(function (e) {
        if (seq !== state.seq) return;
        showError(e);
        finishBusy();
      });
      return;
    }

    if (mode === 'custom') {
      setBadge('AI mikir…', 'busy');
      setStatus('Lagi diterjemahin pakai AI lo…', 'busy');
      Engine.translateAi(src, {
        dir: dir,
        tone: tone,
        provider: 'custom',
        apiKey: state.settings.apiKey,
        baseURL: state.settings.baseUrl,
        model: state.settings.model,
        profile: state.settings.profile
      }).then(function (r) {
        if (seq !== state.seq) return;
        showResult(r, { kind: 'ai' });
        finishBusy();
      }).catch(function (e) {
        if (seq !== state.seq) return;
        showError(e);
        finishBusy();
      });
      return;
    }

    /* mode auto: klasik dulu biar cepet, AI gratis nyusul kalau kuota ada */
    var cd = cooldownLeft();
    var aiPromise = cd <= 0
      ? Engine.translateAi(src, { dir: dir, tone: tone, provider: 'pollinations', profile: state.settings.profile })
          .then(function (r) { return { ok: true, r: r }; }, function (e) { return { ok: false, e: e }; })
      : null;

    setBadge('Menerjemahkan…', 'busy');
    setStatus('', '');

    Engine.translateClassic(src, { dir: dir, tone: tone }).then(function (classic) {
      if (seq !== state.seq) return null;
      if (aiPromise) {
        showResult(classic, {
          kind: 'classic',
          note: 'Hasil klasik udah muncul. AI gratis lagi ngerapiin…',
          noteState: 'busy'
        });
        setBadge('Klasik', 'classic');
        state.busy = true;
        updateEnginePill();
        return aiPromise;
      }
      var left = cooldownLeft();
      showResult(classic, { kind: 'classic', note: coolNote(left) });
      finishBusy();
      scheduleRetry(left);
      return null;
    }, function (classicErr) {
      if (seq !== state.seq) return null;
      if (aiPromise) {
        setBadge('AI mikir…', 'busy');
        setStatus('Mesin klasik lagi nggak nyambung. Nyoba lewat AI gratis dulu…', 'busy');
        return aiPromise.then(function (ai) {
          if (ai.ok) return { ok: true, r: ai.r };
          return { ok: false, classicErr: classicErr };
        });
      }
      showError(classicErr);
      finishBusy();
      return null;
    }).then(function (settled) {
      if (seq !== state.seq) return;
      if (settled === null || settled === undefined) return;
      if (settled.ok) {
        clearCooldown();
        showResult(settled.r, { kind: 'ai' });
        finishBusy();
        return;
      }
      /* AI gagal; kasih tahu user sambil tetep jalanin klasik kalau ada */
      handleAutoAiFailure(settled.e || null, seq, dir, tone);
    });
  }

  function handleAutoAiFailure(aiErr, seq, dir, tone) {
    var src = el.input.value.replace(/\r\n?/g, '\n').trim();
    var e = aiErr && aiErr.e ? aiErr.e : aiErr;
    if (e && e.code === 'FREE_LIMIT') {
      var waitMs = Math.max(5, e.retryAfter || 45) * 1000;
      setCooldown(waitMs);
    }
    /* Ambil ulang hasil klasik buat ditampilin (kalau tadi klasik sukses, ini cuma update catatan) */
    Engine.translateClassic(src, { dir: dir, tone: tone }).then(function (classic) {
      if (seq !== state.seq) return;
      var note;
      if (e && e.code === 'FREE_LIMIT') {
        note = coolNote(cooldownLeft());
      } else if (e && e.code === 'BAD_OUTPUT') {
        note = 'AI gratis ngasih jawaban yang kurang pas, jadi hasil klasik yang dipake.';
      } else {
        note = 'AI gratis lagi nggak bisa dipake, hasil klasik tetep jalan.';
      }
      showResult(classic, { kind: 'classic', note: note });
      finishBusy();
      if (e && e.code === 'FREE_LIMIT') scheduleRetry(cooldownLeft());
    }, function () {
      if (seq !== state.seq) return;
      showError({ code: 'NETWORK' });
      finishBusy();
    });
  }

  /* ---------- Actions ---------- */

  function copyOutput() {
    var text = state.last.out;
    if (!text) return;
    var done = function (ok) {
      showToast(ok ? 'Kesalin! Tinggal paste, coy.' : 'Gagal nyalin otomatis. Coba tahan terus copy manual ya.');
    };
    var fallback = function () {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      done(ok);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else {
      fallback();
    }
  }

  function toggleSpeak() {
    if (!('speechSynthesis' in window) || !state.last.out) return;
    if (speaking) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    var u = new SpeechSynthesisUtterance(state.last.out);
    var lang = DIRS[state.last.dir || state.dir].speechLang;
    u.lang = lang;
    var voices = window.speechSynthesis.getVoices() || [];
    var exact = null;
    var loose = null;
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      var vl = (v.lang || '').toLowerCase();
      if (vl === lang.toLowerCase()) { exact = v; break; }
      if (!loose && vl.slice(0, 2) === lang.slice(0, 2)) loose = v;
    }
    if (exact || loose) u.voice = exact || loose;
    u.rate = 1;
    u.onend = function () { speaking = false; el.btnSpeak.textContent = 'Dengerin'; };
    u.onerror = function () { speaking = false; el.btnSpeak.textContent = 'Dengerin'; };
    speaking = true;
    el.btnSpeak.textContent = 'Stop';
    try { window.speechSynthesis.speak(u); } catch (e) { speaking = false; el.btnSpeak.textContent = 'Dengerin'; }
  }

  /* ---------- Settings modal ---------- */

  function checkedMode() {
    var r = el.modal.querySelector('input[name="engineMode"]:checked');
    return r ? r.value : 'auto';
  }

  function syncCustomFields() {
    el.customFields.hidden = checkedMode() !== 'custom';
  }

  function fillSettingsForm() {
    var s = state.settings;
    var radios = el.modal.querySelectorAll('input[name="engineMode"]');
    Array.prototype.forEach.call(radios, function (r) { r.checked = r.value === s.mode; });
    el.profileText.value = s.profile || '';
    el.aiPreset.value = PRESETS[s.preset] ? s.preset : 'openai';
    el.aiBaseUrl.value = s.baseUrl || '';
    el.aiModel.value = s.model || '';
    el.aiApiKey.value = s.apiKey || '';
    syncCustomFields();
  }

  function openSettings(opener) {
    state.opener = opener || document.activeElement;
    if (!state.opener || state.opener === document.body) state.opener = el.btnSettings;
    fillSettingsForm();
    el.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    window.setTimeout(function () {
      var target = el.modal.querySelector('input[name="engineMode"]:checked') || el.btnCloseSettings;
      if (target) target.focus();
    }, 30);
  }

  function closeSettings() {
    el.modal.hidden = true;
    document.body.style.overflow = '';
    if (state.opener && state.opener.focus) state.opener.focus();
  }

  function saveSettingsForm() {
    var mode = checkedMode();
    var next = Object.assign({}, state.settings, {
      mode: mode,
      profile: el.profileText.value.trim().slice(0, 400),
      preset: PRESETS[el.aiPreset.value] ? el.aiPreset.value : 'custom',
      baseUrl: el.aiBaseUrl.value.trim(),
      model: el.aiModel.value.trim(),
      apiKey: el.aiApiKey.value.trim()
    });
    if (mode === 'custom') {
      if (!next.apiKey) {
        showToast('API key masih kosong. Isi dulu, atau pilih mode lain.');
        el.aiApiKey.focus();
        return;
      }
      if (!/^https?:\/\//i.test(next.baseUrl)) {
        showToast('Base URL harus diawali http:// atau https://');
        el.aiBaseUrl.focus();
        return;
      }
      if (!next.model) {
        var preset = PRESETS[next.preset] || PRESETS.openai;
        next.model = preset.model || 'gpt-4o-mini';
      }
    }
    state.settings = next;
    saveSettings();
    closeSettings();
    updateEnginePill();
    if (el.input.value.trim()) runTranslate();
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    el.input.addEventListener('input', function () {
      updateCharCount();
      clearTimeout(debounceTimer);
      if (!el.input.value.trim()) {
        cancelPending();
        showIdle();
        return;
      }
      debounceTimer = setTimeout(runTranslate, 650);
    });

    el.input.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(debounceTimer);
        runTranslate();
      }
    });

    el.btnClear.addEventListener('click', function () {
      el.input.value = '';
      updateCharCount();
      clearTimeout(debounceTimer);
      cancelPending();
      showIdle();
      el.input.focus();
    });

    dirButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        var next = b.dataset.dir;
        if (!DIRS[next] || next === state.dir) return;
        var cur = el.input.value.replace(/\r\n?/g, '\n').trim();
        var canSwap = !!(state.last.out && state.last.src === cur && state.last.dir === state.dir);
        clearTimeout(debounceTimer);
        cancelPending();
        applyDir(next);
        state.settings.dir = next;
        if (canSwap) {
          /* Tukar arah sambil bawa hasil sebelumnya jadi input baru */
          el.input.value = state.last.out;
          updateCharCount();
          showIdle();
          saveSettings();
          runTranslate();
        } else {
          showIdle();
          saveSettings();
        }
      });
    });

    toneButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        var next = b.dataset.tone;
        if (TONES.indexOf(next) < 0 || next === state.tone) return;
        applyTone(next);
        state.settings.tone = next;
        saveSettings();
        if (el.input.value.trim()) {
          clearTimeout(debounceTimer);
          runTranslate();
        }
      });
    });

    el.btnCopy.addEventListener('click', copyOutput);
    el.btnSpeak.addEventListener('click', toggleSpeak);

    el.btnClearHistory.addEventListener('click', function () {
      state.history = [];
      saveHistory();
      renderHistory();
      showToast('Riwayat udah dibersihin.');
    });

    el.btnSettings.addEventListener('click', function () { openSettings(el.btnSettings); });
    el.enginePill.addEventListener('click', function () { openSettings(el.enginePill); });
    el.btnCloseSettings.addEventListener('click', closeSettings);
    el.btnCancelSettings.addEventListener('click', closeSettings);
    el.btnSaveSettings.addEventListener('click', saveSettingsForm);
    el.modal.querySelector('.modal-backdrop').addEventListener('click', closeSettings);

    el.modal.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'engineMode') syncCustomFields();
    });

    el.aiPreset.addEventListener('change', function () {
      var preset = PRESETS[el.aiPreset.value];
      if (preset && el.aiPreset.value !== 'custom') {
        el.aiBaseUrl.value = preset.baseUrl;
        el.aiModel.value = preset.model;
      }
    });

    el.modal.addEventListener('keydown', function (e) {
      if (el.modal.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSettings();
        return;
      }
      if (e.key !== 'Tab') return;
      var nodes = el.modal.querySelectorAll('button, input, select, textarea');
      var focusables = [];
      Array.prototype.forEach.call(nodes, function (n) {
        if (!n.disabled && n.offsetParent !== null) focusables.push(n);
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    /* Biar tombol Escape di halaman utama nggak bikin apa-apa aneh, dan fokus balik ke input setelah modal ditutup via backdrop */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !el.modal.hidden) {
        closeSettings();
      }
    });
  }

  /* ---------- Init ---------- */

  function init() {
    state.settings = loadSettings();
    state.dir = state.settings.dir;
    state.tone = state.settings.tone;
    state.history = loadHistory();
    bindEvents();
    applyDir(state.dir);
    applyTone(state.tone);
    showIdle();
    renderHistory();
    updateCharCount();
    updateEnginePill();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.getVoices(); } catch (e) { /* abaikan */ }
    }
    /* Refresh warna titik indikator pas cooldown AI berakhir */
    setInterval(function () {
      if (state.settings.mode === 'auto' && !state.busy) updateEnginePill();
    }, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
