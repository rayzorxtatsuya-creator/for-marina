/* ============================================================
   Сердечки: фон, взрывы, конфетти и след от курсора
   ============================================================ */
(() => {
  'use strict';

  const ambientCanvas = document.getElementById('heart-canvas');
  if (!ambientCanvas) return;

  const actx = ambientCanvas.getContext('2d');
  const burstCanvas = document.createElement('canvas');
  burstCanvas.className = 'burst-canvas';
  burstCanvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(burstCanvas);
  const bctx = burstCanvas.getContext('2d');

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let reduced = reducedQuery.matches;
  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = 1;

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const AMBIENT_COLORS = ['#e85577', '#f07f98', '#db3a60', '#f4a0b1', '#e9a15e', '#d44b70'];
  const BURST_COLORS = ['#ec486c', '#f46486', '#d42a53', '#ff9bb0', '#f7b26a', '#ff7a7a', '#c92a55'];
  const SPARK_COLORS = ['#f3b866', '#ffe2a8', '#ff9bb0', '#ffffff'];
  const TRAIL_COLORS = ['#ee5377', '#f58ba1', '#e9ab61', '#d9375d'];
  const CURSOR_HEART_PATH = 'M12 21.35s-7.6-4.7-10.1-9.3C.3 8.7 2.2 4.6 6.1 4.6c2.3 0 3.9 1.3 5.9 3.6 2-2.3 3.6-3.6 5.9-3.6 3.9 0 5.8 4.1 4.2 7.45-2.5 4.6-10.1 9.3-10.1 9.3z';

  /* ---------- Размеры ---------- */
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    for (const [canvas, ctx] of [[ambientCanvas, actx], [burstCanvas, bctx]]) {
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    syncAmbient();
  }

  /* ---------- Рисование форм ---------- */
  function heartShape(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, 6.2);
    ctx.bezierCurveTo(-8.8, -0.4, -8.8, -9.4, -4.3, -9.4);
    ctx.bezierCurveTo(-1.7, -9.4, -0.3, -7.8, 0, -5.8);
    ctx.bezierCurveTo(0.3, -7.8, 1.7, -9.4, 4.3, -9.4);
    ctx.bezierCurveTo(8.8, -9.4, 8.8, -0.4, 0, 6.2);
    ctx.closePath();
  }

  function drawHeart(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(size / 15, size / 15);
    ctx.fillStyle = color;
    heartShape(ctx);
    ctx.fill();
    ctx.restore();
  }

  function drawSpark(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    const r = size / 2;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TAU;
      const radius = i % 2 === 0 ? r : r * 0.28;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ---------- Фоновые сердечки ---------- */
  let ambient = [];

  function ambientTarget() {
    if (reduced) return 0;
    if (W < 640) return 9;
    if (W < 1024) return 13;
    return 17;
  }

  function makeAmbient(initial) {
    const mobile = W < 640;
    const size = rand(10, 25) * (mobile ? 0.86 : 1);
    return {
      x: rand(14, Math.max(15, W - 14)),
      y: initial ? rand(-30, H) : H + rand(24, 140),
      size,
      speed: rand(15, 36) * (0.72 + size / 46),
      color: pick(AMBIENT_COLORS),
      alpha: rand(0.12, 0.3) * (size > 21 ? 0.85 : 1),
      phase: rand(0, TAU),
      swayAmp: rand(14, 42),
      swaySpeed: rand(0.3, 0.85),
      rot: rand(-0.5, 0.5),
      rotSpeed: rand(-0.22, 0.22)
    };
  }

  function syncAmbient() {
    const target = ambientTarget();
    if (ambient.length > target) ambient.length = target;
    while (ambient.length < target) ambient.push(makeAmbient(true));
  }

  /* ---------- Частицы (взрывы и конфетти) ---------- */
  const particles = [];
  const MAX_PARTICLES = 420;

  function addParticle(p) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push(p);
  }

  /**
   * Взрыв сердечек в точке экрана.
   * opts: { power, spread, angle, gravity, sizeScale, lifeScale, colors, sparks }
   */
  function burstAt(x, y, count = 20, opts = {}) {
    const power = opts.power ?? 1;
    const spread = opts.spread ?? TAU;
    const angle = opts.angle ?? -Math.PI / 2;
    const full = spread >= TAU - 0.01;
    const total = reduced ? Math.max(3, Math.round(count * 0.35)) : count;
    const colors = opts.colors ?? BURST_COLORS;

    for (let i = 0; i < total; i++) {
      const a = full
        ? (i / total) * TAU + rand(-0.2, 0.2)
        : angle + ((i + rand(0, 1)) / total - 0.5) * spread;
      const speed = rand(150, 430) * power * (full ? rand(0.72, 1.12) : rand(0.82, 1.08));
      const isSpark = Math.random() < (opts.sparks ?? 0.15);
      const life = rand(0.85, 1.45) * (opts.lifeScale ?? 1) * (reduced ? 0.8 : 1);
      addParticle({
        x: x + rand(-7, 7),
        y: y + rand(-7, 7),
        vx: Math.cos(a) * speed + rand(-30, 30),
        vy: Math.sin(a) * speed + rand(-40, 20) - (full ? 55 : 0),
        gravity: opts.gravity ?? 430,
        drag: 0.986,
        size: (isSpark ? rand(8, 16) : rand(9, 21)) * (opts.sizeScale ?? 1),
        color: isSpark ? pick(SPARK_COLORS) : pick(colors),
        rot: rand(0, TAU),
        vr: rand(-5, 5),
        life,
        maxLife: life,
        alpha: 1,
        type: isSpark ? 'spark' : 'heart'
      });
    }
    wake();
  }

  function burstFromElement(el, count = 24, opts = {}) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) {
      burstAt(W / 2, H / 2, count, opts);
      return;
    }
    burstAt(r.left + r.width / 2, r.top + r.height / 2, count, {
      power: 1.1,
      gravity: 380,
      ...opts
    });
  }

  /** Дождь сердечек сверху */
  function rain(count = 32) {
    const total = reduced ? 8 : count;
    for (let i = 0; i < total; i++) {
      const isSpark = Math.random() < 0.14;
      const life = 4.6 + H / 500 + rand(0, 1.4);
      addParticle({
        x: rand(8, Math.max(9, W - 8)),
        y: rand(-H * 0.5, -14),
        vx: rand(-26, 26),
        vy: rand(55, 140),
        gravity: 48,
        drag: 1,
        size: isSpark ? rand(8, 15) : rand(11, 23),
        color: isSpark ? pick(SPARK_COLORS) : pick(BURST_COLORS),
        rot: rand(0, TAU),
        vr: rand(-2.4, 2.4),
        life,
        maxLife: life,
        alpha: 0.92,
        type: isSpark ? 'spark' : 'heart',
        sway: rand(0, TAU),
        swaySpeed: rand(0.6, 1.5),
        swayAmp: rand(12, 34)
      });
    }
    wake();
  }

  /** Праздничный салют из сердечек */
  function celebrate() {
    rain(reduced ? 10 : 38);
    burstAt(W * 0.5, H * 0.6, 28, { power: 1.25, gravity: 380, sizeScale: 1.08 });
    burstAt(W * 0.22, H * 0.7, 20, { power: 1.05, gravity: 360 });
    burstAt(W * 0.78, H * 0.7, 20, { power: 1.05, gravity: 360 });
  }

  /** Сердечки в центре экрана (для письма) */
  function screenBurst(count = 26) {
    burstAt(W * 0.5, H * 0.46, count, { power: 1.1, gravity: 350, sizeScale: 1.05 });
    rain(reduced ? 4 : 10);
  }

  /* ---------- Анимационный цикл ---------- */
  let lastTime = 0;
  let started = false;

  function wake() {
    if (started) return;
    started = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    /* Фон */
    actx.clearRect(0, 0, W, H);
    if (!reduced) {
      for (let i = ambient.length - 1; i >= 0; i--) {
        const h = ambient[i];
        h.phase += h.swaySpeed * dt;
        h.x += Math.cos(h.phase) * h.swayAmp * h.swaySpeed * dt;
        h.y -= h.speed * dt;
        h.rot += h.rotSpeed * dt;

        if (h.y < -40) {
          ambient.splice(i, 1);
          if (ambient.length < ambientTarget()) ambient.push(makeAmbient(false));
          continue;
        }
        actx.globalAlpha = h.alpha * (0.88 + 0.12 * Math.sin(h.phase * 1.7));
        drawHeart(actx, h.x, h.y, h.size, h.rot, h.color);
      }
      actx.globalAlpha = 1;
    }

    /* Взрывы и конфетти */
    bctx.clearRect(0, 0, W, H);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 100) {
        particles.splice(i, 1);
        continue;
      }
      const drag = Math.pow(p.drag, dt * 60);
      p.vx *= drag;
      p.vy = p.vy * drag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.swayAmp) {
        p.sway += p.swaySpeed * dt;
        p.x += Math.cos(p.sway) * p.swayAmp * dt;
      }
      const k = p.life / p.maxLife;
      const fade = k < 0.35 ? k / 0.35 : 1;
      bctx.globalAlpha = p.alpha * fade;
      if (p.type === 'spark') drawSpark(bctx, p.x, p.y, p.size, p.rot, p.color);
      else drawHeart(bctx, p.x, p.y, p.size, p.rot, p.color);
    }
    bctx.globalAlpha = 1;

    requestAnimationFrame(frame);
  }

  /* ---------- След от курсора ---------- */
  const cursorLayer = document.getElementById('cursor-layer');
  let lastTrailAt = 0;

  function spawnCursorHeart(x, y) {
    if (!cursorLayer || cursorLayer.childElementCount > 16) return;
    const size = rand(7, 13);
    const el = document.createElement('span');
    el.className = 'cursor-heart';
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
    el.style.color = pick(TRAIL_COLORS);
    el.style.setProperty('--x0', x + 'px');
    el.style.setProperty('--y0', y + 'px');
    el.style.setProperty('--dx', rand(-24, 24).toFixed(1) + 'px');
    el.style.setProperty('--dy', rand(-56, -26).toFixed(1) + 'px');
    el.style.setProperty('--s1', rand(0.35, 0.8).toFixed(2));
    el.style.setProperty('--r0', rand(-22, 22).toFixed(0) + 'deg');
    el.style.setProperty('--r1', rand(-65, 65).toFixed(0) + 'deg');
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CURSOR_HEART_PATH}"/></svg>`;
    cursorLayer.appendChild(el);
    const cleanup = () => el.remove();
    el.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, 1200);
  }

  window.addEventListener('pointermove', (e) => {
    if (!finePointer || reduced || e.pointerType === 'touch') return;
    const now = performance.now();
    if (now - lastTrailAt < 70) return;
    lastTrailAt = now;
    spawnCursorHeart(e.clientX, e.clientY);
  }, { passive: true });

  /* ---------- Маленькие сердечки при клике в любом месте ---------- */
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target && target.closest('input, textarea, select, .drawer, .skip-link')) return;
    burstAt(e.clientX, e.clientY, 4, {
      power: 0.55,
      gravity: 170,
      sizeScale: 0.72,
      lifeScale: 0.78,
      sparks: 0.08
    });
  }, { passive: true });

  /* ---------- Служебные события ---------- */
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('orientationchange', () => window.setTimeout(resize, 150), { passive: true });

  const onReducedChange = (e) => {
    reduced = e.matches;
    syncAmbient();
  };
  if (reducedQuery.addEventListener) reducedQuery.addEventListener('change', onReducedChange);
  else if (reducedQuery.addListener) reducedQuery.addListener(onReducedChange);

  document.addEventListener('visibilitychange', () => {
    lastTime = performance.now();
  });

  resize();
  wake();

  window.LoveHearts = {
    burstAt,
    burstFromElement,
    celebrate,
    screenBurst,
    rain,
    get isReduced() { return reduced; }
  };
})();
