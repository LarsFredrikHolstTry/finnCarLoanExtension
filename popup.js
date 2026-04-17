const DEFAULT_AR = 7;
const DEFAULT_INTEREST = 9.15;

function initPopup() {
  const slider = document.getElementById('ar');
  const arLabel = document.getElementById('ar-label');
  const arDisplay = document.getElementById('ar-display');
  const interestInput = document.getElementById('interest');
  const egenkapitalInput = document.getElementById('egenkapital');

  if (
    !slider ||
    !arLabel ||
    !arDisplay ||
    !interestInput ||
    !egenkapitalInput
  ) {
    return;
  }

  function saveAndApply() {
    const interest = parseFloat(interestInput.value);
    const egenkapital = parseFloat(egenkapitalInput.value) || 0;
    const ar = parseInt(slider.value) || DEFAULT_AR;
    const mnd = ar * 12;

    if (isNaN(interest) || interest <= 0) {
      return;
    }

    chrome.storage.sync.set({ interest, egenkapital, ar, mnd });
  }

  slider.addEventListener('input', () => {
    arLabel.textContent = slider.value;
    arDisplay.textContent = slider.value;
    saveAndApply();
  });

  interestInput.addEventListener('input', saveAndApply);
  egenkapitalInput.addEventListener('input', saveAndApply);

  chrome.storage.sync.get(['interest', 'egenkapital', 'ar'], (data) => {
    interestInput.value =
      data.interest !== undefined ? data.interest : DEFAULT_INTEREST;
    egenkapitalInput.value =
      data.egenkapital !== undefined ? data.egenkapital : 0;
    const ar = data.ar !== undefined ? data.ar : DEFAULT_AR;
    slider.value = ar;
    arLabel.textContent = ar;
    arDisplay.textContent = ar;
    saveAndApply();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPopup);
} else {
  initPopup();
}
