(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const dialog = $('#detail-dialog');
  const dialogContent = $('#dialog-content');
  const form = $('#booking-form');
  const mobileMenu = $('#mobile-nav');
  const menuToggle = $('.menu-toggle');
  let requestContext = '';
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const diagonal = '<svg aria-hidden="true"><use href="#diagonal"/></svg>';

  const messengerCenters = JSON.parse($('#messenger-centers').textContent);

  function closeMenu() {
    mobileMenu.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
  }

  function openDialog(eyebrow, title, content) {
    closeMenu();
    dialogContent.innerHTML = `<span class="dialog-eyebrow">${eyebrow}</span><h2 class="dialog-title" id="dialog-title">${title}</h2>${content}`;
    dialog.showModal();
  }

  function goToBooking(context) {
    requestContext = context || '';
    if (dialog.open) dialog.close();
    closeMenu();
    form.elements.service.selectedIndex = /скол|трещин|ремонт (?:авто)?ст[её]к/i.test(context) ? 1 : /купить|оптов|продажа автост[её]кол/i.test(context) ? 2 : /детейлинг|плёнк|оклейк|полиров|тонир|шиномонтаж|шины|химчист|кондиционер|шумоизоляц/i.test(context) ? 3 : /обучени|сертификат/i.test(context) ? 4 : 0;
    $('#booking').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    form.elements.name.focus({ preventScroll: true });
  }

  document.addEventListener('click', (event) => {
    const book = event.target.closest('[data-book]');
    if (book) { goToBooking(book.dataset.book); if (book.dataset.bookCategory === 'consultation') form.elements.service.selectedIndex = 4; return; }

    const messenger = event.target.closest('[data-modal="telegram"], [data-modal="max"]');
    if (messenger) {
      const channel = messenger.dataset.modal;
      const links = messengerCenters.map(center =>
        `<a href="${escapeHTML(center[channel])}" target="_blank" rel="noopener">${escapeHTML(center.name)}${diagonal}</a>`
      );
      openDialog(
        channel === 'telegram' ? 'Связаться в Telegram' : 'Связаться в MAX',
        'Выберите свой центр.',
        `<div class="messenger-centers">${links.join('')}</div>`
      );
    }
  });

  menuToggle.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') !== 'true';
    mobileMenu.hidden = !expanded;
    menuToggle.setAttribute('aria-expanded', String(expanded));
    menuToggle.setAttribute('aria-label', expanded ? 'Закрыть меню' : 'Открыть меню');
  });
  const mobileMenuViewport = matchMedia('(max-width: 1000px)');
  mobileMenuViewport.addEventListener('change', (event) => {
    if (!event.matches) closeMenu();
  });
  mobileMenu.addEventListener('click', (event) => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || mobileMenu.hidden) return;
    const restoreFocus = mobileMenu.contains(document.activeElement) || document.activeElement === menuToggle;
    closeMenu();
    if (restoreFocus) menuToggle.focus({ preventScroll: true });
  });
  $('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });

  document.querySelectorAll('#glass-accordion details').forEach((detail) => {
    detail.addEventListener('toggle', () => {
      if (detail.open) document.querySelectorAll('#glass-accordion details').forEach((other) => { if (other !== detail) other.open = false; });
    });
  });

  form.elements.phone.addEventListener('input', () => form.elements.phone.setCustomValidity(''));
  form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''));
  form.elements.service.addEventListener('change', () => { requestContext = ''; });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const digits = form.elements.phone.value.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      form.elements.phone.setCustomValidity('Введите телефон: от 10 до 15 цифр.');
      form.elements.phone.reportValidity();
      return;
    }
    if (!form.elements.name.value.trim()) {
      form.elements.name.setCustomValidity('Укажите, как к вам обращаться.');
      form.elements.name.reportValidity();
      return;
    }
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const message = ['Здравствуйте! Хочу обратиться в Автостекло.рф.', '', `Имя: ${String(data.get('name')).trim()}`, `Телефон: ${String(data.get('phone')).trim()}`, `Автомобиль: ${String(data.get('car')).trim() || 'Уточню при разговоре'}`, `Услуга: ${data.get('service')}`, ...(requestContext ? [`Запрос: ${requestContext}`] : [])].join('\n');
    const mailto = 'mailto:avtosteklo.rf@yandex.ru?subject=' + encodeURIComponent('Заявка с сайта Автостекло.рф') + '&body=' + encodeURIComponent(message);
    openDialog('Заявка подготовлена', 'Осталось отправить.', `<p class="dialog-description">Проверьте текст. Кнопка ниже откроет вашу почту с готовым письмом. Заявка ещё не отправлена.</p><div class="prepared-message">${escapeHTML(message)}</div><div class="dialog-actions"><a class="btn accent" href="${escapeHTML(mailto)}">Открыть почту ${diagonal}</a><button class="btn dark" id="copy-request">Скопировать текст</button></div><p class="dialog-description" id="copy-request-status" role="status" aria-live="polite" aria-atomic="true"></p>`);
    const copyStatus = $('#copy-request-status');
    $('#copy-request').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(message);
        copyStatus.textContent = 'Текст заявки скопирован';
      }
      catch {
        let area = dialogContent.querySelector('.fallback-copy');
        if (!area) {
          area = document.createElement('textarea');
          area.className = 'fallback-copy'; area.value = message; area.readOnly = true;
          area.setAttribute('aria-label', 'Текст заявки для копирования');
          dialogContent.append(area);
        }
        area.focus(); area.select();
        copyStatus.textContent = 'Текст выделен в поле ниже. Скопируйте его через меню устройства или нажмите Ctrl+C / ⌘C.';
      }
    });
  });

  const notice = $('#cookie-banner');
  try { notice.hidden = localStorage.getItem('avtosteklo-cookie-notice') === 'seen'; } catch { notice.hidden = false; }
  $('#cookie-accept').addEventListener('click', () => { notice.hidden = true; try { localStorage.setItem('avtosteklo-cookie-notice', 'seen'); } catch { /* The notice can still be dismissed when storage is unavailable. */ } });
  $('#cookie-settings').addEventListener('click', () => { notice.hidden = false; $('#cookie-accept').focus(); });
})();
