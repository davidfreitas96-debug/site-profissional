(() => {
  const template = document.getElementById('reviews-template');
  if (!template) return;

  // O servidor inclui somente dados já aprovados para este uso. Nunca incluir
  // textos pendentes, identificadores ou documentos de autorização no HTML.
  const data = document.getElementById('reviews-data');
  let entries;
  try {
    entries = JSON.parse(data?.textContent || '[]');
  } catch {
    return;
  }
  if (!Array.isArray(entries)) return;
  const reviews = entries.filter(review => review && review.approved === true
    && Object.keys(review).every(key => ['comment', 'stars', 'platform', 'approved'].includes(key))
    && typeof review.comment === 'string' && review.comment.trim()
    && Number.isInteger(review.stars) && review.stars >= 1 && review.stars <= 5
    && ['Google', 'Conexa'].includes(review.platform));

  if (!reviews.length) {
    template.remove();
    return;
  }

  const section = template.content.querySelector('section');
  const grid = section.querySelector('.reviews-grid');
  const more = section.querySelector('#more-reviews');
  const toggle = section.querySelector('.reviews-toggle');
  const model = grid.querySelector('.review');
  model.remove();

  const cards = reviews.map(({ comment, stars, platform }) => {
    const item = model.cloneNode(true);
    if (comment.length > 300) item.classList.add('review-long');
    item.querySelector('blockquote').textContent = comment;
    item.querySelector('.review-source').textContent = platform;
    const rating = item.querySelector('.review-rating');
    rating.setAttribute('aria-label', `${stars} de 5 estrelas`);
    rating.textContent = '★'.repeat(stars);
    return {item, platform};
  });

  const filters = section.querySelector('.review-filters');
  const platforms = [...new Set(reviews.map(r => r.platform))];
  const label = toggle.querySelector('span');
  function render(platform) {
    grid.replaceChildren();
    more.replaceChildren();
    more.hidden = true;
    toggle.setAttribute('aria-expanded','false');
    label.textContent = 'Ver mais avaliações';
    const items = cards.filter(card => !platform || platform === card.platform);
    items.forEach(({item}, i) => {
      item.removeAttribute('tabindex');
      if (i === 2) item.tabIndex = -1;
      (i < 2 ? grid : more).append(item);
    });
    toggle.hidden = items.length <= 2;
    for (const btn of filters.children) btn.setAttribute('aria-pressed', String(btn.value === platform));
  }

  if (platforms.length > 1) {
    for (const platform of ['', ...platforms]) {
      const option = document.createElement('button');
      option.type = 'button';
      option.value = platform;
      option.textContent = platform || 'Todas';
      option.addEventListener('click', () => {
        if (option.getAttribute('aria-pressed') !== 'true') render(platform);
      });
      filters.append(option);
    }
  } else {
    filters.hidden = true;
    section.querySelector('.eyebrow').textContent = platforms[0];
  }
  render('');
  if (cards.length <= 2) {
    toggle.remove();
    more.remove();
  } else {
    toggle.addEventListener('click', () => {
      const expand = more.hidden;
      more.hidden = !expand;
      toggle.setAttribute('aria-expanded', String(expand));
      label.textContent = expand ? 'Ver menos avaliações' : 'Ver mais avaliações';
      const target = expand ? more.firstElementChild : toggle;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:expand?'start':'center',behavior:'instant'});
    });
  }
  template.replaceWith(section);
})();
