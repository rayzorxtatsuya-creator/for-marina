/* ============================================================
   Наш сайт: состояние, отрисовка, галерея, письмо, настройки
   ============================================================ */
(() => {
  'use strict';

  const D = window.LOVE_DEFAULTS;
  const DATA = window.LOVE_DATA;
  const PLACEHOLDERS = Array.isArray(window.LOVE_PLACEHOLDERS) ? window.LOVE_PLACEHOLDERS : [];
  const PH = window.LovePhotos;
  const HEARTS = window.LoveHearts;
  const STORAGE_KEY = 'love-site-state-v1';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const byId = (id) => document.getElementById(id);
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Элементы ---------- */
  const els = {
    navWrap: $('.nav-wrap'),
    navLinks: $$('.nav-links a'),
    brandNames: $$('.brand-names'),
    brandHis: byId('brand-his'), brandHer: byId('brand-her'),
    heroHis: byId('hero-his'), heroHer: byId('hero-her'), heroTitle: byId('hero-title'),
    heroTogetherText: byId('hero-together-text'),
    footerHis: byId('footer-his'), footerHer: byId('footer-her'), footerFor: byId('footer-for'),
    heroHeart: byId('hero-heart'), heartPhrase: byId('heart-phrase'),
    heartsCount: byId('hearts-count'), heartsLabel: byId('hearts-label'), heartsPill: $('.heart-counter'),
    statDays: byId('stat-days'), statDaysSub: byId('stat-days-sub'), statClock: byId('stat-clock'),
    statHearts: byId('stat-hearts'), statReasons: byId('stat-reasons'),
    marqueeTrack: byId('marquee-track'),
    galleryGrid: byId('gallery-grid'), galleryAdd: byId('gallery-add'), galleryHint: byId('gallery-hint'),
    reasonsGrid: byId('reasons-grid'),
    envelope: byId('envelope'), openLetter: byId('open-letter'), openLetterHero: byId('open-letter-hero'),
    letterModal: byId('letter-modal'), letterDate: byId('letter-date'), letterTitle: byId('letter-modal-title'),
    letterBody: byId('letter-body'), letterSign: byId('letter-sign'), letterHearts: byId('letter-hearts'),
    ctaHearts: byId('cta-hearts'),
    settingsOpen: byId('settings-open'), settingsOpen2: byId('settings-open-2'),
    drawer: byId('settings-drawer'), drawerOverlay: byId('drawer-overlay'), drawerClose: byId('settings-close'),
    inputHis: byId('input-his'), inputHer: byId('input-her'), inputDate: byId('input-date'),
    inputReasons: byId('input-reasons'), inputLetter: byId('input-letter'), inputSign: byId('input-sign'),
    photoManager: byId('photo-manager'), photoManagerHint: byId('photo-manager-hint'),
    drawerAddPhoto: byId('drawer-add-photo'), resetText: byId('reset-text'), resetAll: byId('reset-all'),
    saveStatus: byId('save-status'), photoInput: byId('photo-input'),
    lightbox: byId('lightbox'), lightboxImg: byId('lightbox-img'), lightboxCaption: byId('lightbox-caption'),
    lightboxCounter: byId('lightbox-counter'), lightboxPrev: byId('lightbox-prev'), lightboxNext: byId('lightbox-next'),
    confirmModal: byId('confirm-modal'), confirmCancel: byId('confirm-cancel'), confirmOk: byId('confirm-ok'),
    toast: byId('toast')
  };

  /* ---------- Состояние и localStorage ---------- */
  function cloneDefaults() {
    return {
      his: D.his, her: D.her, startDate: D.startDate, hearts: D.hearts,
      reasons: D.reasons.slice(), letter: D.letter, sign: D.sign
    };
  }

  function sanitizeState(raw) {
    const base = cloneDefaults();
    if (!raw || typeof raw !== 'object') return base;
    if (typeof raw.his === 'string') base.his = raw.his.slice(0, 18);
    if (typeof raw.her === 'string') base.her = raw.her.slice(0, 18);
    if (typeof raw.startDate === 'string' && (raw.startDate === '' || /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate))) base.startDate = raw.startDate;
    const hearts = Number(raw.hearts);
    if (Number.isFinite(hearts)) base.hearts = Math.max(0, Math.min(999999999, Math.floor(hearts)));
    if (Array.isArray(raw.reasons)) {
      base.reasons = raw.reasons.filter((r) => typeof r === 'string').map((r) => r.trim()).filter(Boolean).slice(0, 8);
    }
    if (typeof raw.letter === 'string' && raw.letter.trim()) base.letter = raw.letter;
    if (typeof raw.sign === 'string') base.sign = raw.sign.slice(0, 40);
    return base;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? sanitizeState(JSON.parse(raw)) : cloneDefaults();
    } catch (err) {
      return cloneDefaults();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn('Настройки не сохраняются в localStorage:', err);
      return false;
    }
  }

  let state = loadState();
  let photos = [];
  let photosBusy = false;
  let toastTimer = null;

  /* ---------- Вспомогательные функции ---------- */
  function plural(n, forms) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  const nf = new Intl.NumberFormat('ru-RU');
  const fmt = (n) => nf.format(Number(n) || 0);
  const pad2 = (n) => String(n).padStart(2, '0');

  const GENERIC_HER = ['Ты', 'Она', 'Любимая', 'Девушка'];

  function getNames() {
    const his = (state.his || '').trim() || D.his;
    const her = (state.her || '').trim() || D.her;
    return { his, her, customHis: his !== D.his, customHer: !GENERIC_HER.includes(her) };
  }

  function getReasons() {
    return state.reasons.map((r) => r.trim()).filter(Boolean).slice(0, 8);
  }

  function toast(message, duration = 3400) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-visible'), duration);
  }
  document.addEventListener('love:toast', (e) => {
    const message = e.detail && e.detail.message;
    if (message) toast(message);
  });

  function showSaveStatus(text, ok) {
    els.saveStatus.textContent = text || '';
    els.saveStatus.classList.toggle('is-saved', Boolean(ok && text));
  }

  function bump(node) {
    if (!node) return;
    node.classList.remove('is-bumped');
    void node.offsetWidth;
    node.classList.add('is-bumped');
    window.setTimeout(() => node.classList.remove('is-bumped'), 480);
  }

  /* ---------- Имена ---------- */
  function renderNames() {
    const { his, her, customHer } = getNames();
    els.brandHis.textContent = his;
    els.brandHer.textContent = her;
    els.heroHis.textContent = his;
    els.heroHer.textContent = her;
    els.footerHis.textContent = his;
    els.footerHer.textContent = her;
    els.footerFor.textContent = customHer ? `для тебя, ${her}` : 'для самой любимой';

    const total = his.length + her.length;
    let titleScale = 1;
    if (total > 20) titleScale = 0.4;
    else if (total > 13) titleScale = 0.52;
    else if (total > 9) titleScale = 0.64;
    else if (total > 6) titleScale = 0.78;
    els.heroTitle.style.setProperty('--title-scale', String(titleScale));

    const brandScale = total <= 12 ? 1 : (total <= 20 ? 0.82 : 0.66);
    document.documentElement.style.setProperty('--brand-scale', String(brandScale));
    document.title = `${his} ♥ ${her} — наша маленькая вселенная`;
  }

  /* ---------- Бегущая строка ---------- */
  function makeHeartIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#icon-heart');
    svg.appendChild(use);
    return svg;
  }

  function renderMarquee() {
    const { her, customHer } = getNames();
    const phrases = DATA.marquee.slice();
    if (customHer) phrases.splice(2, 0, `люблю тебя, ${her}`);
    const loop = phrases.concat(phrases);
    const frag = document.createDocumentFragment();
    for (let g = 0; g < 2; g++) {
      const group = document.createElement('div');
      group.className = 'marquee-group';
      group.setAttribute('aria-hidden', g === 0 ? 'false' : 'true');
      loop.forEach((text) => {
        const item = document.createElement('span');
        item.className = 'marquee-item';
        const label = document.createElement('span');
        label.textContent = text;
        item.append(label, makeHeartIcon());
        group.appendChild(item);
      });
      frag.appendChild(group);
    }
    els.marqueeTrack.replaceChildren(frag);
  }

  /* ---------- Сердечки ---------- */
  function renderHearts(animate) {
    const n = Math.max(0, Math.floor(Number(state.hearts) || 0));
    els.heartsCount.textContent = fmt(n);
    els.statHearts.textContent = fmt(n);
    els.heartsLabel.textContent = plural(n, ['сердечко уже подарено', 'сердечка уже подарено', 'сердечек уже подарено']);
    if (animate) {
      bump(els.heartsPill);
      bump(els.statHearts);
    }
  }

  function addHearts(n) {
    state.hearts = Math.max(0, Math.min(999999999, (Number(state.hearts) || 0) + n));
    renderHearts(true);
    saveState();
  }

  const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-heart"></use></svg>';
  const PLUS_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-plus"></use></svg>';
  const TRASH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-trash"></use></svg>';
  const CLOSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-close"></use></svg>';

  const lastPhrases = [];
  function pickPhrase() {
    const { her, customHer } = getNames();
    let pool = DATA.phrases.slice();
    if (customHer) {
      pool = pool.concat(DATA.phrasesWithHer.map((p) => p.replace(/\{her\}/g, her)));
    }
    let phrase = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (pool.length > 1 && lastPhrases.includes(phrase) && guard++ < 8) {
      phrase = pool[Math.floor(Math.random() * pool.length)];
    }
    lastPhrases.push(phrase);
    if (lastPhrases.length > 4) lastPhrases.shift();
    return phrase;
  }

  let phraseTimer = null;
  function onHeroHeart() {
    addHearts(1);
    if (HEARTS) {
      HEARTS.burstFromElement(els.heroHeart, 28, { power: 1.12, gravity: 370, sizeScale: 1.06, lifeScale: 1.05 });
    }
    els.heroHeart.classList.remove('is-bursting');
    void els.heroHeart.offsetWidth;
    els.heroHeart.classList.add('is-bursting');
    window.setTimeout(() => els.heroHeart.classList.remove('is-bursting'), 620);

    els.heartPhrase.textContent = pickPhrase();
    els.heartPhrase.classList.remove('is-visible');
    void els.heartPhrase.offsetWidth;
    els.heartPhrase.classList.add('is-visible');
    window.clearTimeout(phraseTimer);
    phraseTimer = window.setTimeout(() => els.heartPhrase.classList.remove('is-visible'), 2700);
  }

  /* ---------- Причины ---------- */
  function renderReasons() {
    const list = getReasons();
    els.statReasons.textContent = fmt(list.length);
    els.reasonsGrid.replaceChildren();

    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'reasons-empty reveal';
      empty.textContent = 'Пока здесь пусто. Добавьте причины в настройках — и они появятся на этих карточках ♥';
      els.reasonsGrid.appendChild(empty);
      observeNewReveals(els.reasonsGrid);
      return;
    }

    const frag = document.createDocumentFragment();
    list.forEach((text, i) => {
      const palette = DATA.reasonPalettes[i % DATA.reasonPalettes.length];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'reason-card reveal';
      card.style.setProperty('--c1', palette[0]);
      card.style.setProperty('--c2', palette[1]);
      card.style.transitionDelay = `${Math.min(i, 5) * 70}ms`;
      card.setAttribute('aria-pressed', 'false');
      const spoken = text.replace(/[.!?…]+$/, '');
      card.setAttribute('aria-label', `Причина ${i + 1}: ${spoken}. Нажмите, чтобы перевернуть карточку.`);

      const inner = document.createElement('span'); inner.className = 'reason-inner';
      const front = document.createElement('span'); front.className = 'reason-face reason-front';
      const num = document.createElement('span'); num.className = 'reason-num'; num.textContent = `№ ${String(i + 1).padStart(2, '0')}`;
      const icon = document.createElement('span'); icon.className = 'reason-icon'; icon.innerHTML = HEART_SVG;
      const frontText = document.createElement('span'); frontText.className = 'reason-front-text'; frontText.textContent = 'причина любить';
      const hint = document.createElement('span'); hint.className = 'reason-flip-hint'; hint.textContent = 'открыть';
      front.append(num, icon, frontText, hint);

      const back = document.createElement('span'); back.className = 'reason-face reason-back';
      const quote = document.createElement('span'); quote.className = 'reason-quote'; quote.setAttribute('aria-hidden', 'true'); quote.textContent = '“';
      const textEl = document.createElement('span'); textEl.className = 'reason-text'; textEl.textContent = text;
      const sign = document.createElement('span'); sign.className = 'reason-sign'; sign.textContent = 'люблю ♥';
      back.append(quote, textEl, sign);

      inner.append(front, back);
      card.appendChild(inner);
      frag.appendChild(card);
    });
    els.reasonsGrid.appendChild(frag);
    observeNewReveals(els.reasonsGrid);
  }

  /* ---------- Письмо ---------- */
  function parseLetter() {
    const source = ((state.letter || '').replace(/\r\n/g, '\n').trim()) || D.letter;
    const lines = source.split('\n');
    const title = (lines.shift() || '').trim() || 'Любимая,';
    const rest = lines.join('\n').trim();
    const paragraphs = rest
      ? rest.split(/\n\s*\n/).map((p) => p.replace(/\n+$/g, '').trim()).filter(Boolean)
      : [];
    return { title, paragraphs };
  }

  function formatToday() {
    const now = new Date();
    try {
      return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch (err) {
      return now.toLocaleDateString();
    }
  }

  function renderLetterContent() {
    const { title, paragraphs } = parseLetter();
    els.letterTitle.textContent = title;
    els.letterBody.replaceChildren(...paragraphs.map((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    }));
    els.letterSign.textContent = (state.sign || '').trim() || D.sign;
    els.letterDate.textContent = `сегодня · ${formatToday()}`;
  }

  /* ---------- Время вместе ---------- */
  function getStartDate() {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(state.startDate || '');
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function updateTime() {
    const start = getStartDate();
    if (!start) {
      els.statDays.textContent = '∞';
      els.statDaysSub.textContent = 'дней — и это только начало';
      els.statClock.textContent = '';
      els.heroTogetherText.textContent = 'Вместе уже ∞ дней';
      return;
    }
    const now = new Date();
    const diff = now.getTime() - start.getTime();
    if (diff < 0) {
      els.statDays.textContent = '0';
      els.statDaysSub.textContent = 'дней — всё самое лучшее ещё впереди';
      els.statClock.textContent = '';
      els.heroTogetherText.textContent = 'Совсем скоро наша дата ♥';
      return;
    }
    const days = Math.floor(diff / 86400000);
    const rest = diff % 86400000;
    const hours = Math.floor(rest / 3600000);
    const minutes = Math.floor((rest % 3600000) / 60000);
    const seconds = Math.floor((rest % 60000) / 1000);
    els.statDays.textContent = fmt(days);
    els.statDaysSub.textContent = `${plural(days, ['день', 'дня', 'дней'])} — и это только начало`;
    els.statClock.textContent = `и ещё ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
    els.heroTogetherText.textContent = days === 0
      ? 'Наш первый день вместе ♥'
      : `Вместе уже ${fmt(days)} ${plural(days, ['день', 'дня', 'дней'])}`;
  }

  let clockTimer = null;
  function startClock() {
    if (clockTimer) window.clearInterval(clockTimer);
    updateTime();
    clockTimer = window.setInterval(updateTime, 1000);
  }

  /* ---------- Галерея ---------- */
  function makeTape() {
    const tape = document.createElement('span');
    tape.className = 'polaroid-tape';
    tape.setAttribute('aria-hidden', 'true');
    return tape;
  }

  function applyPolaroidStyle(node, index, ratio) {
    node.style.setProperty('--tilt', `${DATA.tilts[index % DATA.tilts.length]}deg`);
    node.style.setProperty('--ratio', ratio || DATA.ratios[index % DATA.ratios.length]);
    node.style.setProperty('--tape', DATA.tapes[index % DATA.tapes.length]);
    node.style.setProperty('--tape-tilt', `${DATA.tapeTilts[index % DATA.tapeTilts.length]}deg`);
  }

  function buildPhotoCard(photo, index) {
    const caption = (photo.caption || '').trim() || 'наш момент';
    const article = document.createElement('article');
    article.className = 'polaroid photo-card';
    article.dataset.index = String(index);
    applyPolaroidStyle(article, index);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'polaroid-btn';
    button.setAttribute('aria-label', `Открыть фото: ${caption}`);

    const imgWrap = document.createElement('span');
    imgWrap.className = 'polaroid-img';
    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = caption;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', () => imgWrap.classList.add('is-broken'), { once: true });
    const badge = document.createElement('span');
    badge.className = 'polaroid-badge';
    badge.innerHTML = HEART_SVG;
    imgWrap.append(img, badge);

    const cap = document.createElement('span');
    cap.className = 'polaroid-caption';
    const capText = document.createElement('span');
    capText.textContent = caption;
    const capHeart = document.createElement('span');
    capHeart.className = 'polaroid-caption-heart';
    capHeart.setAttribute('aria-hidden', 'true');
    capHeart.textContent = '♥';
    cap.append(capText, capHeart);

    button.append(imgWrap, cap);
    article.append(makeTape(), button);
    return article;
  }

  const PLACEHOLDER_RATIOS = ['4 / 5', '3 / 4', '1 / 1', '4 / 5', '3 / 4', '4 / 5', '1 / 1', '3 / 4'];

  function buildPlaceholderCard(slotIndex) {
    const art = PLACEHOLDERS[slotIndex % PLACEHOLDERS.length] || { svg: '' };
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'polaroid polaroid-empty';
    button.dataset.slot = String(slotIndex);
    button.setAttribute('aria-label', 'Добавить ваше фото на это место');
    applyPolaroidStyle(button, slotIndex, PLACEHOLDER_RATIOS[slotIndex % PLACEHOLDER_RATIOS.length]);

    const artWrap = document.createElement('span');
    artWrap.className = 'placeholder-art';
    artWrap.innerHTML = art.svg;
    const label = document.createElement('span');
    label.className = 'ph-label';
    label.innerHTML = `${PLUS_SVG}<span class="ph-label-full">Добавить фото</span><span class="ph-label-short">Добавить</span>`;
    artWrap.appendChild(label);

    const cap = document.createElement('span');
    cap.className = 'polaroid-caption';
    const capText = document.createElement('span');
    capText.textContent = DATA.placeholderCaptions[slotIndex % DATA.placeholderCaptions.length];
    const capHeart = document.createElement('span');
    capHeart.className = 'polaroid-caption-heart';
    capHeart.setAttribute('aria-hidden', 'true');
    capHeart.textContent = '♡';
    cap.append(capText, capHeart);

    button.append(makeTape(), artWrap, cap);
    return button;
  }

  function renderGallery() {
    const frag = document.createDocumentFragment();
    photos.forEach((photo, index) => frag.appendChild(buildPhotoCard(photo, index)));
    const emptyCount = Math.max(0, DATA.emptySlotCount - photos.length);
    for (let s = 0; s < emptyCount; s++) frag.appendChild(buildPlaceholderCard(photos.length + s));
    els.galleryGrid.replaceChildren(frag);
    els.galleryHint.hidden = photos.length >= DATA.emptySlotCount;
  }

  /* ---------- Фото: загрузка, подписи, удаление ---------- */
  function updatePhotoHint() {
    let text;
    if (PH.getMode() === 'server') {
      text = 'Фото сохраняются в папку photos/ на этом компьютере — они останутся на месте после перезапуска.';
    } else if (!PH.isIdbAvailable()) {
      text = 'Браузер не разрешил хранилище, поэтому фото сохранятся только до перезагрузки страницы. Запустите сайт через start.bat, чтобы фото сохранялись в папку photos/.';
    } else if (location.protocol === 'file:') {
      text = 'Сейчас сайт открыт как файл, поэтому фото сохраняются в этом браузере. Запустите start.bat — и они будут сохраняться в папку photos/ на компьютере.';
    } else {
      text = 'Фото сохраняются в этом браузере (IndexedDB) и будут видны только на этом устройстве. Чтобы фото сохранялись в папку photos/, запустите сайт через start.bat.';
    }
    els.photoManagerHint.textContent = text;
  }

  function renderPhotoManager() {
    const managed = photos.filter((p) => p.managed);
    const staticCount = photos.length - managed.length;
    els.photoManager.replaceChildren();

    if (!managed.length) {
      const empty = document.createElement('p');
      empty.className = 'pm-empty';
      empty.textContent = 'Пока нет добавленных фото. Нажмите «Добавить фото» — можно выбрать сразу несколько.';
      els.photoManager.appendChild(empty);
    }

    managed.forEach((photo) => {
      const item = document.createElement('div');
      item.className = 'pm-item';
      item.dataset.key = photo.key;

      const thumb = document.createElement('img');
      thumb.className = 'pm-thumb';
      thumb.src = photo.src;
      thumb.alt = '';
      thumb.loading = 'lazy';

      const fields = document.createElement('div');
      fields.className = 'pm-fields';
      const inputId = `pm-caption-${String(photo.key).replace(/[^a-zA-Z0-9_-]/g, '')}`;
      const label = document.createElement('label');
      label.textContent = 'Подпись к фото';
      label.htmlFor = inputId;
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'pm-caption';
      input.id = inputId;
      input.maxLength = 70;
      input.value = photo.caption || '';
      input.placeholder = 'например, наш первый закат';
      input.autocomplete = 'off';
      input.addEventListener('input', () => {
        photo.caption = input.value.slice(0, 70);
        scheduleCaptionSave(photo, photo.caption);
        scheduleGalleryRender();
        showSaveStatus('Сохранено ♥', true);
      });
      fields.append(label, input);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn pm-delete';
      del.setAttribute('aria-label', `Удалить фото «${(photo.caption || 'без подписи').trim() || 'без подписи'}»`);
      del.innerHTML = TRASH_SVG;
      del.addEventListener('click', () => handleDeletePhoto(photo));

      item.append(thumb, fields, del);
      els.photoManager.appendChild(item);
    });

    if (staticCount > 0) {
      const note = document.createElement('p');
      note.className = 'pm-readonly-note';
      note.textContent = `На стенке уже есть фото из фотоплёнки сайта: ${staticCount}. Они показываются, но не редактируются здесь.`;
      els.photoManager.appendChild(note);
    }
    updatePhotoHint();
  }

  const captionTimers = new Map();
  function scheduleCaptionSave(photo, caption) {
    window.clearTimeout(captionTimers.get(photo.key));
    captionTimers.set(photo.key, window.setTimeout(async () => {
      captionTimers.delete(photo.key);
      try {
        await PH.updateCaption(photo, caption);
      } catch (err) {
        console.warn('Не удалось сохранить подпись:', err);
        toast((err && err.message) || 'Не удалось сохранить подпись');
      }
    }, 350));
  }

  let galleryRenderTimer = null;
  function scheduleGalleryRender() {
    window.clearTimeout(galleryRenderTimer);
    galleryRenderTimer = window.setTimeout(() => renderGallery(), 140);
  }

  async function reloadPhotos() {
    try {
      photos = await PH.loadAll();
    } catch (err) {
      console.warn('Не удалось загрузить фотографии:', err);
      photos = [];
    }
  }

  function openPhotoPicker() {
    if (photosBusy) {
      toast('Секундочку, фото ещё обрабатывается…');
      return;
    }
    if (photos.length >= DATA.maxPhotos) {
      toast(`На стенке уже максимум фото (${DATA.maxPhotos}). Удалите лишние в настройках.`);
      return;
    }
    els.photoInput.click();
  }

  function setUploadBusy(busy) {
    els.galleryAdd.disabled = busy;
    els.drawerAddPhoto.disabled = busy;
    els.galleryGrid.setAttribute('aria-busy', String(busy));
  }

  async function handleFiles(fileList) {
    if (photosBusy) return;
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if (photos.length >= DATA.maxPhotos) {
      toast(`На стенке уже максимум фото (${DATA.maxPhotos}). Удалите лишние в настройках.`);
      return;
    }

    const slots = DATA.maxPhotos - photos.length;
    const chosen = files.slice(0, slots);
    const extra = files.length - chosen.length;
    const startCount = photos.length;
    let added = 0;
    let failed = 0;
    let lastError = '';

    photosBusy = true;
    setUploadBusy(true);
    toast(chosen.length > 1 ? `Добавляю фото (${chosen.length})…` : 'Добавляю фото…', 1500);

    try {
      for (const file of chosen) {
        try {
          const dataUrl = await PH.processImage(file);
          const caption = DATA.photoCaptions[(startCount + added) % DATA.photoCaptions.length];
          await PH.add(dataUrl, caption);
          added++;
        } catch (err) {
          failed++;
          lastError = (err && err.message) || 'не удалось добавить фото';
          console.warn('Ошибка загрузки фото:', file && file.name, err);
        }
      }
      await reloadPhotos();
    } finally {
      photosBusy = false;
      setUploadBusy(false);
    }

    renderGallery();
    renderPhotoManager();

    const parts = [];
    if (added > 0) parts.push(added > 1 ? `Добавлено фото: ${added} ♥` : 'Фото добавлено ♥');
    if (failed > 0) parts.push(`Не получилось: ${failed}${lastError ? ` (${lastError})` : ''}`);
    if (extra > 0) parts.push(`Лимит — ${DATA.maxPhotos} фото`);
    if (parts.length) toast(parts.join(' · '), failed > 0 ? 6000 : 3600);
  }

  async function handleDeletePhoto(photo) {
    if (photosBusy) return;
    photosBusy = true;
    window.clearTimeout(captionTimers.get(photo.key));
    captionTimers.delete(photo.key);
    try {
      await PH.remove(photo);
      await reloadPhotos();
      renderGallery();
      renderPhotoManager();
      toast('Фото удалено');
    } catch (err) {
      console.warn('Не удалось удалить фото:', err);
      toast((err && err.message) || 'Не удалось удалить фото', 5000);
    } finally {
      photosBusy = false;
    }
  }

  /* ---------- Просмотр фото (лайтбокс) ---------- */
  let lightboxIndex = 0;
  let focusBeforeLightbox = null;

  function renderLightbox() {
    const photo = photos[lightboxIndex];
    if (!photo) return;
    const caption = (photo.caption || '').trim() || 'наш момент';
    els.lightboxImg.src = photo.src;
    els.lightboxImg.alt = caption;
    els.lightboxCaption.textContent = caption;
    els.lightboxCounter.textContent = `${lightboxIndex + 1} / ${photos.length}`;
    const single = photos.length < 2;
    els.lightboxPrev.disabled = single;
    els.lightboxNext.disabled = single;
  }

  function openLightbox(index) {
    if (!photos.length) return;
    lightboxIndex = ((index % photos.length) + photos.length) % photos.length;
    focusBeforeLightbox = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    renderLightbox();
    els.lightbox.classList.toggle('is-single', photos.length < 2);
    els.lightbox.hidden = false;
    syncBodyLock();
    const closeBtn = $('.lightbox-close', els.lightbox);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function stepLightbox(dir) {
    if (photos.length < 2) return;
    lightboxIndex = (lightboxIndex + dir + photos.length) % photos.length;
    renderLightbox();
    if (!reducedMotion() && els.lightboxImg.animate) {
      els.lightboxImg.animate(
        [{ opacity: 0.35, transform: 'scale(0.985)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 280, easing: 'cubic-bezier(0.22, 0.72, 0.2, 1)' }
      );
    }
  }

  function closeLightbox() {
    if (els.lightbox.hidden) return;
    els.lightbox.hidden = true;
    syncBodyLock();
    restoreFocus(focusBeforeLightbox);
    focusBeforeLightbox = null;
  }

  /* ---------- Письмо: конверт и модальное окно ---------- */
  let focusBeforeLetter = null;
  let letterOpenTimer = null;
  let letterCloseTimer = null;

  function openLetterModal() {
    if (letterOpenTimer || !els.letterModal.hidden) return;
    window.clearTimeout(letterCloseTimer);
    focusBeforeLetter = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    renderLetterContent();
    els.envelope.classList.add('is-open');
    syncBodyLock();
    const delay = reducedMotion() ? 30 : 540;
    letterOpenTimer = window.setTimeout(() => {
      letterOpenTimer = null;
      els.letterModal.hidden = false;
      syncBodyLock();
      const closeBtn = $('.paper-close', els.letterModal);
      if (closeBtn) closeBtn.focus({ preventScroll: true });
      if (HEARTS) HEARTS.screenBurst(18);
    }, delay);
  }

  function closeLetterModal() {
    if (letterOpenTimer) {
      window.clearTimeout(letterOpenTimer);
      letterOpenTimer = null;
      els.envelope.classList.remove('is-open');
      syncBodyLock();
      restoreFocus(focusBeforeLetter);
      focusBeforeLetter = null;
      return;
    }
    if (els.letterModal.hidden) return;
    els.letterModal.hidden = true;
    window.clearTimeout(letterCloseTimer);
    letterCloseTimer = window.setTimeout(() => {
      if (els.letterModal.hidden && !letterOpenTimer) els.envelope.classList.remove('is-open');
    }, 500);
    syncBodyLock();
    restoreFocus(focusBeforeLetter);
    focusBeforeLetter = null;
  }

  /* ---------- Затемнение фона и фокус ---------- */
  function isAnyOverlayOpen() {
    return !els.drawer.hidden || !els.lightbox.hidden || !els.letterModal.hidden || !els.confirmModal.hidden || Boolean(letterOpenTimer);
  }

  function syncBodyLock() {
    document.body.classList.toggle('is-locked', isAnyOverlayOpen());
  }

  function restoreFocus(node) {
    if (node && typeof node.focus === 'function' && document.contains(node) && node.getClientRects().length) {
      node.focus({ preventScroll: true });
    }
  }

  function getFocusable(container) {
    return $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter((node) => node.getClientRects().length > 0 && window.getComputedStyle(node).visibility !== 'hidden');
  }

  function getActiveDialog() {
    if (!els.confirmModal.hidden) return els.confirmModal;
    if (!els.lightbox.hidden) return els.lightbox;
    if (!els.letterModal.hidden) return els.letterModal;
    if (!els.drawer.hidden) return els.drawer;
    return null;
  }

  /* ---------- Настройки ---------- */
  let focusBeforeDrawer = null;
  let focusBeforeConfirm = null;
  let applyTimer = null;
  let applyPending = false;

  function syncInputs() {
    els.inputHis.value = state.his;
    els.inputHer.value = state.her;
    els.inputDate.value = state.startDate || '';
    els.inputReasons.value = state.reasons.join('\n');
    els.inputLetter.value = state.letter;
    els.inputSign.value = state.sign;
  }

  function queueApply() {
    applyPending = true;
    window.clearTimeout(applyTimer);
    applyTimer = window.setTimeout(() => {
      applyTimer = null;
      applyPending = false;
      renderContent();
      updateTime();
    }, 160);
  }

  function flushPendingApply() {
    if (applyTimer) {
      window.clearTimeout(applyTimer);
      applyTimer = null;
    }
    if (applyPending) {
      applyPending = false;
      renderContent();
      updateTime();
    }
  }

  function openDrawer() {
    if (!els.drawer.hidden) return;
    focusBeforeDrawer = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    syncInputs();
    renderPhotoManager();
    showSaveStatus('', false);
    els.drawerOverlay.hidden = false;
    els.drawer.hidden = false;
    syncBodyLock();
    els.drawerClose.focus({ preventScroll: true });
  }

  function closeDrawer() {
    if (els.drawer.hidden) return;
    flushPendingApply();
    els.drawer.hidden = true;
    els.drawerOverlay.hidden = true;
    syncBodyLock();
    restoreFocus(focusBeforeDrawer);
    focusBeforeDrawer = null;
  }

  function openConfirm() {
    focusBeforeConfirm = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    els.confirmModal.hidden = false;
    syncBodyLock();
    els.confirmCancel.focus({ preventScroll: true });
  }

  function closeConfirm() {
    if (els.confirmModal.hidden) return;
    els.confirmModal.hidden = true;
    syncBodyLock();
    restoreFocus(focusBeforeConfirm);
    focusBeforeConfirm = null;
  }

  function resetTexts() {
    state.his = D.his;
    state.her = D.her;
    state.reasons = D.reasons.slice();
    state.letter = D.letter;
    state.sign = D.sign;
    saveState();
    syncInputs();
    renderContent();
    updateTime();
    showSaveStatus('Тексты и имена возвращены ♥', true);
    toast('Тексты и имена возвращены по умолчанию');
  }

  async function performResetAll() {
    if (photosBusy) return;
    photosBusy = true;
    setUploadBusy(true);
    try {
      await PH.clearManaged(photos.filter((p) => p.managed));
      state = cloneDefaults();
      saveState();
      await reloadPhotos();
      syncInputs();
      renderContent();
      renderGallery();
      renderPhotoManager();
      updateTime();
      showSaveStatus('Всё сброшено — можно начать заново ♥', true);
      toast('Всё сброшено. Начнём заново? ♥');
    } catch (err) {
      console.warn('Ошибка сброса:', err);
      toast('Не удалось сбросить всё до конца — попробуйте ещё раз', 5000);
    } finally {
      photosBusy = false;
      setUploadBusy(false);
    }
  }

  function renderContent() {
    renderNames();
    renderMarquee();
    renderHearts(false);
    renderReasons();
    renderLetterContent();
  }

  /* ---------- Наблюдатели: появление блоков и активный пункт меню ---------- */
  let revealObserver = null;

  function initRevealObserver() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reducedMotion()) {
      items.forEach((node) => node.classList.add('in-view'));
      revealObserver = null;
      return;
    }
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    items.forEach((node) => revealObserver.observe(node));
  }

  function observeNewReveals(root) {
    const nodes = $$('.reveal', root);
    if (!revealObserver) {
      nodes.forEach((node) => node.classList.add('in-view'));
      return;
    }
    nodes.forEach((node) => {
      if (!node.classList.contains('in-view')) revealObserver.observe(node);
    });
  }

  function initSectionSpy() {
    if (!('IntersectionObserver' in window)) return;
    const map = new Map(els.navLinks.map((a) => [(a.getAttribute('href') || '').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        els.navLinks.forEach((a) => a.classList.remove('is-active'));
        const link = map.get(entry.target.id);
        if (link) link.classList.add('is-active');
      });
    }, { rootMargin: '-42% 0px -50% 0px', threshold: 0 });
    ['gallery', 'reasons', 'letter', 'traditions', 'questions', 'countdown', 'song'].forEach((id) => {
      const section = byId(id);
      if (section) spy.observe(section);
    });
  }

  /* ---------- События ---------- */
  function bindEvents() {
    /* Шапка */
    let scrollTicking = false;
    window.addEventListener('scroll', () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        els.navWrap.classList.toggle('is-scrolled', window.scrollY > 24);
        scrollTicking = false;
      });
    }, { passive: true });

    /* Сердечко и призывы */
    els.heroHeart.addEventListener('click', onHeroHeart);
    els.ctaHearts.addEventListener('click', () => {
      if (HEARTS) HEARTS.celebrate();
      addHearts(5);
    });
    els.letterHearts.addEventListener('click', () => {
      if (HEARTS) {
        HEARTS.burstFromElement(els.letterHearts, 22, { power: 1.02, gravity: 330, sizeScale: 0.95 });
        HEARTS.rain(10);
      }
      addHearts(5);
    });

    /* Галерея */
    els.galleryAdd.addEventListener('click', openPhotoPicker);
    els.drawerAddPhoto.addEventListener('click', openPhotoPicker);
    els.photoInput.addEventListener('change', () => {
      const files = Array.from(els.photoInput.files || []);
      els.photoInput.value = '';
      handleFiles(files);
    });
    els.galleryGrid.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const empty = target.closest('.polaroid-empty');
      if (empty) { openPhotoPicker(); return; }
      const card = target.closest('.photo-card');
      if (card) openLightbox(Number(card.dataset.index));
    });

    /* Причины */
    els.reasonsGrid.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const card = target ? target.closest('.reason-card') : null;
      if (!card) return;
      const flipped = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(flipped));
      if (flipped && HEARTS) {
        const rect = card.getBoundingClientRect();
        HEARTS.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 5, {
          power: 0.58, gravity: 180, sizeScale: 0.7, lifeScale: 0.8
        });
      }
    });

    /* Письмо */
    els.envelope.addEventListener('click', openLetterModal);
    els.openLetter.addEventListener('click', openLetterModal);
    els.openLetterHero.addEventListener('click', openLetterModal);
    $$('[data-close="letter"]', els.letterModal).forEach((node) => node.addEventListener('click', closeLetterModal));

    /* Лайтбокс */
    $$('[data-close="lightbox"]', els.lightbox).forEach((node) => node.addEventListener('click', closeLightbox));
    els.lightboxPrev.addEventListener('click', () => stepLightbox(-1));
    els.lightboxNext.addEventListener('click', () => stepLightbox(1));

    /* Настройки */
    els.settingsOpen.addEventListener('click', openDrawer);
    els.settingsOpen2.addEventListener('click', openDrawer);
    els.drawerClose.addEventListener('click', closeDrawer);
    els.drawerOverlay.addEventListener('click', closeDrawer);

    els.inputHis.addEventListener('input', () => {
      state.his = els.inputHis.value.slice(0, 18);
      saveState();
      queueApply();
      showSaveStatus('Сохранено ♥', true);
    });
    els.inputHer.addEventListener('input', () => {
      state.her = els.inputHer.value.slice(0, 18);
      saveState();
      queueApply();
      showSaveStatus('Сохранено ♥', true);
    });
    const onDateInput = () => {
      state.startDate = els.inputDate.value || '';
      updateTime();
      saveState();
      showSaveStatus('Сохранено ♥', true);
    };
    els.inputDate.addEventListener('input', onDateInput);
    els.inputDate.addEventListener('change', onDateInput);
    els.inputReasons.addEventListener('input', () => {
      const all = els.inputReasons.value.split('\n').map((line) => line.trim()).filter(Boolean);
      state.reasons = all.slice(0, 8);
      saveState();
      queueApply();
      if (all.length > 8) showSaveStatus('Максимум 8 причин — лишние строки не учитываются', false);
      else showSaveStatus('Сохранено ♥', true);
    });
    els.inputLetter.addEventListener('input', () => {
      state.letter = els.inputLetter.value;
      saveState();
      queueApply();
      showSaveStatus('Сохранено ♥', true);
    });
    els.inputSign.addEventListener('input', () => {
      state.sign = els.inputSign.value.slice(0, 40);
      saveState();
      queueApply();
      showSaveStatus('Сохранено ♥', true);
    });

    els.resetText.addEventListener('click', resetTexts);
    els.resetAll.addEventListener('click', openConfirm);
    els.confirmCancel.addEventListener('click', closeConfirm);
    $$('[data-close="confirm"]', els.confirmModal).forEach((node) => node.addEventListener('click', closeConfirm));
    els.confirmOk.addEventListener('click', async () => {
      if (els.confirmOk.disabled) return;
      els.confirmOk.disabled = true;
      try {
        closeConfirm();
        await performResetAll();
      } finally {
        els.confirmOk.disabled = false;
      }
    });

    /* Клавиатура: Escape, стрелки в лайтбоксе, фокус внутри модальных окон */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!els.confirmModal.hidden) { e.preventDefault(); closeConfirm(); return; }
        if (letterOpenTimer || !els.letterModal.hidden) { e.preventDefault(); closeLetterModal(); return; }
        if (!els.lightbox.hidden) { e.preventDefault(); closeLightbox(); return; }
        if (!els.drawer.hidden) { e.preventDefault(); closeDrawer(); return; }
        return;
      }
      if (!els.lightbox.hidden) {
        if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); return; }
      }
      if (e.key === 'Tab') {
        const dialog = getActiveDialog();
        if (!dialog) return;
        const focusable = getFocusable(dialog);
        if (!focusable.length) { e.preventDefault(); return; }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || !dialog.contains(active)) { e.preventDefault(); last.focus(); }
        } else if (active === last || !dialog.contains(active)) {
          e.preventDefault(); first.focus();
        }
      }
    });
  }

  /* ---------- Запуск ---------- */
  function init() {
    bindEvents();
    syncInputs();
    initRevealObserver();
    renderContent();
    renderGallery();
    startClock();
    initSectionSpy();

    (async () => {
      try {
        await PH.detect();
        await reloadPhotos();
        renderGallery();
        renderPhotoManager();
      } catch (err) {
        console.warn('Не удалось инициализировать фотографии:', err);
      }
    })();
  }

  init();
})();
