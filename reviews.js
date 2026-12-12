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

  reviews.forEach(({ comment, stars, platform }, index) => {
    const item = model.cloneNode(true);
    if (comment.length > 300) item.classList.add('review-long');
    item.querySelector('blockquote').textContent = comment;
    item.querySelector('.review-source').textContent = platform;
    const rating = item.querySelector('.review-rating');
    rating.setAttribute('aria-label', `${stars} de 5 estrelas`);
    rating.textContent = '★'.repeat(stars);
    (index < 2 ? grid : more).append(item);
  });

  if (!more.childElementCount) {
    toggle.remove();
    more.remove();
  } else {
    const firstNew = more.firstElementChild;
    firstNew.tabIndex = -1;
    toggle.addEventListener('click', () => {
      const expand = more.hidden;
      more.hidden = !expand;
      toggle.setAttribute('aria-expanded', String(expand));
      toggle.querySelector('span').textContent = expand ? 'Ver menos avaliações' : 'Ver mais avaliações';
      const target = expand ? firstNew : toggle;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: expand ? 'start' : 'center', behavior: 'instant' });
    });
  }
  template.replaceWith(section);
})();
