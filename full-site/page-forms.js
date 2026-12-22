(() => {
  'use strict';

  const recipient = 'avtosteklo.rf@yandex.ru';
  const variants = {
    career: {
      subject: 'Анкета кандидата — АВТОСТЕКЛО.РФ',
      heading: 'Анкета подготовлена',
      messageLabel: 'О себе и желаемой работе'
    },
    review: {
      subject: 'Отзыв — АВТОСТЕКЛО.РФ',
      heading: 'Отзыв подготовлен',
      messageLabel: 'Отзыв'
    }
  };

  function initialize() {
    document.querySelectorAll('form[data-prepared-form]').forEach((form) => {
      const variant = variants[form.dataset.preparedForm];
      const result = form.querySelector('.fs-form-result')
        || form.parentElement?.querySelector('.fs-form-result');
      if (!variant || !result || form.dataset.preparedFormReady) return;

      const heading = result.querySelector('h3');
      const preview = result.querySelector('pre');
      const mailLink = result.querySelector('[data-send-mail]');
      const copyButton = result.querySelector('[data-copy-message]');
      const status = result.querySelector('[role="status"]');
      if (!heading || !preview || !mailLink || !copyButton || !status) return;

      const field = (name) => {
        const control = form.elements.namedItem(name);
        return control && typeof control.value === 'string' ? control : null;
      };
      const name = field('name');
      const phone = field('phone');
      const message = field('message');
      const consent = field('consent');
      if (!name || !phone || !message || !consent) return;

      form.dataset.preparedFormReady = 'true';
      // Run normalization first, then use the browser's own validation UI.
      form.noValidate = true;
      [name, phone, message, consent].forEach((control) => {
        control.required = true;
        const clearError = () => control.setCustomValidity('');
        control.addEventListener('input', clearError);
        control.addEventListener('change', clearError);
      });
      copyButton.type = 'button';
      let preparedMessage = '';
      let fallback = null;

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        name.value = name.value.trim();
        phone.value = phone.value.trim();
        message.value = message.value.trim();
        const email = field('email');
        if (email) email.value = email.value.trim();

        name.setCustomValidity(name.value ? '' : 'Укажите ваше имя.');
        message.setCustomValidity(message.value ? '' : 'Добавьте текст сообщения.');
        const digits = phone.value.replace(/\D/g, '');
        phone.setCustomValidity(digits.length >= 10 && digits.length <= 15
          ? '' : 'Укажите телефон: от 10 до 15 цифр.');
        consent.setCustomValidity(consent.checked
          ? '' : 'Подтвердите согласие на обработку персональных данных.');
        if (!form.reportValidity()) return;

        const lines = [
          variant.subject,
          '',
          `Имя: ${name.value}`,
          `Телефон: ${phone.value}`
        ];
        [['email', 'Email'], ['city', 'Город'], ['experience', 'Опыт работы'], ['rating', 'Оценка']]
          .forEach(([key, label]) => {
            const value = field(key)?.value.trim();
            if (value) lines.push(`${label}: ${value}`);
          });
        lines.push('', `${variant.messageLabel}:`, message.value);
        preparedMessage = lines.join('\n');

        heading.textContent = variant.heading;
        preview.textContent = preparedMessage;
        mailLink.href = `mailto:${recipient}?subject=${encodeURIComponent(variant.subject)}&body=${encodeURIComponent(preparedMessage)}`;
        fallback?.remove();
        fallback = null;
        result.hidden = false;
        status.textContent = 'Ничего не отправлено. Откройте письмо в почтовой программе или скопируйте текст.';
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        result.scrollIntoView({ behavior: 'auto', block: 'nearest' });
      });

      copyButton.addEventListener('click', async () => {
        if (!preparedMessage) return;
        copyButton.disabled = true;
        try {
          if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(preparedMessage);
          fallback?.remove();
          fallback = null;
          status.textContent = 'Текст скопирован. Вы можете вставить его в письмо или сообщение.';
        } catch {
          fallback?.remove();
          fallback = document.createElement('textarea');
          fallback.className = 'fs-copy-fallback';
          fallback.readOnly = true;
          fallback.rows = 8;
          fallback.value = preparedMessage;
          fallback.setAttribute('aria-label', 'Подготовленный текст для копирования');
          result.append(fallback);
          fallback.focus();
          fallback.select();
          fallback.setSelectionRange(0, fallback.value.length);
          let copied = false;
          try {
            copied = document.execCommand('copy');
          } catch {
            // Keep the selected text available for manual copying.
          }
          if (copied) {
            fallback.remove();
            fallback = null;
            status.textContent = 'Текст скопирован. Вы можете вставить его в письмо или сообщение.';
          } else {
            status.textContent = 'Текст выделен в поле ниже. Скопируйте его через меню устройства или нажмите Ctrl+C / ⌘C.';
          }
        } finally {
          copyButton.disabled = false;
          if (!fallback) copyButton.focus({ preventScroll: true });
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
