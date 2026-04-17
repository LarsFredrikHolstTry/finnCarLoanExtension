(function () {
  'use strict';

  if (window.__billanObserver) {
    window.__billanObserver.disconnect();
  }

  const ATTR = 'data-billan-injected';

  let settings = { rente: 0, egenkapital: 0, mnd: 84 };

  function monthlyPayment(principal, annualRatePct, months) {
    if (principal <= 0) {
      return 0;
    }

    const r = Math.pow(1 + annualRatePct / 100, 1 / 12) - 1;

    if (r === 0) {
      return principal / months;
    }

    return (
      (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
    );
  }

  function formatNOK(amount) {
    return Math.round(amount).toLocaleString('nb-NO') + '\u00a0kr/mnd';
  }

  function injectPrices() {
    const { rente, egenkapital, mnd } = settings;
    if (!rente || rente <= 0) {
      return;
    }

    document.querySelectorAll('span.t3.font-bold').forEach((span) => {
      const parentWrap = span.closest('div.mb-4');
      if (!parentWrap || parentWrap.getAttribute(ATTR) === 'true') {
        return;
      }

      const carPrice = parseFloat(
        span.textContent.replace(/\u00a0/g, '').replace(/\s/g, ''),
      );

      if (isNaN(carPrice) || carPrice <= 0) {
        return;
      }

      const krSpan = parentWrap.querySelector('span.t4.font-bold');
      if (krSpan && krSpan.textContent.includes('/')) {
        parentWrap.setAttribute(ATTR, 'true');
        return;
      }

      const principal = carPrice - egenkapital;
      if (principal <= 0) {
        return;
      }

      const label = document.createElement('span');
      label.setAttribute('data-billan', 'true');
      label.style.cssText =
        'font-size:0.85em;color:#444;margin-left:6px;white-space:nowrap;';
      label.textContent =
        '(' + formatNOK(monthlyPayment(principal, rente, mnd)) + ')';

      (krSpan || span).insertAdjacentElement('afterend', label);
      parentWrap.setAttribute(ATTR, 'true');
    });
  }

  function removeInjected() {
    document
      .querySelectorAll('[data-billan="true"]')
      .forEach((el) => el.remove());
    document
      .querySelectorAll(`[${ATTR}]`)
      .forEach((el) => el.removeAttribute(ATTR));
  }

  function reinject() {
    removeInjected();
    injectPrices();
  }

  function debounce(fn, ms) {
    let t;
    return () => {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }

  const debouncedInject = debounce(injectPrices, 300);

  let paused = false;
  const observer = new MutationObserver((mutations) => {
    if (paused) {
      return;
    }

    const hasNewNodes = mutations.some((m) => m.addedNodes.length > 0);

    if (hasNewNodes) {
      debouncedInject();
    }
  });

  function safeReinject() {
    paused = true;
    reinject();
    paused = false;
  }

  observer.observe(document.body, { childList: true, subtree: true });
  window.__billanObserver = observer;

  chrome.storage.onChanged.addListener((changes) => {
    let changed = false;
    if (changes.rente) {
      settings.rente = parseFloat(changes.rente.newValue) || 0;
      changed = true;
    }
    if (changes.egenkapital) {
      settings.egenkapital = parseFloat(changes.egenkapital.newValue) || 0;
      changed = true;
    }
    if (changes.mnd) {
      settings.mnd = parseInt(changes.mnd.newValue) || 84;
      changed = true;
    }
    if (changed) {
      safeReinject();
    }
  });

  chrome.storage.sync.get(['rente', 'egenkapital', 'mnd'], (data) => {
    settings.rente = parseFloat(data.rente) || 0;
    settings.egenkapital = parseFloat(data.egenkapital) || 0;
    settings.mnd = parseInt(data.mnd) || 84;
    safeReinject();
  });
})();
