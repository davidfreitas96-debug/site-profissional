/* Interações locais do espaço público. Sem cookies, armazenamento ou requisições. */
(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const revealTargets = document.querySelectorAll('[data-portal-reveal]');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('portal-motion-ready');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -36px 0px' });
    revealTargets.forEach((target) => revealObserver.observe(target));
  } else {
    revealTargets.forEach((target) => target.classList.add('is-visible'));
  }

  const normalize = (value) => value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  document.querySelectorAll('[data-portal-year]').forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  const current = document.body.dataset.portalPage || '';
  document.querySelectorAll('[data-portal-nav]').forEach((link) => {
    if (link.dataset.portalNav === current) link.setAttribute('aria-current', 'page');
  });

  const more = document.querySelector('.portal-more');
  if (more) {
    const summary = more.querySelector('summary');
    const route = (path) => path.replace(/\/index\.html$/, '/');
    more.querySelectorAll('a').forEach((link) => {
      if (route(link.pathname) !== route(location.pathname)) return;
      document.querySelector('.portal-desktop-nav [aria-current]')?.removeAttribute('aria-current');
      link.setAttribute('aria-current', 'page');
    });
    const closeOutside = (event) => {
      if (more.open && !more.contains(event.target)) more.open = false;
    };
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    more.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !more.open) return;
      more.open = false;
      summary.focus();
    });
  }

  document.querySelectorAll('[data-local-search]').forEach((panel) => {
    const input = panel.querySelector('[data-search-input]');
    const status = panel.querySelector('[data-search-status]');
    const targetName = panel.dataset.localSearch;
    const items = Array.from(document.querySelectorAll(`[data-search-group="${targetName}"]`));
    const filters = Array.from(panel.querySelectorAll('[data-filter]'));
    let activeFilter = 'todos';

    const update = () => {
      const query = normalize(input?.value.trim() || '');
      let shown = 0;
      items.forEach((item) => {
        const haystack = normalize(`${item.textContent} ${item.dataset.categories || ''} ${item.dataset.keywords || ''}`);
        const categories = (item.dataset.categories || '').split(' ');
        const matchesQuery = !query || haystack.includes(query);
        const matchesFilter = activeFilter === 'todos' || categories.includes(activeFilter);
        item.hidden = !(matchesQuery && matchesFilter);
        if (!item.hidden) shown += 1;
      });
      if (status) status.textContent = `${shown} ${shown === 1 ? 'resultado encontrado' : 'resultados encontrados'}.`;
    };

    input?.addEventListener('input', update);
    filters.forEach((button) => {
      button.addEventListener('click', () => {
        activeFilter = button.dataset.filter || 'todos';
        filters.forEach((candidate) => candidate.setAttribute('aria-pressed', String(candidate === button)));
        update();
      });
    });
    update();
  });

  // Em telas estreitas o foco no campo pode deixar a nova pergunta acima do cabeçalho.
  const workspace = document.querySelector('[data-tool-workspace]');
  if (workspace) {
    document.addEventListener('click', (event) => {
      if (!event.target.closest('[data-start-tool], [data-tool-back], [data-tool-next], [data-tool-skip], [data-tool-exit]')) return;
      if (workspace.hidden) {
        document.activeElement?.scrollIntoView({ behavior: 'instant', block: 'nearest' });
        return;
      }
      const question = workspace.querySelector('[data-tool-question-area]');
      const stage = question.hidden ? workspace.querySelector('[data-tool-summary]') : question;
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      const bottom = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0;
      const field = stage.querySelector('textarea, input');
      const fits = field && field.getBoundingClientRect().bottom - workspace.getBoundingClientRect().top < innerHeight - top - bottom;
      const target = fits ? workspace : stage;
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
  }

  document.querySelectorAll('[data-copy-value]').forEach((button) => {
    button.addEventListener('click', async () => {
      const selector = button.dataset.copyValue;
      const source = selector ? document.querySelector(selector) : null;
      if (!source) return;
      const text = source.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'Copiado';
      } catch (error) {
        button.textContent = 'Selecione e copie o texto';
      }
    });
  });

  if (window.location.hash) {
    window.addEventListener('load', () => {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) target.setAttribute('tabindex', '-1');
    }, { once: true });
  }
})();
