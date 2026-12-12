(() => {
  const splash = document.querySelector('dialog.site-splash');
  if (!splash?.showModal) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const logos = [...splash.querySelectorAll('img')];

  if (splash.hasAttribute('data-patient')) {
    // O espaço público não armazena dados nem repete a passagem na navegação interna.
    if (document.referrer) {
      const originPage = new URL(document.referrer);
      if (originPage.origin === location.origin && !['/', '/index.html'].includes(originPage.pathname)) return;
    }
  } else {
    // Entradas por âncora e recargas também contam como visita à página inicial.
    try {
      const key = 'dfs-splash-seen';
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, 'true');
    } catch {
      return;
    }
  }
  if (location.hash || motion.matches || !logos.length) return;

  const events = new AbortController();
  const options = { signal: events.signal };
  let frame;

  function finish() {
    if (events.signal.aborted) return;
    events.abort();
    cancelAnimationFrame(frame);
    if (splash.open) splash.close();
  }

  // Os fios da arte original formam duas superfícies torcidas nos cantos.
  // A câmera permanece fixa. A profundidade varia ao longo de cada fio.
  function drawThreads(timeline) {
    const canvas = splash.querySelector('canvas');
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const duration = timeline.effect.getComputedTiming().duration;
    let width, height;

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(1800000 / (width * height)));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function ribbon(time, opposite) {
      const scale = Math.min(width, height);
      const phase = 0.46 * (1 - time) ** 3 - time * 0.42 + (opposite ? 0.38 : 0);
      const lift = 0.22 * (1 - time) ** 5 + Math.max(0, time - 0.65) ** 2 * 2;
      const color = ctx.createLinearGradient(0, 0, width * 0.85, 0);
      color.addColorStop(0, '#b88b50');
      color.addColorStop(0.25, '#ffe1a2');
      color.addColorStop(0.52, opposite ? '#8cc0ba' : '#c78a70');
      color.addColorStop(1, 'transparent');
      ctx.strokeStyle = color;
      ctx.fillStyle = '#ffe3a8';
      for (let line = 0; line <= 30; line++) {
        const offset = line / 30 - 0.5;
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const u = i / 80 - 0.16;
          const twist = 6.6 * u + phase * 1.8;
          const z = offset * Math.sin(twist) * 0.32;
          const perspective = 1 / (1 - z);
          const curve = 0.33 - 0.53 * u - 0.075 * Math.sin(u * 7 + phase);
          const x = width * (0.5 + (u - 0.5) * perspective);
          const y = height * (curve - lift) + scale * offset * 0.34 * Math.cos(twist) * perspective;
          ctx.lineTo(x, y);
          if (line % 6 === 0 && i === 21 + (line * 7) % 36) {
            ctx.globalAlpha = 0.72;
            ctx.fillRect(x - 1, y - 1, 2, 2);
          }
        }
        ctx.globalAlpha = line % 10 === 0 ? 0.29 : 0.02 + 0.08 * (offset + 0.5);
        ctx.lineWidth = line % 10 === 0 ? 1 : 0.65;
        ctx.stroke();
      }
    }

    function draw() {
      if (!splash.open) return;
      const time = timeline.currentTime / duration;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ribbon(time, false);
      ctx.translate(width, height);
      ctx.rotate(Math.PI);
      ribbon(time, true);
      ctx.restore();
      if (time < 1) frame = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize, options);
    draw();
  }

  function start() {
    if (location.hash || motion.matches || document.hidden || window.scrollY ||
        document.activeElement !== document.body || logos.some(logo => logo.complete && !logo.naturalWidth)) return;

    splash.addEventListener('close', finish, options);
    logos.forEach(logo => logo.addEventListener('error', finish, options));
    motion.addEventListener('change', finish, options);
    window.addEventListener('pagehide', finish, options);
    window.addEventListener('hashchange', finish, options);
    document.addEventListener('visibilitychange', finish, options);

    // A linha do tempo do navegador começa no primeiro quadro renderizado.
    // Encerrar também em caso de cancelamento, sem um segundo relógio em JS.
    try {
      splash.showModal();
      const timeline = splash.getAnimations().find(a => a.animationName === 'splash-exit');
      if (!timeline) return finish();
      timeline.finished.then(finish, finish);
      // Se a arte ainda estiver carregando ao revelar o nome, manter a fonte local
      // até o fim da abertura para evitar uma troca de assinatura durante a leitura.
      const name = splash.querySelector('.splash-name');
      const signature = name?.querySelector('img');
      if (signature && !signature.complete) {
        name.classList.add('is-lettering');
        signature.addEventListener('load', () => {
          const progress = timeline.currentTime / timeline.effect.getComputedTiming().duration;
          if (progress < 0.13) name.classList.remove('is-lettering');
        }, options);
      }
      drawThreads(timeline);
    } catch {
      finish();
    }
  }

  requestAnimationFrame(start);
})();
