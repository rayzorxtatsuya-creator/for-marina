/* ============================================================
   Нежная музыкальная шкатулка на Web Audio API
   ============================================================ */
(() => {
  'use strict';

  const button = document.getElementById('music-toggle');
  if (!button) return;

  const BPM = 76;
  const BEAT = 60 / BPM;
  const EIGHTH = BEAT / 2;
  const BAR = BEAT * 4;

  // Аккорды в тональности фа мажор: Fmaj7 → Cadd9/E → Dm7 → Bb6
  const CHORDS = [
    { bass: 53, tones: [65, 69, 72, 76], pattern: [0, 1, 2, 3, 2, 1, 0, 1] },
    { bass: 52, tones: [64, 67, 72, 74], pattern: [0, 1, 2, 3, 2, 1, 2, 1] },
    { bass: 50, tones: [62, 65, 69, 72], pattern: [0, 1, 2, 3, 2, 1, 0, 2] },
    { bass: 46, tones: [58, 62, 65, 67], pattern: [0, 1, 2, 3, 2, 3, 1, 0] }
  ];

  let audio = null;

  const toFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  function pluck(a, midi, t, level, dur) {
    const ctx = a.ctx;
    const freq = toFreq(midi);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(level, t + 0.012);
    out.gain.exponentialRampToValueAtTime(level * 0.34, t + 0.24);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = freq;

    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.24;
    o2.connect(g2);
    g2.connect(out);

    const o3 = ctx.createOscillator();
    o3.type = 'triangle';
    o3.frequency.value = freq * 3.005;
    const g3 = ctx.createGain();
    g3.gain.value = 0.045;
    o3.connect(g3);
    g3.connect(out);

    o1.connect(out);
    out.connect(a.master);
    out.connect(a.delay);
    [o1, o2, o3].forEach((osc) => {
      osc.start(t);
      osc.stop(t + dur + 0.06);
    });
  }

  function pad(a, notes, t, dur) {
    const ctx = a.ctx;
    const level = 0.028;
    notes.forEach((midi) => {
      const freq = toFreq(midi);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 680;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level, t + 0.9);
      g.gain.setValueAtTime(level, t + Math.max(1.1, dur - 0.6));
      g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.75);

      const o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = freq;
      const o2 = ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.value = freq * 1.003;
      const g2 = ctx.createGain();
      g2.gain.value = 0.32;

      o1.connect(filter);
      o2.connect(g2);
      g2.connect(filter);
      filter.connect(g);
      g.connect(a.master);
      g.connect(a.delay);

      [o1, o2].forEach((osc) => {
        osc.start(t);
        osc.stop(t + dur + 0.85);
      });
    });
  }

  function bass(a, midi, t, dur) {
    const ctx = a.ctx;
    const freq = toFreq(midi);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.14, t + 0.045);
    out.gain.exponentialRampToValueAtTime(0.075, t + 0.6);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = freq;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;
    o2.connect(g2);
    g2.connect(out);
    o1.connect(out);
    out.connect(a.master);

    [o1, o2].forEach((osc) => {
      osc.start(t);
      osc.stop(t + dur + 0.06);
    });
  }

  function scheduleLoop(a, start) {
    CHORDS.forEach((chord, bar) => {
      const barTime = start + bar * BAR;
      bass(a, chord.bass, barTime, BAR * 0.94);
      pad(a, chord.tones.slice(0, 3), barTime, BAR);
      chord.pattern.forEach((toneIndex, step) => {
        const t = barTime + step * EIGHTH;
        const midi = chord.tones[toneIndex];
        pluck(a, midi, t, step === 0 ? 0.17 : (step % 2 === 0 ? 0.135 : 0.11), 1.65);
        if (step === 0) pluck(a, midi + 12, t + 0.014, 0.05, 2.1);
      });
    });
  }

  function schedule() {
    if (!audio || !audio.playing) return;
    const ctx = audio.ctx;
    const now = ctx.currentTime;
    // Если вкладка была свёрнута, не догоняем пропущенные такты
    if (audio.nextLoop < now - 0.2) audio.nextLoop = now + 0.12;
    while (audio.nextLoop < now + 1.2) {
      scheduleLoop(audio, audio.nextLoop);
      audio.nextLoop += EIGHTH * 32;
    }
  }

  function setButton(playing) {
    button.classList.toggle('is-playing', playing);
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Выключить романтическую музыку' : 'Включить романтическую музыку');
    button.title = playing ? 'Выключить романтику ♫' : 'Включить романтику ♫';
  }

  function notifyError(message) {
    document.dispatchEvent(new CustomEvent('love:toast', { detail: { message } }));
  }

  function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Web Audio не поддерживается');
    const ctx = new AC();

    const master = ctx.createGain();
    master.gain.value = 0.0001;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 22;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.012;
    compressor.release.value = 0.28;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.39;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2300;
    const wet = ctx.createGain();
    wet.gain.value = 0.24;
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(wet);
    wet.connect(master);

    audio = { ctx, master, delay, timer: null, nextLoop: 0, playing: true };

    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.8, now + 0.9);
    audio.nextLoop = now + 0.1;
    schedule();
    audio.timer = window.setInterval(schedule, 500);
    setButton(true);
  }

  function stop() {
    if (!audio) return;
    const old = audio;
    audio = null;
    old.playing = false;
    window.clearInterval(old.timer);
    try {
      const now = old.ctx.currentTime;
      old.master.gain.cancelScheduledValues(now);
      old.master.gain.setTargetAtTime(0.0001, now, 0.09);
    } catch (err) { /* контекст уже закрыт */ }
    window.setTimeout(() => {
      try { old.ctx.close(); } catch (err) { /* уже закрыт */ }
    }, 500);
    setButton(false);
  }

  button.addEventListener('click', () => {
    try {
      if (audio && audio.playing) stop();
      else start();
    } catch (err) {
      console.warn('Музыка недоступна:', err);
      notifyError('Не получилось включить музыку в этом браузере ♥');
    }
  });
})();
