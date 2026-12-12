/* ==========================================================================
   KULT STUDIO 2.0 — Living Web Craft Logic
   1. Scroll Reveal + Stagger + Anchor-Jump Protection (500-650ms, 60 FPS)
   2. Adaptive Floating Header (dark/light surface awareness + scroll progress)
   3. Hero Typewriter Rotator & Count-Up Metrics
   4. Accessible Mobile Drawer (z-index 300, focus-trap, Escape)
   5. WAI-ARIA Service Tabs with Sliding Pill Indicator & Card Entrance
   6. Smooth FAQ Accordion (grid-template-rows: 0fr -> 1fr)
   7. Unified Booking State, Live Value-Bump Summary, Toast & Sticky CTA
   8. Multi-Photo Lightbox Gallery (Prev/Next, Arrow keys, Counter 1 / 2)
   9. Copy Address, Backspace-Friendly RU Phone Mask & /api/lead Integration
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrollToElement(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function triggerBump(el) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('is-value-updated');
    void el.offsetWidth;
    el.classList.add('is-value-updated');
  }

  /* ------------------------------------------------------------------------
     1. SCROLL REVEAL + STAGGER + ANCHOR-JUMP PROTECTION
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const targets = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!targets.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    document.querySelectorAll('[data-reveal-group]').forEach((group) => {
      const step = Number(group.dataset.revealStep) || 65;
      const items = group.querySelectorAll('[data-reveal]');
      items.forEach((item, idx) => {
        const delay = Math.min(idx * step, 300);
        item.style.setProperty('--reveal-delay', `${delay}ms`);
      });
    });

    const reveal = (el) => el.classList.add('is-revealed');

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          reveal(entry.target);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -2% 0px', threshold: 0.01 }
    );

    targets.forEach((el) => {
      // Если элемент уже выше нижней границы экрана (например, после перезагрузки с сохранённым скроллом) — сразу показать
      if (el.getBoundingClientRect().top < window.innerHeight * 0.98) {
        reveal(el);
      } else {
        io.observe(el);
      }
    });

    // Защита при клике по якорным ссылкам: целевой блок и всё выше него видны сразу
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', () => {
        const id = anchor.getAttribute('href')?.slice(1);
        const targetSection = id ? document.getElementById(id) : null;
        if (!targetSection) return;
        const targetTop = targetSection.getBoundingClientRect().top + window.scrollY;
        targets.forEach((el) => {
          const elTop = el.getBoundingClientRect().top + window.scrollY;
          if (elTop <= targetTop + targetSection.offsetHeight) {
            reveal(el);
            io.unobserve(el);
          }
        });
      });
    });
  }

  initScrollReveal();

  /* ------------------------------------------------------------------------
     2. ADAPTIVE HEADER, SCROLL PROGRESS, ACTIVE NAV & SCROLL-TO-TOP
     ------------------------------------------------------------------------ */
  const siteHeader = document.getElementById('siteHeader');
  const scrollProgress = document.getElementById('scrollProgress');
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  const surfaceSections = Array.from(document.querySelectorAll('[data-surface]'));
  const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));
  const observedSections = navLinks
    .map((link) => document.getElementById(link.dataset.navLink))
    .filter(Boolean);

  let scrollTicking = false;

  function syncScrollUI() {
    scrollTicking = false;
    const y = window.scrollY;

    siteHeader?.classList.toggle('is-scrolled', y > 32);

    if (scrollProgress) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(Math.max(y / maxScroll, 0), 1) : 0;
      scrollProgress.style.transform = `scaleX(${ratio})`;
    }

    if (scrollTopBtn) {
      const showTop = y > 520;
      scrollTopBtn.classList.toggle('is-visible', showTop);
      scrollTopBtn.setAttribute('aria-hidden', String(!showTop));
      scrollTopBtn.tabIndex = showTop ? 0 : -1;
    }

    // Автоматический контраст шапки по секции под ней (точка проверки у нижней кромки шапки)
    if (siteHeader && surfaceSections.length) {
      const probeY = 64;
      let activeSurface = null;
      for (let i = surfaceSections.length - 1; i >= 0; i -= 1) {
        const rect = surfaceSections[i].getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          activeSurface = surfaceSections[i].dataset.surface;
          break;
        }
      }
      if (activeSurface) {
        siteHeader.classList.toggle('is-on-light', activeSurface === 'light');
      }
    }

    // Активный пункт навигации
    if (observedSections.length) {
      let currentId = '';
      const offset = 150;
      for (const sec of observedSections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= offset) {
          currentId = sec.id;
        }
      }
      navLinks.forEach((link) => {
        const isCurrent = link.dataset.navLink === currentId;
        link.classList.toggle('is-active', isCurrent);
        if (isCurrent) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(syncScrollUI);
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', () => requestAnimationFrame(syncScrollUI), { passive: true });
  syncScrollUI();

  scrollTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  });

  /* ------------------------------------------------------------------------
     3. HERO TYPEWRITER & COUNT-UP METRICS
     ------------------------------------------------------------------------ */
  function initHeroTypewriter() {
    const el = document.getElementById('heroTypewriter');
    if (!el) return;
    const phrases = [
      'короткий фейд и кроп',
      'кудри и живая текстура',
      'стрижка ножницами',
      'борода и чистый контур'
    ];
    if (prefersReducedMotion()) {
      el.textContent = phrases[0];
      return;
    }
    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let deleting = false;

    const tick = () => {
      const current = phrases[phraseIdx];
      if (!deleting) {
        charIdx += 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx >= current.length) {
          deleting = true;
          setTimeout(tick, 2000);
          return;
        }
        setTimeout(tick, 54);
      } else {
        charIdx -= 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          setTimeout(tick, 280);
          return;
        }
        setTimeout(tick, 28);
      }
    };

    el.textContent = phrases[0];
    setTimeout(() => {
      deleting = true;
      tick();
    }, 2200);
  }

  function initCountUp() {
    const counters = Array.from(document.querySelectorAll('[data-count-to]'));
    if (!counters.length) return;
    const formatValue = (val, decimals) =>
      decimals > 0
        ? val.toFixed(decimals)
        : Math.round(val).toLocaleString('ru-RU').replace(/\s/g, '\u00A0');

    const run = (el) => {
      const target = Number(el.dataset.countTo);
      const decimals = Number(el.dataset.countDecimals) || 0;
      const suffix = el.dataset.countSuffix || '';
      if (prefersReducedMotion()) {
        el.textContent = formatValue(target, decimals) + suffix;
        return;
      }
      const start = performance.now();
      const duration = 820;
      const frame = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatValue(target * eased, decimals) + suffix;
        if (progress < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };

    if (!('IntersectionObserver' in window)) {
      counters.forEach(run);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run(entry.target);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach((el) => io.observe(el));
  }

  initHeroTypewriter();
  initCountUp();

  /* ------------------------------------------------------------------------
     4. ACCESSIBLE DIALOG / DRAWER MANAGER (Escape, focus-trap, scroll-lock)
     ------------------------------------------------------------------------ */
  let activeDialog = null;
  let lastTrigger = null;

  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openDialog(el, triggerEl) {
    if (!el) return;
    if (activeDialog && activeDialog !== el) {
      closeDialog(activeDialog, false);
    }
    lastTrigger = triggerEl || document.activeElement;
    activeDialog = el;
    el.hidden = false;
    requestAnimationFrame(() => {
      el.classList.add('is-open');
    });
    document.body.classList.add('is-modal-open');

    if (el.id === 'mobileDrawer') {
      burgerBtn?.setAttribute('aria-expanded', 'true');
    }

    const focusables = getFocusable(el);
    focusables[0]?.focus();
  }

  function closeDialog(el, restoreFocus = true) {
    if (!el || el.hidden) return;
    el.classList.remove('is-open');
    document.body.classList.remove('is-modal-open');

    if (el.id === 'mobileDrawer') {
      burgerBtn?.setAttribute('aria-expanded', 'false');
    }

    const finish = () => {
      el.hidden = true;
      if (el === photoModal && modalPhotoImg) {
        modalPhotoImg.removeAttribute('src');
      }
    };

    if (prefersReducedMotion()) {
      finish();
    } else {
      setTimeout(finish, 220);
    }

    activeDialog = null;
    if (restoreFocus && lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  document.addEventListener('keydown', (event) => {
    if (!activeDialog) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog(activeDialog, true);
      return;
    }

    if (activeDialog === photoModal) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepGallery(1);
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepGallery(-1);
        return;
      }
    }

    if (event.key === 'Tab') {
      const focusables = getFocusable(activeDialog);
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

  const burgerBtn = document.getElementById('burgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');

  burgerBtn?.addEventListener('click', () => openDialog(mobileDrawer, burgerBtn));
  closeDrawerBtn?.addEventListener('click', () => closeDialog(mobileDrawer, true));
  mobileDrawer?.querySelector('[data-close-drawer]')?.addEventListener('click', () =>
    closeDialog(mobileDrawer, true)
  );
  mobileDrawer?.querySelectorAll('[data-drawer-link]').forEach((link) => {
    link.addEventListener('click', () => closeDialog(mobileDrawer, false));
  });

  /* ------------------------------------------------------------------------
     5. WAI-ARIA SERVICE TABS WITH SLIDING PILL INDICATOR
     ------------------------------------------------------------------------ */
  const serviceTabs = document.getElementById('serviceTabs');
  const tabsIndicator = document.getElementById('tabsIndicator');
  const tabButtons = Array.from(document.querySelectorAll('[role="tab"][data-tab]'));
  const servicesGrid = document.getElementById('servicesGrid');
  const serviceCards = Array.from(document.querySelectorAll('.service-card[data-category]'));

  function positionTabsIndicator(activeBtn) {
    if (!serviceTabs || !tabsIndicator || !activeBtn) return;
    const firstRect = tabButtons[0]?.getBoundingClientRect();
    const isWrapped =
      !firstRect ||
      tabButtons.some((btn) => Math.abs(btn.getBoundingClientRect().top - firstRect.top) > 8);

    if (isWrapped || activeBtn.offsetWidth === 0) {
      serviceTabs.classList.remove('has-slider');
      tabsIndicator.style.width = '';
      tabsIndicator.style.transform = '';
      return;
    }

    tabsIndicator.style.width = `${activeBtn.offsetWidth}px`;
    tabsIndicator.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
    serviceTabs.classList.add('has-slider');
  }

  function activateTab(targetBtn, moveFocus = false) {
    const targetCategory = targetBtn.dataset.tab;

    tabButtons.forEach((btn) => {
      const isSelected = btn === targetBtn;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });

    positionTabsIndicator(targetBtn);

    if (servicesGrid && targetBtn.id) {
      servicesGrid.setAttribute('aria-labelledby', targetBtn.id);
    }

    let visibleIndex = 0;
    serviceCards.forEach((card) => {
      const match = targetCategory === 'all' || card.dataset.category === targetCategory;
      card.classList.toggle('is-hidden', !match);
      card.classList.remove('is-entering');
      if (match) {
        card.classList.add('is-revealed');
        if (!prefersReducedMotion()) {
          card.style.animationDelay = `${Math.min(visibleIndex * 35, 180)}ms`;
          void card.offsetWidth;
          card.classList.add('is-entering');
        }
        visibleIndex += 1;
      }
    });

    if (moveFocus) {
      targetBtn.focus();
    }
  }

  tabButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => activateTab(btn, false));
    btn.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabButtons.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabButtons.length - 1;

      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabButtons[nextIndex], true);
      }
    });
  });

  const syncActiveTabIndicator = () => {
    const active = tabButtons.find((b) => b.classList.contains('is-active')) || tabButtons[0];
    positionTabsIndicator(active);
  };

  if (serviceTabs && tabButtons.length) {
    requestAnimationFrame(syncActiveTabIndicator);
    if (document.fonts?.ready) {
      document.fonts.ready.then(syncActiveTabIndicator);
    }
    if ('ResizeObserver' in window) {
      const tabsRO = new ResizeObserver(() => requestAnimationFrame(syncActiveTabIndicator));
      tabsRO.observe(serviceTabs);
    }
    window.addEventListener('resize', () => requestAnimationFrame(syncActiveTabIndicator), { passive: true });
  }

  /* ------------------------------------------------------------------------
     6. SMOOTH FAQ ACCORDION (grid-template-rows)
     ------------------------------------------------------------------------ */
  const accTriggers = Array.from(document.querySelectorAll('.acc-trigger'));

  accTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.acc-item');
      if (!item) return;
      const willOpen = !item.classList.contains('is-open');

      item.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));
    });
  });

  /* ------------------------------------------------------------------------
     7. TOAST & UNIFIED BOOKING STATE (Service, Master, Time, Live Bump)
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
    }, 3600);
  }

  toastAction?.addEventListener('click', () => {
    appToast?.classList.remove('is-visible');
    clearTimeout(toastTimer);
  });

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
  const reviewMasterButtons = Array.from(document.querySelectorAll('[data-jump-master]'));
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
        value: 'Стрижка (короткая / фейд / классика) — 1 800 ₽'
      };
    }
    const opt = serviceSelect.options[serviceSelect.selectedIndex];
    return {
      short: opt?.dataset.short || opt?.value || '',
      price: opt?.dataset.price || '',
      duration: opt?.dataset.duration || '',
      value: opt?.value || ''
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
      const labelSpan = btn.querySelector('span:first-child') || btn;
      if (!btn.dataset.defaultLabel) {
        btn.dataset.defaultLabel = labelSpan.textContent.trim();
      }
      const card = btn.closest('.master-card');
      const isMatch = btn.dataset.bookMaster === currentMaster;
      card?.classList.toggle('is-selected', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
      labelSpan.textContent = isMatch ? 'Выбран мастер ✓' : btn.dataset.defaultLabel;
    });
  }

  function updateSummary(animate = false) {
    const meta = getSelectedServiceMeta();
    const totalLine = [meta.price, meta.duration].filter(Boolean).join(' • ');

    if (summaryService) summaryService.textContent = meta.short;
    if (summaryTotal) {
      summaryTotal.textContent = totalLine;
      if (animate) triggerBump(summaryTotal);
    }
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
    updateSummary(true);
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

  function selectMasterAndScroll(masterName) {
    ensureFormVisible();
    if (masterSelect && masterName) {
      masterSelect.value = masterName;
    }
    syncMasterCardsUI();
    updateSummary(true);
    bookingSection?.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-revealed'));
    scrollToElement(bookingSection);
    showToast(`Выбран мастер: ${masterName}`);
  }

  serviceBookButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      ensureFormVisible();
      if (serviceSelect) {
        serviceSelect.value = btn.dataset.bookService;
      }
      syncServiceCardsUI();
      updateSummary(true);
      const meta = getSelectedServiceMeta();
      showToast(`Выбрано: ${meta.short} — ${meta.price}`);
    });
  });

  masterBookButtons.forEach((btn) => {
    btn.addEventListener('click', () => selectMasterAndScroll(btn.dataset.bookMaster));
  });

  reviewMasterButtons.forEach((btn) => {
    btn.addEventListener('click', () => selectMasterAndScroll(btn.dataset.jumpMaster));
  });

  serviceSelect?.addEventListener('change', () => {
    syncServiceCardsUI();
    updateSummary(true);
  });

  masterSelect?.addEventListener('change', () => {
    syncMasterCardsUI();
    updateSummary(true);
  });

  dayChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const value = chip.dataset.dayChip;
      selectedDay = selectedDay === value ? '' : value;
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
      selectedTimeWindow = selectedTimeWindow === value ? '' : value;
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
    updateSummary(false);
  });

  syncServiceCardsUI();
  syncMasterCardsUI();
  updateSummary(false);

  /* ------------------------------------------------------------------------
     8. MOBILE STICKY CTA BAR (скрыт на Hero, на форме записи и в футере)
     ------------------------------------------------------------------------ */
  const mobileStickyBar = document.getElementById('mobileStickyBar');
  const heroSection = document.getElementById('top');
  const footerSection = document.querySelector('footer');

  if (mobileStickyBar && heroSection && bookingSection && 'IntersectionObserver' in window) {
    let isHeroVisible = true;
    let isBookingVisible = false;
    let isFooterVisible = false;

    const updateStickyBar = () => {
      const shouldShow = !isHeroVisible && !isBookingVisible && !isFooterVisible;
      mobileStickyBar.classList.toggle('is-visible', shouldShow);
      mobileStickyBar.setAttribute('aria-hidden', String(!shouldShow));
      mobileStickyBar.querySelectorAll('a').forEach((a) => {
        a.tabIndex = shouldShow ? 0 : -1;
      });
    };

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === heroSection) isHeroVisible = entry.isIntersecting;
          if (entry.target === bookingSection) isBookingVisible = entry.isIntersecting;
          if (entry.target === footerSection) isFooterVisible = entry.isIntersecting;
        });
        updateStickyBar();
      },
      { threshold: 0.06 }
    );

    obs.observe(heroSection);
    obs.observe(bookingSection);
    if (footerSection) obs.observe(footerSection);
  }

  /* ------------------------------------------------------------------------
     9. COPY ADDRESS (inline status + file:// fallback)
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

  copyAddressBtn?.addEventListener('click', async () => {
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
      if (copyStatus) copyStatus.textContent = `Скопировано: ${address}`;
    } else if (copyStatus) {
      copyStatus.textContent = `Адрес для копирования: ${address}`;
    }

    copyTimer = setTimeout(() => {
      copyAddressBtn.textContent = 'Скопировать адрес';
      if (copyStatus) copyStatus.textContent = '';
    }, 2800);
  });

  /* ------------------------------------------------------------------------
     10. BACKSPACE-FRIENDLY RU PHONE MASK & BOOKING FORM SUBMISSION
     ------------------------------------------------------------------------ */
  const phoneInput = document.getElementById('phoneInput');
  const nameInput = document.getElementById('nameInput');
  const consentCheckbox = document.getElementById('consentCheckbox');
  const consentError = document.getElementById('consentError');
  const bookingForm = document.getElementById('bookingForm');
  const submitBookingBtn = document.getElementById('submitBookingBtn');
  const submitError = document.getElementById('submitError');
  const websiteField = document.getElementById('websiteField');
  const confirmTitle = document.getElementById('confirmTitle');
  const confirmLead = document.getElementById('confirmLead');
  const confirmDetails = document.getElementById('confirmDetails');
  const newBookingBtn = document.getElementById('newBookingBtn');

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
    if (digits.length > 3) result += ') ' + digits.slice(3, 6);
    if (digits.length > 6) result += '-' + digits.slice(6, 8);
    if (digits.length > 8) result += '-' + digits.slice(8, 10);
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

      event.preventDefault();
      const digitsBeforeCursor = extractRuDigits(value.slice(0, start));
      const allDigits = extractRuDigits(value);
      if (digitsBeforeCursor.length === 0) {
        phoneInput.value = '';
        return;
      }
      const removeIndex = digitsBeforeCursor.length - 1;
      const updatedDigits = allDigits.slice(0, removeIndex) + allDigits.slice(removeIndex + 1);
      phoneInput.value = formatRuPhone(updatedDigits);
    });

    phoneInput.addEventListener('input', () => {
      const digits = extractRuDigits(phoneInput.value);
      phoneInput.value = formatRuPhone(digits);
      if (digits.length === 10) setFieldError(phoneInput, '');
    });
  }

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
    consentCheckbox?.setAttribute('aria-invalid', String(Boolean(message)));
    if (consentError) consentError.textContent = message;
  }

  nameInput?.addEventListener('input', () => {
    if (nameInput.value.trim().length >= 2) setFieldError(nameInput, '');
  });

  consentCheckbox?.addEventListener('change', () => {
    if (consentCheckbox.checked) setConsentError('');
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  bookingForm?.addEventListener('submit', async (event) => {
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
    const isLocalHost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    if (isHttpOrigin) {
      const btnLabel = submitBookingBtn?.querySelector('span:first-child');
      const prevText = btnLabel?.textContent || 'Отправить заявку';
      if (submitBookingBtn) submitBookingBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = 'Отправляем заявку...';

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

        // При локальном статическом предпросмотре без /api/lead показываем демо-подтверждение
        if (!(isLocalHost && (response.status === 404 || response.status === 501))) {
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.ok) {
            throw new Error(data.message || 'Ошибка отправки заявки');
          }
        }
      } catch (err) {
        showSubmitError(
          `${err.message || 'Не удалось отправить заявку.'} Позвоните нам по номеру +7 (999) 123-45-67 или попробуйте ещё раз.`
        );
        if (submitBookingBtn) submitBookingBtn.disabled = false;
        if (btnLabel) btnLabel.textContent = prevText;
        return;
      }

      if (submitBookingBtn) submitBookingBtn.disabled = false;
      if (btnLabel) btnLabel.textContent = prevText;
    }

    if (confirmTitle) confirmTitle.textContent = `Заявка принята, ${nameVal}`;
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
          <dd class="tabular-nums">${escapeHtml(meta.price)} • ${escapeHtml(meta.duration)}</dd>
        </div>
      `;
    }

    if (bookingFormWrap) bookingFormWrap.hidden = true;
    if (bookingConfirmation) bookingConfirmation.hidden = false;
    bookingConfirmation?.focus();
  });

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
    updateSummary(false);
    nameInput?.focus();
  });

  /* ------------------------------------------------------------------------
     11. POLICY MODAL & MULTI-PHOTO LIGHTBOX GALLERY
     ------------------------------------------------------------------------ */
  const policyModal = document.getElementById('policyModal');
  const closePolicyBtn = document.getElementById('closePolicyBtn');
  const photoModal = document.getElementById('photoModal');
  const modalPhotoImg = document.getElementById('modalPhotoImg');
  const photoCounter = document.getElementById('photoCounter');
  const photoCaption = document.getElementById('photoCaption');
  const closePhotoBtn = document.getElementById('closePhotoBtn');
  const photoPrevBtn = document.getElementById('photoPrevBtn');
  const photoNextBtn = document.getElementById('photoNextBtn');

  const galleryItems = [
    {
      src: './assets/review-1.jpg',
      alt: 'Фото стрижки гостя — вид справа',
      caption: 'Илья М. — сохранённая длина на кудрях и чистый контур, вид справа'
    },
    {
      src: './assets/review-2.jpg',
      alt: 'Фото стрижки гостя — вид слева',
      caption: 'Илья М. — переход на висках и затылке, вид слева'
    }
  ];
  let galleryIdx = 0;

  function renderGallerySlide(idx) {
    galleryIdx = (idx + galleryItems.length) % galleryItems.length;
    const item = galleryItems[galleryIdx];
    if (modalPhotoImg) {
      modalPhotoImg.src = item.src;
      modalPhotoImg.alt = item.alt;
    }
    if (photoCounter) photoCounter.textContent = `${galleryIdx + 1} / ${galleryItems.length}`;
    if (photoCaption) photoCaption.textContent = item.caption;
  }

  function stepGallery(delta) {
    renderGallerySlide(galleryIdx + delta);
  }

  document.querySelectorAll('[data-open-policy]').forEach((btn) => {
    btn.addEventListener('click', () => openDialog(policyModal, btn));
  });

  closePolicyBtn?.addEventListener('click', () => closeDialog(policyModal, true));
  policyModal?.addEventListener('click', (event) => {
    if (event.target === policyModal) closeDialog(policyModal, true);
  });

  document.querySelectorAll('[data-open-gallery]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderGallerySlide(Number(btn.dataset.openGallery) || 0);
      openDialog(photoModal, btn);
    });
  });

  photoPrevBtn?.addEventListener('click', () => stepGallery(-1));
  photoNextBtn?.addEventListener('click', () => stepGallery(1));
  closePhotoBtn?.addEventListener('click', () => closeDialog(photoModal, true));
  photoModal?.addEventListener('click', (event) => {
    if (event.target === photoModal) closeDialog(photoModal, true);
  });
});
