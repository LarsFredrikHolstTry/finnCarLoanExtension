(function () {
  'use strict';

  if (window.__billanObserver) {
    window.__billanObserver.disconnect();
  }

  const ATTR = 'data-billan-injected';

  let settings = { interest: 0, egenkapital: 0, mnd: 84 };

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
    const { interest, egenkapital, mnd } = settings;
    if (!interest || interest <= 0) {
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
        '(' + formatNOK(monthlyPayment(principal, interest, mnd)) + ')';

      (krSpan || span).insertAdjacentElement('afterend', label);
      parentWrap.setAttribute(ATTR, 'true');
    });

    document.querySelectorAll('p.s-text-subtle').forEach((label) => {
      if (label.textContent.trim().toLowerCase() !== 'totalpris') {
        return;
      }

      const wrapper = label.closest('div');
      if (!wrapper || wrapper.getAttribute(ATTR) === 'true') {
        return;
      }

      const totalPriceSpan = wrapper.querySelector('h2 span.t2');
      if (!totalPriceSpan) {
        return;
      }

      if (totalPriceSpan.textContent.includes('/')) {
        wrapper.setAttribute(ATTR, 'true');
        return;
      }

      const carPrice = parseFloat(
        totalPriceSpan.textContent.replace(/[^0-9]/g, ''),
      );
      if (isNaN(carPrice) || carPrice <= 0) {
        return;
      }

      const principal = carPrice - egenkapital;
      if (principal <= 0) {
        return;
      }

      const labelEl = document.createElement('span');
      labelEl.setAttribute('data-billan', 'true');
      labelEl.style.cssText =
        'font-size:0.7em;color:#444;margin-left:8px;white-space:nowrap;font-weight:400;';
      labelEl.textContent =
        '(' + formatNOK(monthlyPayment(principal, interest, mnd)) + ')';

      totalPriceSpan.insertAdjacentElement('afterend', labelEl);
      wrapper.setAttribute(ATTR, 'true');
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
    if (changes.interest) {
      settings.interest = parseFloat(changes.interest.newValue) || 0;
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

  chrome.storage.sync.get(['interest', 'egenkapital', 'mnd'], (data) => {
    settings.interest = parseFloat(data.interest) || 0;
    settings.egenkapital = parseFloat(data.egenkapital) || 0;
    settings.mnd = parseInt(data.mnd) || 84;
    safeReinject();
  });
})();
