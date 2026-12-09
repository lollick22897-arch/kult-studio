/* ==========================================================================
   KULT STUDIO — Логика интерфейса
   1. Мобильное меню (Escape, клик вне меню, aria-expanded)
   2. Активный пункт навигации при скролле
   3. WAI-ARIA вкладки прайса (клик + ArrowLeft/ArrowRight/Home/End)
   4. Единое состояние выбора услуги, мастера, чипсов времени и сводки «Ваш визит»
   5. Ненавязчивый toast-фидбэк и мобильный липкий CTA-бар
   6. Копирование адреса без alert() (inline-статус + fallback для file://)
   7. Маска телефона +7 (___) ___-__-__ со свободным Backspace и валидация формы
   8. Доступные модальные окна (Escape, focus-trap, scroll-lock, возврат фокуса)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrollToElement(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------------
     1. МОБИЛЬНОЕ МЕНЮ
     ------------------------------------------------------------------------ */
  const siteHeader = document.getElementById('siteHeader');
  const burgerBtn = document.getElementById('burgerBtn');
  const mainNav = document.getElementById('mainNav');

  function setMenuOpen(isOpen, restoreFocus = false) {
    if (!burgerBtn || !mainNav) return;
    mainNav.classList.toggle('is-open', isOpen);
    burgerBtn.setAttribute('aria-expanded', String(isOpen));
    burgerBtn.setAttribute(
      'aria-label',
      isOpen ? 'Закрыть меню навигации' : 'Открыть меню навигации'
    );
    if (!isOpen && restoreFocus) {
      burgerBtn.focus();
    }
  }

  if (burgerBtn && mainNav) {
    burgerBtn.addEventListener('click', () => {
      const nextState = !mainNav.classList.contains('is-open');
      setMenuOpen(nextState);
    });

    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        setMenuOpen(false);
      });
    });

    document.addEventListener('click', (event) => {
      if (!mainNav.classList.contains('is-open')) return;
      if (siteHeader && !siteHeader.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mainNav.classList.contains('is-open')) {
        setMenuOpen(false, true);
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. АКТИВНАЯ ПОДСВЕТКА ПУНКТА НАВИГАЦИИ ПРИ СКРОЛЛЕ
     ------------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
  const observedSections = navLinks
    .map((link) => document.getElementById(link.dataset.navLink))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visible) return;
        const activeId = visible.target.id;

        navLinks.forEach((link) => {
          const isCurrent = link.dataset.navLink === activeId;
          link.classList.toggle('is-active', isCurrent);
          if (isCurrent) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    observedSections.forEach((section) => sectionObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     3. WAI-ARIA ВКЛАДКИ УСЛУГ
     ------------------------------------------------------------------------ */
  const tabButtons = Array.from(document.querySelectorAll('[role="tab"][data-tab]'));
  const servicesGrid = document.getElementById('servicesGrid');
  const serviceCards = Array.from(document.querySelectorAll('.service-card[data-category]'));

  function activateTab(targetBtn, moveFocus = false) {
    const targetCategory = targetBtn.dataset.tab;

    tabButtons.forEach((btn) => {
      const isSelected = btn === targetBtn;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });

    if (servicesGrid && targetBtn.id) {
      servicesGrid.setAttribute('aria-labelledby', targetBtn.id);
    }

    serviceCards.forEach((card) => {
      const match = targetCategory === 'all' || card.dataset.category === targetCategory;
      card.classList.toggle('is-hidden', !match);
    });

    if (moveFocus) {
      targetBtn.focus();
    }
  }

  tabButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => activateTab(btn, false));

    btn.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') {
        nextIndex = (index + 1) % tabButtons.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabButtons.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabButtons[nextIndex], true);
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. TOAST-ФИДБЭК
     ------------------------------------------------------------------------ */
  const appToast = document.getElementById('appToast');
  const toastText = document.getElementById('toastText');
  const toastAction = document.getElementById('toastAction');
  let toastTimer = null;

  function showToast(message) {
    if (!appToast || !toastText) return;
    toastText.textContent = message;
    appToast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      appToast.classList.remove('is-visible');
    }, 3800);
  }

  toastAction?.addEventListener('click', () => {
    appToast?.classList.remove('is-visible');
    clearTimeout(toastTimer);
  });

  /* ------------------------------------------------------------------------
     5. ЕДИНОЕ СОСТОЯНИЕ: УСЛУГА, МАСТЕР, ЧИПСЫ ВРЕМЕНИ И СВОДКА «ВАШ ВИЗИТ»
     ------------------------------------------------------------------------ */
  const serviceSelect = document.getElementById('serviceSelect');
  const masterSelect = document.getElementById('masterSelect');
  const timeInput = document.getElementById('timeInput');
  const bookingSection = document.getElementById('booking');
  const bookingFormWrap = document.getElementById('bookingFormWrap');
  const bookingConfirmation = document.getElementById('bookingConfirmation');

  const summaryService = document.getElementById('summaryService');
  const summaryMaster = document.getElementById('summaryMaster');
  const summaryTime = document.getElementById('summaryTime');
  const summaryTotal = document.getElementById('summaryTotal');

  const stickyServiceName = document.getElementById('stickyServiceName');
  const stickyServicePrice = document.getElementById('stickyServicePrice');

  const serviceBookButtons = Array.from(document.querySelectorAll('[data-book-service]'));
  const masterBookButtons = Array.from(document.querySelectorAll('[data-book-master]'));
  const dayChips = Array.from(document.querySelectorAll('[data-day-chip]'));
  const timeChips = Array.from(document.querySelectorAll('[data-time-chip]'));

  let selectedDay = '';
  let selectedTimeWindow = '';

  function getSelectedServiceMeta() {
    if (!serviceSelect) {
      return {
        short: 'Стрижка (короткая / фейд / классика)',
        price: '1 800 ₽',
        duration: '45 мин',
        value: 'Стрижка (короткая / фейд / классика) — 1 800 ₽',
      };
    }
    const opt = serviceSelect.options[serviceSelect.selectedIndex];
    return {
      short: opt?.dataset.short || opt?.value || '',
      price: opt?.dataset.price || '',
      duration: opt?.dataset.duration || '',
      value: opt?.value || '',
    };
  }

  function syncServiceCardsUI() {
    if (!serviceSelect) return;
    const currentValue = serviceSelect.value;

    serviceBookButtons.forEach((btn) => {
      const card = btn.closest('.service-card');
      const isMatch = btn.dataset.bookService === currentValue;
      card?.classList.toggle('is-selected', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
      btn.textContent = isMatch ? 'Выбрано ✓' : 'Выбрать';
    });
  }

  function syncMasterCardsUI() {
    if (!masterSelect) return;
    const currentMaster = masterSelect.value;

    masterBookButtons.forEach((btn) => {
      if (!btn.dataset.defaultLabel) {
        btn.dataset.defaultLabel = btn.textContent.trim();
      }
      const card = btn.closest('.master-card');
      const isMatch = btn.dataset.bookMaster === currentMaster;
      card?.classList.toggle('is-selected', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
      btn.textContent = isMatch ? 'Выбран мастер ✓' : btn.dataset.defaultLabel;
    });
  }

  function updateSummary() {
    const meta = getSelectedServiceMeta();
    const totalLine = [meta.price, meta.duration].filter(Boolean).join(' • ');

    if (summaryService) summaryService.textContent = meta.short;
    if (summaryTotal) summaryTotal.textContent = totalLine;
    if (summaryMaster && masterSelect) summaryMaster.textContent = masterSelect.value;
    if (summaryTime && timeInput) {
      summaryTime.textContent = timeInput.value.trim() || 'Ближайшее свободное окно';
    }

    if (stickyServiceName) stickyServiceName.textContent = meta.short;
    if (stickyServicePrice) stickyServicePrice.textContent = totalLine;
  }

  function syncTimeInputFromChips() {
    if (!timeInput) return;
    const parts = [];
    if (selectedDay) parts.push(selectedDay);
    if (selectedTimeWindow) parts.push(selectedTimeWindow);
    timeInput.value = parts.join(', ');
    updateSummary();
  }

  function clearChipStates() {
    selectedDay = '';
    selectedTimeWindow = '';
    dayChips.forEach((chip) => {
      chip.classList.remove('is-active');
      chip.setAttribute('aria-pressed', 'false');
    });
    timeChips.forEach((chip) => {
      chip.classList.remove('is-active');
      chip.setAttribute('aria-pressed', 'false');
    });
  }

  function ensureFormVisible() {
    if (bookingConfirmation && !bookingConfirmation.hidden) {
      bookingConfirmation.hidden = true;
      if (bookingFormWrap) bookingFormWrap.hidden = false;
    }
  }

  serviceBookButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      ensureFormVisible();
      if (serviceSelect) {
        serviceSelect.value = btn.dataset.bookService;
      }
      syncServiceCardsUI();
      updateSummary();

      const meta = getSelectedServiceMeta();
      showToast(`Выбрано: ${meta.short} — ${meta.price}`);
    });
  });

  masterBookButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      ensureFormVisible();
      if (masterSelect) {
        masterSelect.value = btn.dataset.bookMaster;
      }
      syncMasterCardsUI();
      updateSummary();
      scrollToElement(bookingSection);
    });
  });

  serviceSelect?.addEventListener('change', () => {
    syncServiceCardsUI();
    updateSummary();
  });

  masterSelect?.addEventListener('change', () => {
    syncMasterCardsUI();
    updateSummary();
  });

  dayChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const value = chip.dataset.dayChip;
      const willActivate = selectedDay !== value;
      selectedDay = willActivate ? value : '';

      dayChips.forEach((c) => {
        const active = c.dataset.dayChip === selectedDay;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', String(active));
      });

      syncTimeInputFromChips();
    });
  });

  timeChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const value = chip.dataset.timeChip;
      const willActivate = selectedTimeWindow !== value;
      selectedTimeWindow = willActivate ? value : '';

      timeChips.forEach((c) => {
        const active = c.dataset.timeChip === selectedTimeWindow;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', String(active));
      });

      syncTimeInputFromChips();
    });
  });

  timeInput?.addEventListener('input', () => {
    const val = timeInput.value.trim();
    const expectedFromChips = [selectedDay, selectedTimeWindow].filter(Boolean).join(', ');
    if (!val || val !== expectedFromChips) {
      clearChipStates();
    }
    updateSummary();
  });

  // Первичная синхронизация сводки
  syncServiceCardsUI();
  syncMasterCardsUI();
  updateSummary();

  /* ------------------------------------------------------------------------
     6. МОБИЛЬНЫЙ ЛИПКИЙ CTA-БАР (IntersectionObserver: Hero + Booking)
     ------------------------------------------------------------------------ */
  const mobileStickyBar = document.getElementById('mobileStickyBar');
  const heroSection = document.getElementById('top');

  if (mobileStickyBar && heroSection && bookingSection && 'IntersectionObserver' in window) {
    let isHeroVisible = true;
    let isBookingVisible = false;

    const updateStickyBar = () => {
      const shouldShow = !isHeroVisible && !isBookingVisible;
      mobileStickyBar.classList.toggle('is-visible', shouldShow);
      mobileStickyBar.setAttribute('aria-hidden', String(!shouldShow));
    };

    const heroObserver = new IntersectionObserver(
      (entries) => {
        isHeroVisible = entries[0]?.isIntersecting ?? false;
        updateStickyBar();
      },
      { threshold: 0.08 }
    );

    const bookingObserver = new IntersectionObserver(
      (entries) => {
        isBookingVisible = entries[0]?.isIntersecting ?? false;
        updateStickyBar();
      },
      { threshold: 0.1 }
    );

    heroObserver.observe(heroSection);
    bookingObserver.observe(bookingSection);
  }

  /* ------------------------------------------------------------------------
     7. КОПИРОВАНИЕ АДРЕСА (БЕЗ alert(), С INLINE-СТАТУСОМ)
     ------------------------------------------------------------------------ */
  const copyAddressBtn = document.getElementById('copyAddressBtn');
  const copyStatus = document.getElementById('copyStatus');
  let copyTimer = null;

  function fallbackCopyText(text) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(temp);
    return copied;
  }

  if (copyAddressBtn) {
    copyAddressBtn.addEventListener('click', async () => {
      const address = copyAddressBtn.dataset.copy || '';
      let success = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(address);
          success = true;
        } catch {
          success = fallbackCopyText(address);
        }
      } else {
        success = fallbackCopyText(address);
      }

      clearTimeout(copyTimer);
      if (success) {
        copyAddressBtn.textContent = 'Адрес скопирован ✓';
        if (copyStatus) {
          copyStatus.textContent = `Скопировано: ${address}`;
        }
      } else if (copyStatus) {
        copyStatus.textContent = `Адрес для копирования: ${address}`;
      }

      copyTimer = setTimeout(() => {
        copyAddressBtn.textContent = 'Скопировать адрес';
        if (copyStatus) copyStatus.textContent = '';
      }, 2800);
    });
  }

  /* ------------------------------------------------------------------------
     8. МАСКА ТЕЛЕФОНА +7 (___) ___-__-__ СО СВОБОДНЫМ BACKSPACE
     ------------------------------------------------------------------------ */
  const phoneInput = document.getElementById('phoneInput');

  function extractRuDigits(rawValue) {
    let digits = rawValue.replace(/\D/g, '');
    if (digits.startsWith('7') || digits.startsWith('8')) {
      digits = digits.slice(1);
    }
    return digits.slice(0, 10);
  }

  function formatRuPhone(digits) {
    if (!digits.length) return '';
    let result = '+7 (' + digits.slice(0, 3);
    if (digits.length > 3) {
      result += ') ' + digits.slice(3, 6);
    }
    if (digits.length > 6) {
      result += '-' + digits.slice(6, 8);
    }
    if (digits.length > 8) {
      result += '-' + digits.slice(8, 10);
    }
    return result;
  }

  if (phoneInput) {
    phoneInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Backspace') return;
      const start = phoneInput.selectionStart;
      const end = phoneInput.selectionEnd;
      if (start === null || end === null || start !== end) return;

      const value = phoneInput.value;
      const charBefore = value[start - 1];
      if (!charBefore || /\d/.test(charBefore)) return;

      // Если курсор стоит сразу после разделителя — удаляем предыдущую цифру
      event.preventDefault();
      const digitsBeforeCursor = extractRuDigits(value.slice(0, start));
      const allDigits = extractRuDigits(value);
      if (digitsBeforeCursor.length === 0) {
        phoneInput.value = '';
        return;
      }
      const removeIndex = digitsBeforeCursor.length - 1;
      const updatedDigits =
        allDigits.slice(0, removeIndex) + allDigits.slice(removeIndex + 1);
      phoneInput.value = formatRuPhone(updatedDigits);
    });

    phoneInput.addEventListener('input', () => {
      const digits = extractRuDigits(phoneInput.value);
      phoneInput.value = formatRuPhone(digits);
    });
  }

  /* ------------------------------------------------------------------------
     9. ВАЛИДАЦИЯ И ОТПРАВКА ФОРМЫ ЗАПИСИ
     ------------------------------------------------------------------------ */
  const bookingForm = document.getElementById('bookingForm');
  const confirmTitle = document.getElementById('confirmTitle');
  const confirmLead = document.getElementById('confirmLead');
  const confirmDetails = document.getElementById('confirmDetails');
  const newBookingBtn = document.getElementById('newBookingBtn');
  const submitBookingBtn = document.getElementById('submitBookingBtn');
  const submitError = document.getElementById('submitError');
  const websiteField = document.getElementById('websiteField');

  const nameInput = document.getElementById('nameInput');
  const consentCheckbox = document.getElementById('consentCheckbox');
  const consentError = document.getElementById('consentError');

  function showSubmitError(message) {
    if (!submitError) return;
    if (!message) {
      submitError.hidden = true;
      submitError.textContent = '';
      return;
    }
    submitError.textContent = message;
    submitError.hidden = false;
  }

  function setFieldError(inputEl, message) {
    if (!inputEl) return;
    const wrapper = inputEl.closest('.form-field');
    wrapper?.classList.toggle('has-error', Boolean(message));
    inputEl.setAttribute('aria-invalid', String(Boolean(message)));
    const errId = inputEl.getAttribute('aria-describedby');
    const errEl = errId ? document.getElementById(errId) : wrapper?.querySelector('.field-error');
    if (errEl) errEl.textContent = message;
  }

  function setConsentError(message) {
    if (consentCheckbox) {
      consentCheckbox.setAttribute('aria-invalid', String(Boolean(message)));
    }
    if (consentError) {
      consentError.textContent = message;
    }
  }

  nameInput?.addEventListener('input', () => {
    if (nameInput.value.trim().length >= 2) {
      setFieldError(nameInput, '');
    }
  });

  phoneInput?.addEventListener('input', () => {
    if (extractRuDigits(phoneInput.value).length === 10) {
      setFieldError(phoneInput, '');
    }
  });

  consentCheckbox?.addEventListener('change', () => {
    if (consentCheckbox.checked) {
      setConsentError('');
    }
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  if (bookingForm) {
    bookingForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      showSubmitError('');
      let firstInvalidField = null;

      const nameVal = nameInput ? nameInput.value.trim() : '';
      if (nameVal.length < 2) {
        setFieldError(nameInput, 'Введите имя (минимум 2 символа)');
        firstInvalidField = firstInvalidField || nameInput;
      } else {
        setFieldError(nameInput, '');
      }

      const phoneDigits = phoneInput ? extractRuDigits(phoneInput.value) : '';
      if (phoneDigits.length !== 10) {
        setFieldError(phoneInput, 'Введите 10 цифр номера телефона РФ');
        firstInvalidField = firstInvalidField || phoneInput;
      } else {
        setFieldError(phoneInput, '');
      }

      if (consentCheckbox && !consentCheckbox.checked) {
        setConsentError('Необходимо согласие на обработку персональных данных');
        firstInvalidField = firstInvalidField || consentCheckbox;
      } else {
        setConsentError('');
      }

      if (firstInvalidField) {
        firstInvalidField.focus();
        return;
      }

      const meta = getSelectedServiceMeta();
      const selectedMaster = masterSelect ? masterSelect.value : 'Любой свободный мастер';
      const chosenTime = timeInput?.value.trim() || 'Ближайшее свободное окно';
      const formattedPhone = phoneInput ? phoneInput.value : '';

      const isHttpOrigin =
        window.location.protocol === 'http:' || window.location.protocol === 'https:';

      if (isHttpOrigin) {
        const defaultBtnLabel = submitBookingBtn ? submitBookingBtn.textContent : '';
        if (submitBookingBtn) {
          submitBookingBtn.disabled = true;
          submitBookingBtn.textContent = 'Отправляем заявку...';
        }

        try {
          const response = await fetch('/api/lead', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: nameVal,
              phone: formattedPhone,
              service: meta.short,
              price: meta.price,
              duration: meta.duration,
              master: selectedMaster,
              time: chosenTime,
              website: websiteField ? websiteField.value : ''
            })
          });

          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.ok) {
            throw new Error(data.message || 'Ошибка отправки заявки');
          }
        } catch (err) {
          showSubmitError(
            `${err.message || 'Не удалось отправить заявку.'} Позвоните нам по номеру +7 (999) 123-45-67 или попробуйте ещё раз.`
          );
          if (submitBookingBtn) {
            submitBookingBtn.disabled = false;
            submitBookingBtn.textContent = defaultBtnLabel || 'Отправить заявку';
          }
          return;
        }

        if (submitBookingBtn) {
          submitBookingBtn.disabled = false;
          submitBookingBtn.textContent = defaultBtnLabel || 'Отправить заявку';
        }
      }

      if (confirmTitle) {
        confirmTitle.textContent = `Заявка принята, ${nameVal}`;
      }
      if (confirmLead) {
        confirmLead.textContent = `Администратор свяжется с вами по номеру ${formattedPhone} в течение 10 минут, чтобы подтвердить точное время визита.`;
      }
      if (confirmDetails) {
        confirmDetails.innerHTML = `
          <div class="booking-confirmation__row">
            <dt>Услуга</dt>
            <dd>${escapeHtml(meta.short)}</dd>
          </div>
          <div class="booking-confirmation__row">
            <dt>Мастер</dt>
            <dd>${escapeHtml(selectedMaster)}</dd>
          </div>
          <div class="booking-confirmation__row">
            <dt>Желаемое время</dt>
            <dd>${escapeHtml(chosenTime)}</dd>
          </div>
          <div class="booking-confirmation__row">
            <dt>Стоимость и длительность</dt>
            <dd>${escapeHtml(meta.price)} • ${escapeHtml(meta.duration)}</dd>
          </div>
        `;
      }

      if (bookingFormWrap) bookingFormWrap.hidden = true;
      if (bookingConfirmation) bookingConfirmation.hidden = false;
      newBookingBtn?.focus();
    });
  }

  newBookingBtn?.addEventListener('click', () => {
    bookingForm?.reset();
    showSubmitError('');
    clearChipStates();
    setFieldError(nameInput, '');
    setFieldError(phoneInput, '');
    setConsentError('');
    if (bookingConfirmation) bookingConfirmation.hidden = true;
    if (bookingFormWrap) bookingFormWrap.hidden = false;
    syncServiceCardsUI();
    syncMasterCardsUI();
    updateSummary();
    nameInput?.focus();
  });

  /* ------------------------------------------------------------------------
     10. ДОСТУПНЫЕ МОДАЛЬНЫЕ ОКНА (Escape, scroll-lock, focus-trap, возврат фокуса)
     ------------------------------------------------------------------------ */
  const policyModal = document.getElementById('policyModal');
  const closePolicyBtn = document.getElementById('closePolicyBtn');
  const photoModal = document.getElementById('photoModal');
  const modalPhotoImg = document.getElementById('modalPhotoImg');
  const closePhotoBtn = document.getElementById('closePhotoBtn');

  let activeModal = null;
  let lastFocusedTrigger = null;

  function getFocusableElements(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openModal(modalEl, triggerEl) {
    if (!modalEl) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    activeModal = modalEl;
    modalEl.hidden = false;
    requestAnimationFrame(() => {
      modalEl.classList.add('is-open');
    });
    document.body.classList.add('is-modal-open');

    const focusables = getFocusableElements(modalEl);
    focusables[0]?.focus();
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    modalEl.hidden = true;
    document.body.classList.remove('is-modal-open');

    if (modalEl === photoModal && modalPhotoImg) {
      modalPhotoImg.removeAttribute('src');
    }

    activeModal = null;
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
    lastFocusedTrigger = null;
  }

  document.querySelectorAll('[data-open-policy]').forEach((btn) => {
    btn.addEventListener('click', () => openModal(policyModal, btn));
  });

  closePolicyBtn?.addEventListener('click', () => closeModal(policyModal));

  policyModal?.addEventListener('click', (event) => {
    if (event.target === policyModal) closeModal(policyModal);
  });

  document.querySelectorAll('[data-open-photo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!photoModal || !modalPhotoImg) return;
      modalPhotoImg.src = btn.dataset.openPhoto;
      modalPhotoImg.alt = btn.dataset.photoAlt || 'Результат стрижки крупным планом';
      openModal(photoModal, btn);
    });
  });

  closePhotoBtn?.addEventListener('click', () => closeModal(photoModal));

  photoModal?.addEventListener('click', (event) => {
    if (event.target === photoModal) closeModal(photoModal);
  });

  document.addEventListener('keydown', (event) => {
    if (!activeModal) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal(activeModal);
      return;
    }

    if (event.key === 'Tab') {
      const focusables = getFocusableElements(activeModal);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
});
