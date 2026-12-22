/* ============================================================
   Дополнения: события с обратным отсчётом, традиции, обещания,
   вопросы друг другу, наша песня, живой фон, плавающие кнопки,
   режим гостя, PWA
   ============================================================ */
(() => {
  'use strict';

  const STORAGE_KEY = 'love-site-features-v1';
  const GUEST_KEY = 'love-site-guest';

  const $ = (sel, root = document) => root.querySelector(sel);
  const byId = (id) => document.getElementById(id);
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Данные по умолчанию ---------- */
  const DEFAULTS = {
    liveBg: true,
    traditions: [
      'Утреннее сердечко — сообщение друг другу до обеда',
      'Пятничный сериал — один вечер в неделю только для нас',
      'Фото дня — самый красивый кадр отправляем друг другу',
      'Прогулка перед сном — хоть десять минут, но вместе'
    ],
    promises: [
      'Я обещаю слушать тебя, даже когда устал',
      'Я обещаю не уходить спать в ссоре',
      'Я обещаю обнимать тебя каждый день',
      'Я обещаю всегда говорить правду — бережно',
      'Я обещаю строить наше будущее вместе'
    ],
    promisesDone: [],
    questions: [
      'Какой момент с тобой ты бы пережил(а) ещё раз?',
      'О чём ты мечтал(а) в детстве — и что из этого ещё может сбыться?',
      'Что я делаю, что делает тебя счастливее всего?',
      'Куда бы мы поехали прямо сейчас, если бы могли?',
      'Какая песня напоминает тебе о нас?',
      'Что ты хочешь сделать вместе в этом году?',
      'За что ты благодарен(на) нашей истории?',
      'Как ты представляешь наше утро через десять лет?'
    ],
    events: [
      { name: 'Годовщина', date: '2026-10-31' },
      { name: 'Новый год вдвоём', date: '2027-01-01' }
    ],
    song: { title: '', artist: '', note: '', url: '' }
  };

  /* ---------- Состояние ---------- */
  function sanitize(raw) {
    const s = JSON.parse(JSON.stringify(DEFAULTS));
    if (!raw || typeof raw !== 'object') return s;
    if (typeof raw.liveBg === 'boolean') s.liveBg = raw.liveBg;
    const cleanList = (v, max, maxLen) => Array.isArray(v)
      ? v.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean).slice(0, max).map((x) => x.slice(0, maxLen))
      : null;
    const t = cleanList(raw.traditions, 12, 120); if (t) s.traditions = t;
    const p = cleanList(raw.promises, 12, 140); if (p) s.promises = p;
    const q = cleanList(raw.questions, 40, 220); if (q) s.questions = q;
    if (Array.isArray(raw.promisesDone)) {
      s.promisesDone = raw.promisesDone.filter((n) => Number.isInteger(n)).slice(0, 12);
    }
    if (Array.isArray(raw.events)) {
      s.events = raw.events
        .filter((e) => e && typeof e.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''))
        .map((e) => ({ name: e.name.trim().slice(0, 60), date: e.date }))
        .slice(0, 8);
    }
    if (raw.song && typeof raw.song === 'object') {
      ['title', 'artist', 'note', 'url'].forEach((k) => {
        if (typeof raw.song[k] === 'string') s.song[k] = raw.song[k].slice(0, k === 'note' ? 300 : 200).trim();
      });
      if (s.song.url && !/^https?:\/\//i.test(s.song.url)) s.song.url = '';
    }
    return s;
  }

  let state;
  try {
    state = sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch (err) {
    state = sanitize(null);
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { /* приватный режим */ }
  }

  function toast(message, duration = 3200) {
    document.dispatchEvent(new CustomEvent('love:toast', { detail: { message, duration } }));
  }

  /* ---------- Живой фон ---------- */
  function initLiveBg() {
    const canvas = byId('live-bg');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, particles = [], rafId = 0, running = false;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeParticle(startAnywhere) {
      const kinds = ['heart', 'heart', 'star', 'dot'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      return {
        kind,
        x: Math.random() * w,
        y: startAnywhere ? Math.random() * h : h + 30,
        r: kind === 'dot' ? 1 + Math.random() * 2 : 4 + Math.random() * 9,
        vy: 0.18 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.22,
        drift: Math.random() * Math.PI * 2,
        driftSpeed: 0.004 + Math.random() * 0.01,
        alpha: 0.1 + Math.random() * 0.24,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.01
      };
    }

    function drawHeart(p, color) {
      const s = p.r / 10;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(s, s);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
      ctx.bezierCurveTo(6, -11, 9, -3, 0, 6);
      ctx.fill();
      ctx.restore();
    }

    function drawStar(p, color) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = color;
      const R = p.r, r = p.r * 0.42;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? R : r;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      const target = Math.min(34, Math.round(w / 40));
      while (particles.length < target) particles.push(makeParticle(false));
      if (particles.length > target) particles.length = target;
      for (const p of particles) {
        p.y -= p.vy;
        p.drift += p.driftSpeed;
        p.x += p.vx + Math.sin(p.drift) * 0.3;
        p.rot += p.rotSpeed;
        if (p.y < -40) { Object.assign(p, makeParticle(false)); p.y = h + 30; }
        if (p.x < -40) p.x = w + 30;
        if (p.x > w + 40) p.x = -30;
        const color = p.kind === 'star' ? `rgba(217, 151, 75, ${p.alpha})` : `rgba(225, 63, 100, ${p.alpha})`;
        if (p.kind === 'dot') {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'star') {
          drawStar(p, color);
        } else {
          drawHeart(p, color);
        }
      }
      rafId = window.requestAnimationFrame(frame);
    }

    function setEnabled(on) {
      if (on && !running && !reducedMotion()) {
        resize();
        particles = Array.from({ length: 20 }, () => makeParticle(true));
        running = true;
        canvas.classList.add('is-on');
        rafId = window.requestAnimationFrame(frame);
      } else if (!on && running) {
        running = false;
        window.cancelAnimationFrame(rafId);
        canvas.classList.remove('is-on');
        ctx.clearRect(0, 0, w, h);
      } else if (on) {
        canvas.classList.toggle('is-on', !reducedMotion());
      }
    }

    window.addEventListener('resize', () => { if (running) resize(); });
    setEnabled(state.liveBg);
    liveBgSetEnabled = setEnabled;
  }

  let liveBgSetEnabled = null;

  /* ---------- Обратный отсчёт событий ---------- */
  const elsEvents = {
    grid: byId('events-grid')
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const nf = new Intl.NumberFormat('ru-RU');

  function plural(n, forms) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  function parseDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatEventDate(d) {
    try {
      return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (err) { return d.toLocaleDateString(); }
  }

  function renderEvents() {
    if (!elsEvents.grid) return;
    elsEvents.grid.replaceChildren();
    if (!state.events.length) {
      const empty = document.createElement('p');
      empty.className = 'events-empty';
      empty.textContent = 'Пока нет событий — добавьте их в настройках, и здесь появится обратный отсчёт ♥';
      elsEvents.grid.appendChild(empty);
      return;
    }
    const frag = document.createDocumentFragment();
    const sorted = state.events.slice().sort((a, b) => a.date.localeCompare(b.date));
    sorted.forEach((ev) => {
      const date = parseDate(ev.date);
      if (!date) return;
      const card = document.createElement('article');
      card.className = 'event-card reveal in-view';
      const name = document.createElement('h3');
      name.className = 'event-name';
      name.textContent = ev.name;
      const dateLine = document.createElement('p');
      dateLine.className = 'event-date-line';
      dateLine.textContent = formatEventDate(date);
      card.append(name, dateLine);
      const digits = document.createElement('div');
      digits.className = 'event-digits';
      const diff = date.getTime() - Date.now();
      const dayMs = 86400000;
      if (diff >= 0 && diff < dayMs) {
        digits.innerHTML = '';
        const flag = document.createElement('span');
        flag.className = 'event-flag';
        flag.textContent = 'Это сегодня! ♥';
        digits.appendChild(flag);
      } else if (diff >= 0) {
        const days = Math.floor(diff / dayMs);
        const hours = Math.floor((diff % dayMs) / 3600000);
        const minutes = Math.floor((diff % 3600000) / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        [
          [days, plural(days, ['день', 'дня', 'дней'])],
          [hours, 'часов'],
          [minutes, 'минут'],
          [seconds, 'секунд']
        ].forEach(([v, label]) => {
          const cell = document.createElement('span');
          cell.className = 'event-digit';
          const b = document.createElement('b');
          b.textContent = nf.format(v);
          const s = document.createElement('span');
          s.textContent = label;
          cell.append(b, s);
          digits.appendChild(cell);
        });
      } else {
        card.classList.add('is-past');
        const days = Math.floor(-diff / dayMs);
        const flag = document.createElement('span');
        flag.className = 'event-flag';
        flag.textContent = `Уже случилось — ${nf.format(days)} ${plural(days, ['день', 'дня', 'дней'])} назад ♥`;
        digits.appendChild(flag);
      }
      card.appendChild(digits);
      frag.appendChild(card);
    });
    elsEvents.grid.appendChild(frag);
  }
  window.setInterval(renderEvents, 1000);

  /* ---------- Традиции и обещания ---------- */
  function renderTraditions() {
    const list = byId('traditions-list');
    if (!list) return;
    list.replaceChildren();
    if (!state.traditions.length) {
      const p = document.createElement('li');
      p.className = 'traditions-empty';
      p.textContent = 'Традиции пока не записаны — придумайте свои в настройках ♥';
      list.appendChild(p);
      return;
    }
    state.traditions.forEach((raw) => {
      const m = /^(.*?)\s*(?:—|–|-|\|)\s*(.+)$/.exec(raw);
      const title = (m ? m[1] : raw).trim();
      const desc = m ? m[2].trim() : '';
      const li = document.createElement('li');
      li.className = 'tradition-item';
      const b = document.createElement('b');
      b.textContent = title;
      li.appendChild(b);
      if (desc) {
        const span = document.createElement('span');
        span.textContent = desc;
        li.appendChild(span);
      }
      list.appendChild(li);
    });
  }

  function renderPromises() {
    const list = byId('promises-list');
    if (!list) return;
    list.replaceChildren();
    if (!state.promises.length) {
      const p = document.createElement('li');
      p.className = 'traditions-empty';
      p.textContent = 'Обещания пока не записаны ♥';
      list.appendChild(p);
      return;
    }
    state.promises.forEach((text, i) => {
      const li = document.createElement('li');
      li.className = 'promise-item';
      if (state.promisesDone.includes(i)) li.classList.add('is-done');
      li.setAttribute('role', 'checkbox');
      li.setAttribute('aria-checked', String(state.promisesDone.includes(i)));
      li.tabIndex = 0;
      const box = document.createElement('span');
      box.className = 'promise-box';
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = '<svg viewBox="0 0 24 24"><use href="#icon-check"/></svg>';
      const span = document.createElement('span');
      span.className = 'promise-text';
      span.textContent = text;
      li.append(box, span);
      const toggle = () => {
        const idx = state.promisesDone.indexOf(i);
        if (idx >= 0) state.promisesDone.splice(idx, 1);
        else state.promisesDone.push(i);
        save();
        renderPromises();
      };
      li.addEventListener('click', toggle);
      li.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); }
      });
      list.appendChild(li);
    });
  }

  /* ---------- Вопросы друг другу ---------- */
  const qEls = {
    card: byId('question-card'),
    text: byId('question-text'),
    label: byId('question-label'),
    next: byId('question-next'),
    done: byId('question-done'),
    counter: byId('question-counter')
  };
  let lastQuestions = [];
  let discussed = 0;

  function renderQuestionCounter() {
    if (!qEls.counter) return;
    qEls.counter.textContent = discussed > 0
      ? `обсуждено вопросов: ${discussed} ♥`
      : 'тянитесь по одному — это лучший вечер';
  }

  function nextQuestion() {
    if (!qEls.text) return;
    const pool = state.questions.length ? state.questions : DEFAULTS.questions;
    let q = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (pool.length > 1 && lastQuestions.includes(q) && guard++ < 10) {
      q = pool[Math.floor(Math.random() * pool.length)];
    }
    lastQuestions.push(q);
    if (lastQuestions.length > 5) lastQuestions.shift();
    qEls.text.textContent = q;
    if (qEls.label) qEls.label.textContent = 'вопрос для двоих';
    if (qEls.card) {
      qEls.card.classList.remove('is-drawing');
      void qEls.card.offsetWidth;
      qEls.card.classList.add('is-drawing');
    }
  }

  if (qEls.next) {
    qEls.next.addEventListener('click', () => {
      nextQuestion();
      if (window.LoveHearts) window.LoveHearts.rain(4);
    });
  }
  if (qEls.done) {
    qEls.done.addEventListener('click', () => {
      discussed++;
      renderQuestionCounter();
      toast('Обсудили — вы большие молодцы ♥');
      if (window.LoveHearts) window.LoveHearts.rain(8);
    });
  }
  nextQuestion();
  renderQuestionCounter();

  /* ---------- Наша песня ---------- */
  const songEls = {
    play: byId('song-play'),
    playLabel: byId('song-play-label'),
    name: byId('song-name'),
    note: byId('song-note'),
    vinyl: byId('vinyl'),
    tonearm: byId('tonearm'),
    input: byId('song-input')
  };
  let songAudio = null;
  let songStopSynth = null;

  function renderSong() {
    const title = state.song.title || 'Наша мелодия';
    if (songEls.name) songEls.name.textContent = title;
    if (songEls.note) {
      songEls.note.textContent = state.song.note ||
        'Эта мелодия играет, когда мы вместе. Название, исполнителя и пару тёплых слов можно записать в настройках — и даже вставить ссылку на настоящий трек.';
    }
  }

  /* Синтезированная «песня сайта» — тёплый вальс в ре миноре */
  function playSynthSong() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Web Audio не поддерживается');
    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);

    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.42;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);

    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.75, ctx.currentTime + 0.8);

    const toFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // Мелодия: такты по 3 доли, 66 BPM
    const beat = 60 / 66;
    const MELODY = [
      [69, 1], [72, 1], [74, 1],
      [77, 2], [74, 1],
      [72, 1], [69, 2],
      [67, 1], [69, 1], [72, 1],
      [74, 3],
      [72, 1], [69, 1], [67, 1],
      [65, 2], [69, 1],
      [72, 1], [74, 2],
      [69, 3]
    ];
    const CHORDS_PER_BAR = [
      [50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 48, 52],
      [50, 53, 57], [48, 52, 55], [46, 50, 53], [43, 47, 50]
    ];

    function note(midi, t, dur, level) {
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.exponentialRampToValueAtTime(level, t + 0.02);
      out.gain.exponentialRampToValueAtTime(level * 0.4, t + dur * 0.5);
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = toFreq(midi);
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = toFreq(midi) * 2;
      const g2 = ctx.createGain(); g2.gain.value = 0.18;
      o.connect(out); o2.connect(g2); g2.connect(out);
      out.connect(master); out.connect(delay);
      o.start(t); o.stop(t + dur + 0.3);
      o2.start(t); o2.stop(t + dur + 0.3);
    }

    function chord(midis, t, dur) {
      midis.forEach((midi) => {
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, t);
        out.gain.linearRampToValueAtTime(0.05, t + 0.5);
        out.gain.linearRampToValueAtTime(0.0001, t + dur);
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = toFreq(midi);
        o.connect(out); out.connect(master);
        o.start(t); o.stop(t + dur + 0.2);
      });
    }

    const totalBeats = MELODY.reduce((acc, [, d]) => acc + d, 0);
    let next = ctx.currentTime + 0.15;
    const loopLen = totalBeats * beat;

    function schedule() {
      if (!songStopSynth) return;
      const now = ctx.currentTime;
      if (next < now - 0.2) next = now + 0.12;
      while (next < now + 2) {
        let t = next;
        MELODY.forEach(([midi, beats]) => {
          note(midi, t, beats * beat * 0.92, 0.16);
          t += beats * beat;
        });
        for (let bar = 0; bar < CHORDS_PER_BAR.length; bar++) {
          chord(CHORDS_PER_BAR[bar], next + bar * beat * 3, beat * 3);
        }
        next += loopLen;
      }
    }
    schedule();
    const timer = window.setInterval(schedule, 600);
    songStopSynth = () => {
      songStopSynth = null;
      window.clearInterval(timer);
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(0.0001, now, 0.12);
      } catch (err) { /* уже закрыт */ }
      window.setTimeout(() => { try { ctx.close(); } catch (err) { /* ок */ } }, 600);
    };
  }

  function setSongPlaying(playing) {
    if (!songEls.play) return;
    songEls.play.setAttribute('aria-pressed', String(playing));
    if (songEls.playLabel) songEls.playLabel.textContent = playing ? 'Выключить нашу песню' : 'Включить нашу песню';
    const ico = $('.song-play-ico use', songEls.play);
    if (ico) ico.setAttribute('href', playing ? '#icon-pause' : '#icon-play');
    if (songEls.vinyl) songEls.vinyl.classList.toggle('is-spinning', playing);
    if (songEls.tonearm) songEls.tonearm.classList.toggle('is-playing', playing);
  }

  function stopSong() {
    if (songAudio) {
      const a = songAudio;
      songAudio = null;
      try { a.pause(); } catch (err) { /* ок */ }
      if (a.dataset.session === '1') { a.src = ''; }
    }
    if (songStopSynth) songStopSynth();
    setSongPlaying(false);
  }

  function startSong() {
    stopSong();
    if (state.song.url) {
      songAudio = new Audio(state.song.url);
      songAudio.loop = true;
      songAudio.volume = 0.8;
      songAudio.play().then(() => setSongPlaying(true)).catch(() => {
        songAudio = null;
        toast('Не получилось открыть трек по ссылке — играет наша мелодия ♥');
        playSynthSong();
        setSongPlaying(true);
      });
      return;
    }
    playSynthSong();
    setSongPlaying(true);
  }

  if (songEls.play) {
    songEls.play.addEventListener('click', () => {
      try {
        if (songAudio || songStopSynth) stopSong();
        else startSong();
      } catch (err) {
        console.warn('Песня недоступна:', err);
        toast('Не получилось включить песню в этом браузере ♥');
      }
    });
  }

  /* ---------- Плавающие кнопки ---------- */
  function initFab() {
    const fab = byId('fab');
    const main = byId('fab-main');
    const menu = byId('fab-menu');
    if (!fab || !main || !menu) return;

    const setOpen = (open) => {
      menu.hidden = !open;
      fab.classList.toggle('is-open', open);
      main.setAttribute('aria-expanded', String(open));
    };
    main.addEventListener('click', () => setOpen(menu.hidden));
    document.addEventListener('click', (e) => {
      if (!menu.hidden && e.target instanceof Element && !e.target.closest('#fab')) setOpen(false);
    });

    menu.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-fab]') : null;
      if (!btn) return;
      const action = btn.dataset.fab;
      setOpen(false);
      if (action === 'top') window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
      else if (action === 'gallery') { const el = byId('gallery'); if (el) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); }
      else if (action === 'questions') { const el = byId('questions'); if (el) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); }
      else if (action === 'letter') { const el = byId('open-letter'); if (el) el.click(); }
      else if (action === 'music') { const el = byId('music-toggle'); if (el) el.click(); }
    });
  }

  /* ---------- Режим гостя ---------- */
  const guestBtn = byId('guest-toggle');

  function isGuest() {
    try { return sessionStorage.getItem(GUEST_KEY) === '1'; } catch (err) { return false; }
  }

  function applyGuest(on) {
    document.body.classList.toggle('guest-mode', on);
    if (guestBtn) {
      guestBtn.classList.toggle('is-on', on);
      guestBtn.setAttribute('aria-pressed', String(on));
      guestBtn.title = on ? 'Выйти из режима гостя' : 'Режим гостя';
    }
  }

  if (guestBtn) {
    guestBtn.addEventListener('click', () => {
      const on = !isGuest();
      try { sessionStorage.setItem(GUEST_KEY, on ? '1' : '0'); } catch (err) { /* ок */ }
      applyGuest(on);
      toast(on ? 'Режим гостя: личное скрыто ♥' : 'С возвращением — всё на месте ♥');
      if (on) window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
    applyGuest(isGuest());
  }

  /* Блокируем письмо в режиме гостя: перехват на стадии погружения */
  document.addEventListener('click', (e) => {
    if (!isGuest() || !(e.target instanceof Element)) return;
    const privateTrigger = e.target.closest('#envelope, #open-letter, #open-letter-hero, #letter-hearts, #cta-hearts, #hero-heart');
    if (privateTrigger) {
      e.stopImmediatePropagation();
      e.preventDefault();
      toast('Это только для своих — выйдите из режима гостя ♥');
    }
  }, true);

  /* ---------- Настройки: синхронизация полей ---------- */
  const inputs = {
    traditions: byId('input-traditions'),
    promises: byId('input-promises'),
    questions: byId('input-questions'),
    events: byId('input-events'),
    songTitle: byId('input-song-title'),
    songArtist: byId('input-song-artist'),
    songNote: byId('input-song-note'),
    songUrl: byId('input-song-url'),
    liveBg: byId('input-live-bg')
  };

  function syncFeatureInputs() {
    if (inputs.traditions) inputs.traditions.value = state.traditions.join('\n');
    if (inputs.promises) inputs.promises.value = state.promises.join('\n');
    if (inputs.questions) inputs.questions.value = state.questions.join('\n');
    if (inputs.events) {
      inputs.events.value = state.events.map((e) => `${e.name} — ${e.date}`).join('\n');
    }
    if (inputs.songTitle) inputs.songTitle.value = state.song.title;
    if (inputs.songArtist) inputs.songArtist.value = state.song.artist;
    if (inputs.songNote) inputs.songNote.value = state.song.note;
    if (inputs.songUrl) inputs.songUrl.value = state.song.url;
    if (inputs.liveBg) inputs.liveBg.checked = state.liveBg;
  }

  function bindInput(input, apply) {
    if (!input) return;
    input.addEventListener('input', () => {
      apply();
      save();
      const status = byId('save-status');
      if (status) {
        status.textContent = 'Сохранено ♥';
        status.classList.add('is-saved');
      }
    });
  }

  bindInput(inputs.traditions, () => {
    state.traditions = inputs.traditions.value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12);
    renderTraditions();
  });
  bindInput(inputs.promises, () => {
    state.promises = inputs.promises.value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12);
    state.promisesDone = state.promisesDone.filter((i) => i < state.promises.length);
    renderPromises();
  });
  bindInput(inputs.questions, () => {
    state.questions = inputs.questions.value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 40);
  });
  bindInput(inputs.events, () => {
    state.events = inputs.events.value.split('\n').map((line) => {
      const m = /^(.*?)\s*[—–|]\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(line.trim());
      if (m) return { name: m[1].trim(), date: m[2] };
      const dm = /^(.*?)\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(line.trim());
      if (dm) return { name: dm[1].trim(), date: dm[2] };
      return null;
    }).filter(Boolean).slice(0, 8);
    renderEvents();
  });
  bindInput(inputs.songTitle, () => { state.song.title = inputs.songTitle.value.trim(); renderSong(); });
  bindInput(inputs.songArtist, () => { state.song.artist = inputs.songArtist.value.trim(); });
  bindInput(inputs.songNote, () => { state.song.note = inputs.songNote.value.trim(); renderSong(); });
  bindInput(inputs.songUrl, () => {
    const v = inputs.songUrl.value.trim();
    state.song.url = /^https?:\/\//i.test(v) ? v : '';
    if (songAudio || songStopSynth) stopSong();
  });
  if (inputs.liveBg) {
    inputs.liveBg.addEventListener('change', () => {
      state.liveBg = inputs.liveBg.checked;
      save();
      if (liveBgSetEnabled) liveBgSetEnabled(state.liveBg);
    });
  }

  // Подтягиваем поля при открытии панели настроек
  ['settings-open', 'settings-open-2'].forEach((id) => {
    const btn = byId(id);
    if (btn) btn.addEventListener('click', syncFeatureInputs);
  });
  syncFeatureInputs();

  /* ---------- PWA ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((err) => {
        console.warn('Service Worker не зарегистрирован:', err);
      });
    });
  }

  /* ---------- Старт ---------- */
  renderEvents();
  renderTraditions();
  renderPromises();
  renderSong();
  initLiveBg();
  initFab();
})();
