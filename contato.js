(() => {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  const message = form.querySelector('#message');
  if (message && message.maxLength > 0) {
    const count = document.createElement('span');
    count.className = count.id = 'message-count';
    message.after(count);
    message.setAttribute('aria-describedby', [message.getAttribute('aria-describedby'), count.id].filter(Boolean).join(' '));

    // A contagem usa a mesma unidade do maxlength nativo. Evita anunciar cada tecla.
    const updateCount = () => {
      count.textContent = message.value.length + ' de ' + message.maxLength + ' caracteres';
    };
    updateCount();
    message.addEventListener('input', updateCount);
    window.addEventListener('pageshow', updateCount);
    form.addEventListener('reset', () => requestAnimationFrame(updateCount));
  }

  const requiredMessages = {
    name: 'Digite seu nome.',
    email: 'Informe seu e-mail.',
    'privacy-awareness': 'Para continuar, confirme a leitura da Política de Privacidade.'
  };

  // A validação nativa continua ativa. Somente os campos obrigatórios recebem
  // orientações locais. O envio e seu estado de progresso ficam em site.js.
  let firstInvalid = null;
  // Ao tocar outro controle, aguardar o fim do gesto antes de mudar a altura
  // do formulário. Uma mensagem longa poderia deslocar o alvo do clique.
  let pressing = false;
  let pendingCheck;
  form.addEventListener('pointerdown', () => { pressing = true }, true);
  function finishPress() {
    pressing = false;
    if (pendingCheck) requestAnimationFrame(pendingCheck);
    pendingCheck = null;
  }
  window.addEventListener('pointerup', finishPress, true);
  window.addEventListener('pointercancel', finishPress, true);
  window.addEventListener('blur', finishPress);
  for (const field of form.querySelectorAll('input[required]')) {
    const group = field.closest('.form-group, .privacy-consent');
    if (!group || !requiredMessages[field.id]) continue;

    const error = document.createElement('span');
    error.className = 'contact-error';
    error.id = field.id + '-error';
    error.setAttribute('aria-live', 'polite');
    group.append(error);
    const description = field.getAttribute('aria-describedby');

    function showError(visible) {
      if (visible && !field.validity.valid) {
        const text = field.validity.typeMismatch
          ? 'Confira o e-mail. Use um endereço como nome@exemplo.com.'
          : requiredMessages[field.id];
        if (error.textContent !== text) error.textContent = text;
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', [description, error.id].filter(Boolean).join(' '));
      } else {
        error.textContent = '';
        field.removeAttribute('aria-invalid');
        if (description) field.setAttribute('aria-describedby', description);
        else field.removeAttribute('aria-describedby');
      }
    }

    function validateName() {
      if (field.id === 'name') {
        field.setCustomValidity(field.value && !field.value.trim() ? requiredMessages.name : '');
      }
    }

    function resetField() {
      validateName();
      showError(false);
    }

    field.addEventListener('invalid', event => {
      event.preventDefault();
      showError(true);
      if (firstInvalid) return;
      firstInvalid = field;
      requestAnimationFrame(() => {
        if (!firstInvalid.validity.valid) firstInvalid.focus();
        firstInvalid = null;
      });
    });
    field.addEventListener('input', () => {
      validateName();
      if (error.textContent) showError(true);
    });
    field.addEventListener('blur', event => {
      if (field.type === 'checkbox' || !field.value || event.relatedTarget?.type === 'submit') return;
      if (pressing) pendingCheck = () => showError(true);
      else showError(true);
    });
    resetField();
    window.addEventListener('pageshow', resetField);
    form.addEventListener('reset', () => requestAnimationFrame(resetField));
  }
})();
