/**
 * Self-contained translator — loaded on every translator page.
 */
(function () {
  'use strict';

  const MYMEMORY = 'https://api.mymemory.translated.net/get';
  const MAX_CHUNK = 450;

  const LANG = {"auto-detect / any language":"auto","afrikaans":"af","albanian":"sq","amharic":"am","arabic":"ar","armenian":"hy","azerbaijani":"az","basque":"eu","belarusian":"be","bengali":"bn","bosnian":"bs","bulgarian":"bg","catalan":"ca","cebuano":"ceb","chinese (simplified)":"zh-CN","chinese (traditional)":"zh-TW","corsican":"co","croatian":"hr","czech":"cs","danish":"da","dutch":"nl","english":"en","esperanto":"eo","estonian":"et","finnish":"fi","french":"fr","frisian":"fy","galician":"gl","georgian":"ka","german":"de","greek":"el","gujarati":"gu","haitian creole":"ht","hausa":"ha","hawaiian":"haw","hebrew":"he","hindi":"hi","hmong":"hmn","hungarian":"hu","icelandic":"is","igbo":"ig","indonesian":"id","irish":"ga","italian":"it","japanese":"ja","javanese":"jv","kannada":"kn","kazakh":"kk","khmer":"km","korean":"ko","kurdish":"ku","kyrgyz":"ky","lao":"lo","latin":"la","latvian":"lv","lithuanian":"lt","luxembourgish":"lb","macedonian":"mk","malagasy":"mg","malay":"ms","malayalam":"ml","maltese":"mt","maori":"mi","marathi":"mr","mongolian":"mn","myanmar":"my","nepali":"ne","norwegian":"no","nyanja":"ny","odia":"or","pashto":"ps","persian":"fa","polish":"pl","portuguese":"pt","punjabi":"pa","romanian":"ro","russian":"ru","samoan":"sm","scots gaelic":"gd","serbian":"sr","sesotho":"st","shona":"sn","sindhi":"sd","sinhala":"si","slovak":"sk","slovenian":"sl","somali":"so","spanish":"es","sundanese":"su","swahili":"sw","swedish":"sv","tagalog":"tl","tajik":"tg","tamil":"ta","telugu":"te","thai":"th","turkish":"tr","ukrainian":"uk","urdu":"ur","uyghur":"ug","uzbek":"uz","vietnamese":"vi","welsh":"cy","xhosa":"xh","yiddish":"yi","yoruba":"yo","zulu":"zu","ancient greek":"el","old english":"ang","aramaic":"he","egyptian arabic":"ar","navajo":"nv","creole (haitian)":"ht"};

  function langCode(label) {
    const k = String(label || '').trim().toLowerCase();
    if (LANG[k]) return LANG[k];
    const partial = Object.keys(LANG).find(function (key) {
      return key.indexOf(k) === 0 || k.indexOf(key) === 0;
    });
    return partial ? LANG[partial] : 'en';
  }

  /** Guess source language from script when Auto-detect is selected */
  function detectLang(text) {
    if (/[\u4e00-\u9fff]/.test(text)) return 'zh-CN';
    if (/[\u3040-\u30ff]/.test(text)) return 'ja';
    if (/[\uac00-\ud7af]/.test(text)) return 'ko';
    if (/[\u0600-\u06ff]/.test(text)) return 'ar';
    if (/[\u0400-\u04ff]/.test(text)) return 'ru';
    if (/[\u0900-\u097f]/.test(text)) return 'hi';
    if (/[\u0e00-\u0e7f]/.test(text)) return 'th';
    if (/[\u0370-\u03ff]/.test(text)) return 'el';
    if (/[\u0590-\u05ff]/.test(text)) return 'he';
    if (/[\u0980-\u09ff]/.test(text)) return 'bn';
    if (/[\u0b80-\u0bff]/.test(text)) return 'ta';
    if (/[\u0d80-\u0dff]/.test(text)) return 'si';
    return 'en';
  }

  function selectByName(select, name) {
    if (!select || !name) return null;
    const want = String(name).trim().toLowerCase();
    for (let i = 0; i < select.options.length; i++) {
      const opt = select.options[i];
      const label = (opt.getAttribute('data-label') || opt.textContent || '').trim().toLowerCase();
      if (label === want) {
        select.selectedIndex = i;
        return opt.value;
      }
    }
    return langCode(name);
  }

  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const toName = params.get('to');
    const fromName = params.get('from');
    if (!toName && !fromName) return;

    document.querySelectorAll('.tool-area').forEach(function (area) {
      const srcSel = area.querySelector('#source-lang');
      const tgtSel = area.querySelector('#target-lang');
      if (!srcSel || !tgtSel) return;

      if (toName) {
        selectByName(tgtSel, toName);
        selectByName(srcSel, 'English');
        area.dataset.sourceLang = 'en';
        area.dataset.targetLang = tgtSel.value;
      }
      if (fromName) {
        selectByName(srcSel, fromName);
        selectByName(tgtSel, 'English');
        area.dataset.sourceLang = srcSel.value;
        area.dataset.targetLang = 'en';
      }
    });

    const tool = document.getElementById('tool-area');
    if (tool && !document.body.classList.contains('is-home')) {
      setTimeout(function () { tool.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 100);
    }
  }

  function splitChunks(text) {
    if (text.length <= MAX_CHUNK) return [text];
    const chunks = [];
    let rest = text;
    while (rest.length > MAX_CHUNK) {
      let cut = rest.lastIndexOf('. ', MAX_CHUNK);
      if (cut < MAX_CHUNK / 2) cut = rest.lastIndexOf(' ', MAX_CHUNK);
      if (cut < 1) cut = MAX_CHUNK;
      chunks.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) chunks.push(rest);
    return chunks;
  }

  async function fetchTranslation(text, source, target) {
    const src = source === 'auto' ? 'en' : source;
    const langpair = src + '|' + target;
    const q = encodeURIComponent(text);

    const url = MYMEMORY + '?q=' + q + '&langpair=' + encodeURIComponent(langpair);
    const res = await fetch(url);
    if (!res.ok) throw new Error('Translation service unavailable (' + res.status + ')');
    const data = await res.json();
    const status = data.responseStatus;
    if (status !== 200 && status !== '200') {
      throw new Error(data.responseDetails || 'Translation failed');
    }
    if (data.quotaFinished) {
      throw new Error('Daily translation limit reached. Please try again tomorrow.');
    }
    const translated = data.responseData && data.responseData.translatedText;
    if (!translated || translated === '-') {
      throw new Error('No translation returned. Try shorter text or a different language.');
    }
    const t = String(translated);
    if (
      t.includes('INVALID TARGET LANGUAGE') ||
      t.includes('MYMEMORY WARNING') ||
      t.includes('PLEASE SELECT TWO DISTINCT') ||
      t.includes('QUERY LENGTH LIMIT')
    ) {
      throw new Error('Translation service could not process this text. Try shorter input.');
    }
    return translated;
  }

  async function translateApi(text, source, target) {
    const chunks = splitChunks(text);
    const out = [];
    for (let i = 0; i < chunks.length; i++) {
      out.push(await fetchTranslation(chunks[i], source, target));
    }
    return out.join(' ');
  }

  function applyRules(text, rules) {
    let o = text;
    for (let i = 0; i < rules.length; i++) o = o.replace(rules[i][0], rules[i][1]);
    return o;
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function expandContractions(text) {
    return text
      .replace(/\bcan't\b/gi, 'cannot')
      .replace(/\bwon't\b/gi, 'will not')
      .replace(/\bshan't\b/gi, 'shall not')
      .replace(/\bn't\b/gi, ' not')
      .replace(/\bi'm\b/gi, 'I am')
      .replace(/\byou're\b/gi, 'you are')
      .replace(/\bwe're\b/gi, 'we are')
      .replace(/\bthey're\b/gi, 'they are')
      .replace(/\bit's\b/gi, 'it is')
      .replace(/\bthat's\b/gi, 'that is')
      .replace(/\bwhat's\b/gi, 'what is')
      .replace(/\bwho's\b/gi, 'who is')
      .replace(/\bi've\b/gi, 'I have')
      .replace(/\byou've\b/gi, 'you have')
      .replace(/\bi'll\b/gi, 'I will')
      .replace(/\byou'll\b/gi, 'you will')
      .replace(/\bi'd\b/gi, 'I would')
      .replace(/\byou'd\b/gi, 'you would');
  }

  const PHRASE_TO_ARCHAIC = [
    [/i do not understand what you(?:'re| are) saying/gi, 'I comprehend not thy words, good fellow'],
    [/i don't understand what you(?:'re| are) saying/gi, 'I comprehend not thy words, good fellow'],
    [/thank you(?: very much)?(?: for your help)?/gi, 'I thank thee most heartily for thy aid'],
    [/how are you(?: today)?/gi, 'how farest thou this day'],
    [/hello[,!]?\s*how are you/gi, 'Hail, how farest thou'],
    [/good (?:morning|evening|night)/gi, 'good morrow'],
    [/goodbye|farewell/gi, 'Fare thee well'],
    [/see you later/gi, 'Until we meet again'],
    [/my lord|my lady/gi, 'mine liege'],
    [/very much/gi, 'most heartily'],
    [/because/gi, 'for that'],
    [/before/gi, 'ere'],
    [/between/gi, 'betwixt'],
    [/through/gi, 'throughout'],
    [/until/gi, 'until'],
    [/hello|hi\b/gi, 'Hail'],
    [/yes\b/gi, 'Aye'],
    [/\bno\b/gi, 'Nay'],
  ];

  const PHRASE_TO_MODERN = [
    [/I comprehend not thy words, good fellow/gi, "I don't understand what you're saying"],
    [/I thank thee most heartily for thy aid/gi, 'Thank you for your help'],
    [/Hail, how farest thou this day/gi, 'Hello, how are you today?'],
    [/how farest thou(?: this day)?/gi, 'how are you'],
    [/Fare thee well/gi, 'Goodbye'],
    [/good morrow/gi, 'good morning'],
    [/most heartily/gi, 'very much'],
    [/\bfor that\b/gi, 'because'],
    [/\bere\b/gi, 'before'],
    [/\bbetwixt\b/gi, 'between'],
    [/\bHail\b/gi, 'Hello'],
    [/\bAye\b/gi, 'Yes'],
    [/\bNay\b/gi, 'No'],
    [/Ic þancie þē/gi, 'Thank you'],
    [/Wes þū hāl/gi, 'Hello'],
  ];

  const VOCAB_EARLY = {
    friend: 'good fellow', fellow: 'good fellow', man: 'fellow', woman: 'lady',
    speak: 'speak', said: 'spake', say: 'say', think: 'trow', know: 'wit',
    truly: 'verily', perhaps: 'perchance', maybe: 'perchance', very: 'full',
    also: 'eke', always: 'ever', never: 'ne\'er', again: 'anon', now: 'anon',
    here: 'hither', there: 'thither', where: 'whither', why: 'wherefore',
    enemy: 'foe', battle: 'fray', sword: 'blade', king: 'liege', queen: 'liege lady',
    beautiful: 'fair', ugly: 'ill-favoured', happy: 'glad', sad: 'woebegone',
    help: 'aid', need: 'have need of', want: 'would fain', love: 'love',
    night: 'eve', day: 'day', world: 'world', life: 'life', death: 'death',
    god: 'God', lord: 'lord', lady: 'lady', sir: 'sir', madam: 'madam',
  };

  const VOCAB_MIDDLE = {
    the: 'ye', of: 'o', to: 'unto', from: 'fro', with: 'withal', that: 'that',
    this: 'this', king: 'kyng', knight: 'knyght', church: 'chirche', through: 'thurgh',
    though: 'thogh', daughter: 'doghter', enough: 'ynogh', people: 'peple',
  };

  const VOCAB_ANCIENT = {
    king: 'cyning', warrior: 'cempa', sea: 'sæ', glory: 'þrym', battle: 'guð',
    brave: 'beald', strong: 'strang', listen: 'gehyran', heard: 'gefrunon',
  };

  const PRONOUN_RULES = [
    [/\byou\b/gi, 'thou'], [/\byour\b/gi, 'thy'], [/\byours\b/gi, 'thine'],
    [/\bare\b/gi, 'art'], [/\bdo\b/gi, 'dost'], [/\bdoes\b/gi, 'doth'],
    [/\bdid\b/gi, 'didst'], [/\bhave\b/gi, 'hast'], [/\bhas\b/gi, 'hath'],
    [/\bwill\b/gi, 'shalt'], [/\bshall\b/gi, 'shalt'], [/\bwas\b/gi, 'wast'],
    [/\bwere\b/gi, 'wert'], [/\bcan\b/gi, 'canst'], [/\bcould\b/gi, 'couldst'],
    [/\bmay\b/gi, 'mayest'], [/\bmight\b/gi, 'might'], [/\bmust\b/gi, 'must'],
    [/\bam\b/gi, 'am'], [/\bis\b/gi, 'is'], [/\bmy\b/gi, 'mine'],
    [/\bme\b/gi, 'me'], [/\bwe\b/gi, 'we'], [/\bthey\b/gi, 'they'],
  ];

  const MODERNIZE_RULES = [
    [/\bthou\b/gi, 'you'], [/\bthee\b/gi, 'you'], [/\bthy\b/gi, 'your'], [/\bthine\b/gi, 'yours'],
    [/\bart\b/gi, 'are'], [/\bdost\b/gi, 'do'], [/\bdoth\b/gi, 'does'], [/\bdidst\b/gi, 'did'],
    [/\bhast\b/gi, 'have'], [/\bhath\b/gi, 'has'], [/\bshalt\b/gi, 'will'],
    [/\bwast\b/gi, 'was'], [/\bwert\b/gi, 'were'], [/\bcanst\b/gi, 'can'],
    [/\bcouldst\b/gi, 'could'], [/\bmine\b/gi, 'my'], [/\bunto\b/gi, 'to'],
    [/\bwithal\b/gi, 'with'], [/\bfro\b/gi, 'from'], [/\bperchance\b/gi, 'perhaps'],
    [/\bverily\b/gi, 'truly'], [/\bwherefore\b/gi, 'why'], [/\bhither\b/gi, 'here'],
    [/\bthither\b/gi, 'there'], [/\bwhither\b/gi, 'where'], [/\banon\b/gi, 'soon'],
    [/\bne'er\b/gi, 'never'], [/\beke\b/gi, 'also'], [/\bfoe\b/gi, 'enemy'],
    [/\bfarest\b/gi, 'are'], [/\bcomprehend\b/gi, 'understand'],
  ];

  function replaceWordMap(text, map) {
    let o = text;
    const keys = Object.keys(map).sort(function (a, b) { return b.length - a.length; });
    keys.forEach(function (key) {
      const re = new RegExp('\\b' + escapeRegExp(key) + '\\b', 'gi');
      o = o.replace(re, map[key]);
    });
    return o;
  }

  function addVerbEthEndings(text, formality) {
    if (formality < 4) return text;
    return text.replace(/\b(he|she|it)\s+(\w+?)(ing|ed|es|s)?\b/gi, function (_m, sub, verb, end) {
      if (/^(hath|doth|art|is|was|wast|shall|will)$/i.test(verb)) return _m;
      if (end === 'ing' || end === 'ed') return _m;
      if (/eth$/i.test(verb)) return _m;
      return sub + ' ' + verb + 'eth';
    });
  }

  function applyAncientScript(text) {
    return text
      .replace(/\bth\b/gi, 'þ')
      .replace(/\bTh\b/g, 'Þ')
      .replace(/\bthe\b/gi, 'þe');
  }

  function toArchaic(text, style, opts) {
    const pronouns = opts.pronouns !== false;
    const verbs = opts.verbs !== false;
    const vocab = opts.vocab !== false;
    const formality = typeof opts.formality === 'number' ? opts.formality : 3;

    let o = expandContractions(String(text || '').trim());
    if (!o) return '';

    o = applyRules(o, PHRASE_TO_ARCHAIC);

    if (vocab) o = replaceWordMap(o, VOCAB_EARLY);
    if (vocab && (style === 'middle' || style === 'ancient')) o = replaceWordMap(o, VOCAB_MIDDLE);
    if (vocab && style === 'ancient') o = replaceWordMap(o, VOCAB_ANCIENT);

    if (pronouns || verbs) o = applyRules(o, PRONOUN_RULES);
    if (style === 'simple') o = applyRules(o, PRONOUN_RULES.slice(0, 8));

    if (verbs && formality >= 4) o = addVerbEthEndings(o, formality);

    if (style === 'ancient' && vocab) o = applyAncientScript(o);

    return o.replace(/\s{2,}/g, ' ').replace(/\s+([,.!?;:])/g, '$1').trim();
  }

  function toModern(text, style, opts) {
    let o = String(text || '').trim();
    if (!o) return '';

    o = applyRules(o, PHRASE_TO_MODERN);
    o = applyRules(o, MODERNIZE_RULES);

    if (opts.vocab !== false) {
      const allVocab = Object.assign({}, VOCAB_ANCIENT, VOCAB_MIDDLE, VOCAB_EARLY);
      const inverse = {};
      Object.keys(allVocab).forEach(function (k) {
        const v = allVocab[k];
        if (!inverse[v.toLowerCase()]) inverse[v.toLowerCase()] = k;
      });
      o = replaceWordMap(o, inverse);
    }

    return o.replace(/\s{2,}/g, ' ').replace(/\s+([,.!?;:])/g, '$1').trim();
  }

  function getHomeTranslateOpts() {
    const styleSel = document.getElementById('style-select');
    const formalityEl = document.getElementById('formalitySlider');
    return {
      style: styleSel ? styleSel.value : 'early',
      formality: formalityEl ? parseInt(formalityEl.value, 10) || 3 : 3,
      pronouns: document.getElementById('pronounToggle')?.classList.contains('active') !== false,
      verbs: document.getElementById('verbToggle')?.classList.contains('active') !== false,
      vocab: document.getElementById('vocabToggle')?.classList.contains('active') !== false,
    };
  }

  const FANCY = {
    script: { u: 0x1d49c, l: 0x1d4b6 },
    bold: { u: 0x1d400, l: 0x1d41a },
    italic: { u: 0x1d434, l: 0x1d44e },
    fraktur: { u: 0x1d504, l: 0x1d51e },
    double: { u: 0x1d538, l: 0x1d552 },
    sans: { u: 0x1d5d4, l: 0x1d5ee },
    mono: { u: 0x1d670, l: 0x1d68a },
  };

  function toFancy(text, styleKey) {
    const s = FANCY[styleKey] || FANCY.script;
    return Array.from(text).map(function (ch) {
      const c = ch.codePointAt(0);
      if (c >= 0x41 && c <= 0x5a) return String.fromCodePoint(s.u + (c - 0x41));
      if (c >= 0x61 && c <= 0x7a) return String.fromCodePoint(s.l + (c - 0x61));
      return ch;
    }).join('');
  }

  const DIALECTS = {
    british: [[/\bcolor\b/gi, 'colour'], [/\bapartment\b/gi, 'flat'], [/\belevator\b/gi, 'lift'], [/\btrash\b/gi, 'rubbish'], [/\bthanks\b/gi, 'cheers']],
    southern: [[/\byou all\b/gi, "y'all"], [/\bhello\b/gi, 'howdy'], [/\bgoing to\b/gi, 'fixin to']],
    scottish: [[/\bnot\b/gi, 'nae'], [/\bhello\b/gi, 'awright'], [/\blittle\b/gi, 'wee'], [/\bmy\b/gi, 'ma']],
    australian: [[/\bhello\b/gi, "g'day"], [/\bfriend\b/gi, 'mate'], [/\bthanks\b/gi, 'ta']],
    irish: [[/\bhello\b/gi, 'howya'], [/\bthanks\b/gi, 'fair play'], [/\byes\b/gi, 'aye']],
  };

  function toDialect(text, dialect) {
    return applyRules(text, DIALECTS[dialect] || DIALECTS.british);
  }

  const NAVAJO = {
    hello: "Yá'át'ééh", 'thank you': 'Ahéheeʼ', goodbye: 'Hágoóneeʼ',
    yes: 'Aooʼ', no: 'Doo', water: 'Tó', family: 'Kʼé', friend: 'Shikʼis',
  };

  function toNavajo(text) {
    const key = text.trim().toLowerCase();
    if (NAVAJO[key]) return NAVAJO[key];
    const words = text.split(/\s+/);
    const tr = words.map(function (w) { return NAVAJO[w.toLowerCase()] || w; });
    if (tr.some(function (w, i) { return w !== words[i]; })) return tr.join(' ');
    throw new Error('Navajo: try hello, thank you, goodbye, yes, no, water, family, friend.');
  }

  async function translate(text, opts) {
    const mode = opts.mode || 'translate';
    const source = opts.source || 'en';
    const target = opts.target || 'es';
    const style = opts.style || 'early';
    const dialect = opts.dialect || 'british';

    if (mode === 'fancy') return toFancy(text, opts.fancyStyle || 'script');
    if (mode === 'dialect') return toDialect(text, dialect);
    if (mode === 'archaic' || target === 'ang') {
      return toArchaic(text, style, opts);
    }
    if (target === 'nv') return toNavajo(text);
    if (source === target) return text;
    return translateApi(text, source, target);
  }

  function toggleOn(area, key) {
    const el = area.querySelector('[data-toggle="' + key + '"]');
    return !el || el.classList.contains('active');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function downloadText(text, filename) {
    if (!text || !String(text).trim()) return false;
    downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename || 'translation.txt');
    return true;
  }

  function showOutActions(copyBtn, downloadBtn) {
    [copyBtn, downloadBtn].forEach(function (btn) {
      if (!btn) return;
      btn.style.opacity = '1';
      btn.classList.add('show');
    });
  }

  function hideOutActions(copyBtn, downloadBtn) {
    [copyBtn, downloadBtn].forEach(function (btn) {
      if (!btn) return;
      btn.style.opacity = '0';
      btn.classList.remove('show');
    });
  }

  function bindDownloadBtn(btn, getText, getFilename) {
    if (!btn) return;
    btn.addEventListener('click', function () {
      const text = getText();
      if (!downloadText(text, getFilename())) {
        alert('Nothing to download yet. Translate some text first.');
        return;
      }
      const prev = btn.textContent;
      btn.textContent = '✓ Saved';
      setTimeout(function () { btn.textContent = prev; }, 1600);
    });
  }

  window.downloadText = downloadText;
  window.downloadBlob = downloadBlob;

  function bindTool(area) {
    const root = area;
    const inp = area.querySelector('.comp-input');
    const out = area.querySelector('.comp-output');
    if (!inp || !out) return;

    const charEl = area.querySelector('.comp-char');
    const copyBtn = area.querySelector('.comp-copy');
    const downloadBtn = area.querySelector('.comp-download');
    const errEl = area.querySelector('.comp-error');
    const btn = area.querySelector('.comp-translate');
    if (!btn) return;

    inp.addEventListener('input', function () {
      if (charEl) charEl.textContent = String(inp.value.length);
    });

    const flip = area.querySelector('.comp-flip');
    if (flip) {
      flip.addEventListener('click', function () {
        const tmp = inp.value;
        inp.value = out.value;
        out.value = tmp;
        const s = root.dataset.sourceLang || 'en';
        const t = root.dataset.targetLang || 'es';
        root.dataset.sourceLang = t;
        root.dataset.targetLang = s;
        const srcSel = area.querySelector('#source-lang');
        const tgtSel = area.querySelector('#target-lang');
        if (srcSel && tgtSel) {
          const v = srcSel.value;
          srcSel.value = tgtSel.value;
          tgtSel.value = v;
        }
        if (charEl) charEl.textContent = String(inp.value.length);
      });
    }

    const clear = area.querySelector('.comp-clear');
    if (clear) {
      clear.addEventListener('click', function () {
        inp.value = '';
        out.value = '';
        if (charEl) charEl.textContent = '0';
        hideOutActions(copyBtn, downloadBtn);
        if (errEl) errEl.style.display = 'none';
      });
    }

    btn.addEventListener('click', async function () {
      const text = inp.value.trim();
      if (!text) return;

      let source = root.dataset.sourceLang || 'en';
      let target = root.dataset.targetLang || 'es';
      const mode = root.dataset.mode || 'translate';

      const srcSel = area.querySelector('#source-lang');
      const tgtSel = area.querySelector('#target-lang');
      if (srcSel && srcSel.value) source = srcSel.value;
      if (tgtSel && tgtSel.value) target = tgtSel.value;
      if (source === 'auto') source = detectLang(text);

      const styleSel = area.querySelector('#style-select-c');
      const dialectSel = area.querySelector('#dialect-select-c');
      const fancySel = area.querySelector('#fancy-style-select-c');

      if (errEl) errEl.style.display = 'none';
      const prev = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Translating…';

      try {
        const result = await translate(text, {
          mode: mode,
          source: source,
          target: target,
          style: styleSel ? styleSel.value : 'early',
          dialect: dialectSel ? dialectSel.value : 'british',
          fancyStyle: fancySel ? fancySel.value : 'script',
          pronouns: toggleOn(area, 'pronouns'),
          verbs: toggleOn(area, 'verbs'),
          vocab: toggleOn(area, 'vocab'),
        });
        out.value = result;
        out.removeAttribute('placeholder');
        showOutActions(copyBtn, downloadBtn);
        if (window.saveToHistory) window.saveToHistory('Translation', text, result);
      } catch (e) {
        const msg = (e && e.message) ? e.message : 'Translation failed. Check your connection or disable ad blockers.';
        if (errEl) {
          errEl.textContent = msg;
          errEl.style.display = 'block';
        }
        out.value = '';
        out.placeholder = msg;
        hideOutActions(copyBtn, downloadBtn);
      } finally {
        btn.disabled = false;
        btn.textContent = prev || '✦ Translate';
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        navigator.clipboard.writeText(out.value);
        copyBtn.textContent = '✓ Copied!';
        setTimeout(function () { copyBtn.textContent = '⎘ Copy'; }, 2000);
      });
    }

    bindDownloadBtn(downloadBtn, function () { return out.value; }, function () {
      const tgt = root.dataset.targetLang || 'translation';
      return 'translation-' + tgt + '.txt';
    });

    area.querySelectorAll('.toggle').forEach(function (t) {
      t.addEventListener('click', function () { t.classList.toggle('active'); });
    });

    const advToggle = area.querySelector('#advancedToggle2');
    const advContent = area.querySelector('#advancedContent2');
    const advArrow = area.querySelector('#advancedArrow2');
    if (advToggle && advContent) {
      advToggle.addEventListener('click', function () {
        const open = advContent.classList.toggle('open');
        advToggle.classList.toggle('open', open);
        if (advArrow) advArrow.style.transform = open ? 'rotate(90deg)' : '';
      });
    }
  }

  function getMeaningLangCode() {
    const sel = document.getElementById('meaning-lang-select');
    return sel && sel.value ? String(sel.value) : '';
  }

  function getMeaningLangLabel() {
    const sel = document.getElementById('meaning-lang-select');
    if (!sel || !sel.value) return '';
    const opt = sel.options[sel.selectedIndex];
    return opt ? String(opt.textContent || '').trim() : '';
  }

  function hideMeaningBlock() {
    const block = document.getElementById('meaning-block');
    const textEl = document.getElementById('meaning-block-text');
    if (block) block.hidden = true;
    if (textEl) textEl.textContent = '';
  }

  async function updateMeaningBlock(modernText) {
    const code = getMeaningLangCode();
    const block = document.getElementById('meaning-block');
    const labelEl = document.getElementById('meaning-block-label');
    const textEl = document.getElementById('meaning-block-text');
    if (!block || !textEl) return;

    if (!code) {
      hideMeaningBlock();
      return;
    }

    const label = getMeaningLangLabel() || code;
    if (labelEl) labelEl.textContent = 'In ' + label + ' (what it says)';

    const modern = String(modernText || '').trim();
    if (!modern) {
      hideMeaningBlock();
      return;
    }

    block.hidden = false;
    textEl.textContent = 'Translating…';
    try {
      const meaning = await translateApi(modern, 'en', code);
      textEl.textContent = meaning;
    } catch (e) {
      textEl.textContent = (e && e.message) ? e.message : 'Could not load meaning in ' + label + '.';
    }
  }

  async function runHomepageTranslation(optionalText) {
    const inp = document.getElementById('input-text');
    const out = document.getElementById('output-text');
    const btn = document.getElementById('translateBtn');
    if (!inp || !out) throw new Error('Translator not ready. Open the Text tab and try again.');

    if (optionalText != null) {
      const max = inp.maxLength > 0 ? inp.maxLength : 5000;
      inp.value = String(optionalText).trim().slice(0, max);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const text = inp.value.trim();
    if (!text) throw new Error('No text to translate. Upload a file or type text first.');

    const opts = getHomeTranslateOpts();
    const flipped = document.body.dataset.homeFlipped === '1';
    const prev = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Translating…';
    }
    try {
      let result;
      if (flipped) {
        result = toModern(text, opts.style, opts);
      } else {
        result = toArchaic(text, opts.style, opts);
      }
      out.value = result;
      const copyBtn = document.getElementById('copyBtn');
      const downloadBtn = document.getElementById('downloadBtn');
      showOutActions(copyBtn, downloadBtn);
      if (window.saveToHistory) {
        window.saveToHistory(flipped ? 'modern' : opts.style, text, result);
      }
      await updateMeaningBlock(flipped ? result : text);
      return result;
    } catch (e) {
      out.value = '';
      out.placeholder = (e && e.message) || 'Translation failed';
      hideOutActions(document.getElementById('copyBtn'), document.getElementById('downloadBtn'));
      hideMeaningBlock();
      throw e;
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prev || '✦ Translate';
      }
    }
  }

  window.runHomeTranslate = runHomepageTranslation;

  async function getHomeTranslationText(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) throw new Error('No text to translate.');
    const opts = getHomeTranslateOpts();
    const flipped = document.body.dataset.homeFlipped === '1';
    if (flipped) return toModern(trimmed, opts.style, opts);
    return toArchaic(trimmed, opts.style, opts);
  }

  window.getHomeTranslation = getHomeTranslationText;

  /** Homepage tool uses #input-text / #output-text */
  function bindHomepageTool() {
    const inp = document.getElementById('input-text');
    const out = document.getElementById('output-text');
    const btn = document.getElementById('translateBtn');
    if (!inp || !out || !btn) return;

    const charCount = document.getElementById('charCount');
    inp.addEventListener('input', function () {
      if (charCount) charCount.textContent = String(inp.value.length);
    });

    btn.addEventListener('click', function () {
      runHomepageTranslation().catch(function () {});
    });

    const meaningSel = document.getElementById('meaning-lang-select');
    meaningSel?.addEventListener('change', function () {
      const inp = document.getElementById('input-text');
      const out = document.getElementById('output-text');
      if (!inp || !out || !out.value.trim()) {
        hideMeaningBlock();
        return;
      }
      const flipped = document.body.dataset.homeFlipped === '1';
      updateMeaningBlock(flipped ? out.value : inp.value).catch(function () {});
    });

    const copyBtn = document.getElementById('copyBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        navigator.clipboard.writeText(out.value);
        copyBtn.textContent = '✓ Copied';
        setTimeout(function () { copyBtn.textContent = '⎘ Copy'; }, 1600);
      });
    }
    bindDownloadBtn(downloadBtn, function () { return out.value; }, function () {
      const styleSel = document.getElementById('style-select');
      const style = styleSel ? styleSel.value : 'old-english';
      return 'translator-old-english-' + style + '.txt';
    });
  }

  function init() {
    applyUrlParams();
    document.querySelectorAll('.tool-area').forEach(bindTool);
    bindHomepageTool();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
