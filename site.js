(() => {
  document.documentElement.classList.add('js');
  const emblem = document.querySelector('.logo-picture img');
  if (emblem) {
    const restore = () => { emblem.src = 'images/logo-icon.webp'; };
    if (emblem.complete && !emblem.naturalWidth) restore();
    else emblem.addEventListener('error', restore, { once: true });
  }
  const identity = document.querySelector('.logo-text .signature-art img');
  if (identity) {
    const fallback = () => document.documentElement.classList.add('identity-fallback');
    if (identity.complete && !identity.naturalWidth) fallback();
    else identity.addEventListener('error', fallback, { once: true });
  }
  // Abrir links diretos na seção pedida sem percorrer toda a página.
  if (location.hash) {
    const root = document.documentElement;
    root.classList.add('initial-anchor');
    window.addEventListener('pageshow', () => {
      requestAnimationFrame(() => root.classList.remove('initial-anchor'));
    }, { once: true });
  }
  const navToggle = document.getElementById('navToggle');
  const navigation = document.getElementById('navigation');
  const logoLink = document.querySelector('.logo-area');
  const mobilePortalLink = document.querySelector('.mobile-portal-link');
  // Mantido em sincronia com o breakpoint do menu em inicio.css.
  const mobileNavigation = window.matchMedia('(max-width: 1099px)');

  const setNavigationState = (open, { returnFocus = false } = {}) => {
    if (!navToggle || !navigation) return;

    const mobile = mobileNavigation.matches;
    const shouldOpen = mobile && open;
    navigation.classList.toggle('nav-open', shouldOpen);
    navToggle.classList.toggle('open', shouldOpen);
    navToggle.setAttribute('aria-expanded', String(shouldOpen));
    navToggle.setAttribute('aria-label', shouldOpen ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('menu-open', shouldOpen);

    if (mobilePortalLink) {
      if (shouldOpen) {
        mobilePortalLink.setAttribute('inert', '');
        mobilePortalLink.setAttribute('aria-hidden', 'true');
      } else {
        mobilePortalLink.removeAttribute('inert');
        mobilePortalLink.removeAttribute('aria-hidden');
      }
    }

    if (mobile && !shouldOpen) {
      navigation.setAttribute('inert', '');
      navigation.setAttribute('aria-hidden', 'true');
      navigation.querySelectorAll('a').forEach((link) => link.setAttribute('tabindex', '-1'));
    } else {
      navigation.removeAttribute('inert');
      navigation.removeAttribute('aria-hidden');
      navigation.querySelectorAll('a').forEach((link) => link.removeAttribute('tabindex'));
    }

    if (returnFocus && !shouldOpen) navToggle.focus();
  };

  if (navToggle && navigation) {
    setNavigationState(false);

    navToggle.addEventListener('click', () => {
      const willOpen = navToggle.getAttribute('aria-expanded') !== 'true';
      setNavigationState(willOpen);
    });

    navigation.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', (event) => {
        setNavigationState(false);

        if (event.detail !== 0 || !link.hash) return;
        const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (!target) return;
        target.setAttribute('tabindex', '-1');
        window.requestAnimationFrame(() => target.focus({ preventScroll: true }));
      });
    });

    logoLink?.addEventListener('click', () => setNavigationState(false));

    document.addEventListener('keydown', (event) => {
      if (!mobileNavigation.matches || navToggle.getAttribute('aria-expanded') !== 'true') return;

      if (event.key === 'Escape') {
        event.preventDefault();
        setNavigationState(false, { returnFocus: true });
        return;
      }

      if (event.key !== 'Tab') return;
      const focusable = [...navigation.querySelectorAll('a'), navToggle];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    const handleViewportChange = () => setNavigationState(false);
    if (typeof mobileNavigation.addEventListener === 'function') {
      mobileNavigation.addEventListener('change', handleViewportChange);
    } else {
      mobileNavigation.addListener(handleViewportChange);
    }
    window.addEventListener('orientationchange', handleViewportChange);
    window.addEventListener('resize', () => {
      if (navToggle.getAttribute('aria-expanded') === 'true') handleViewportChange();
    }, { passive: true });
    window.addEventListener('pageshow', () => setNavigationState(false));
  }

  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    const updateHeaderState = () => {
      siteHeader.classList.toggle('is-scrolled', window.scrollY > 18);
    };
    updateHeaderState();
    window.addEventListener('scroll', updateHeaderState, { passive: true });
  }

  // O atalho fixo não deve cobrir comentários nem o aviso de urgência.
  const floatingContact = document.querySelector('.whatsapp-float');
  if (floatingContact && 'IntersectionObserver' in window) {
    const visible = new Set();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      floatingContact.classList.toggle('is-obstructing', visible.size > 0);
    });
    document.querySelectorAll('#inicio, #avaliacoes, #agendamento, #contato, #duvidas, #atendimentos').forEach(el => observer.observe(el));
  }

  const year = document.getElementById('current-year');
  if (year) year.textContent = new Date().getFullYear();

  const contactForm = document.querySelector('.contact-form');
  if (contactForm) {
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const submitStatus = contactForm.querySelector('.form-submit-status');
    const nextField = contactForm.querySelector('input[name="_next"]');
    const defaultLabel = submitButton?.dataset.submitLabel || submitButton?.textContent.trim() || 'Enviar mensagem';

    const resetSubmitState = () => {
      contactForm.removeAttribute('aria-busy');
      delete contactForm.dataset.submitting;
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = defaultLabel;
      }
      if (submitStatus) submitStatus.textContent = '';
    };

    contactForm.addEventListener('submit', (event) => {
      if (contactForm.hasAttribute('data-local-preview')) {
        event.preventDefault();
        if (submitStatus) submitStatus.textContent = 'Campos conferidos. Na prévia local, nenhuma mensagem é enviada.';
        return;
      }
      if (contactForm.dataset.submitting === 'true') {
        event.preventDefault();
        return;
      }

      if (nextField && /^https?:$/.test(window.location.protocol)) {
        nextField.value = new URL('obrigado.html', window.location.href).href;
      }

      contactForm.dataset.submitting = 'true';
      contactForm.setAttribute('aria-busy', 'true');
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Enviando…';
      }
      if (submitStatus) {
        submitStatus.textContent = 'Enviando sua mensagem. Aguarde a confirmação.';
      }
    });

    window.addEventListener('pageshow', resetSubmitState);
  }

  // Destaque da seção atual e seleção do serviço, sem gravar preferências.
  const sections = [...document.querySelectorAll('main > section[id], footer[id]')];
  const links = [...document.querySelectorAll('.navigation a[href^="#"]')];
  if (links.length && siteHeader) {
    let scheduled = false;
    function highlight() {
      scheduled = false;
      const line = siteHeader.offsetHeight + innerHeight * .2;
      const current = scrollY + innerHeight >= document.documentElement.scrollHeight - 3
        ? sections.at(-1) : sections.filter(el => el.getBoundingClientRect().top <= line).at(-1);
      for (const a of links) {
        if (a.hash === '#' + current?.id) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      }
    }
    function refresh() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(highlight);
    }
    highlight();
    for (const name of ['scroll', 'resize', 'pageshow']) window.addEventListener(name,refresh,{passive:true});
    document.addEventListener('toggle',refresh,true);
  }
  document.querySelectorAll('[data-choice]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const select = document.getElementById('service');
      const option = select?.options[Number(link.dataset.choice)];
      if (!option) return;
      select.value = option.value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      const formTitle = document.getElementById('contact-title');
      if (formTitle) {
        formTitle.tabIndex = -1;
        formTitle.focus({preventScroll:true});
      }
    });
  });
  const search = document.querySelector('.faq-search');
  if (search) {
    const field = search.querySelector('input');
    const clear = search.querySelector('button');
    const status = search.querySelector('[role="status"]');
    const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
    const rows = [...document.querySelectorAll('.faq-item')].map(item => ({
      item, value: clean(item.textContent.replace(/\s+/g, ' '))
    }));
    function filter() {
      const query = clean(field.value.trim());
      const words = query.split(/\s+/);
      let total = 0;
      for (const {item, value} of rows) {
        item.hidden = !words.every(word => value.includes(word));
        if (!item.hidden) total++;
      }
      clear.hidden = !field.value;
      status.textContent = !query ? '' : !total ? 'Nenhuma pergunta encontrada. Tente outro termo.'
        : total === 1 ? '1 pergunta encontrada.' : total + ' perguntas encontradas.';
    }
    search.hidden = false;
    field.addEventListener('input',filter);
    clear.addEventListener('click', () => {field.value = ''; filter(); field.focus()});
    window.addEventListener('pageshow', filter);
    filter();
  }

  // Ao abrir um item mais abaixo, compensar a altura do item recolhido.
  document.querySelectorAll('details[name]').forEach(card => {
    card.addEventListener('toggle',()=>{
      if (card.open && card.contains(document.activeElement) &&
        card.getBoundingClientRect().top < siteHeader.offsetHeight)
        card.scrollIntoView({block:'start',behavior:'instant'});
    });
  });
  const cover = document.querySelector('.hero-section');
  const fine = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
  cover?.addEventListener('pointermove', event => {
    if (!fine.matches) return;
    cover.style.setProperty('--tx', ((event.clientX / innerWidth - .5) * 15) + 'px');
    cover.style.setProperty('--ty', ((event.clientY / innerHeight - .5) * 11) + 'px');
  },{passive:true});
})();
