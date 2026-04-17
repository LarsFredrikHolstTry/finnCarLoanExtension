const DEFAULT_AR = 7;
const DEFAULT_RENTE = 9.15;

const slider = document.getElementById('ar');
const arLabel = document.getElementById('ar-label');
const arDisplay = document.getElementById('ar-display');

function saveAndApply() {
  const rente = parseFloat(document.getElementById('rente').value);
  const egenkapital =
    parseFloat(document.getElementById('egenkapital').value) || 0;
  const ar = parseInt(slider.value) || DEFAULT_AR;
  const mnd = ar * 12;

  if (isNaN(rente) || rente <= 0) {
    return;
  }

  chrome.storage.sync.set({ rente, egenkapital, ar, mnd });
}

slider.addEventListener('input', () => {
  arLabel.textContent = slider.value;
  arDisplay.textContent = slider.value;
  saveAndApply();
});

document.getElementById('rente').addEventListener('input', saveAndApply);
document.getElementById('egenkapital').addEventListener('input', saveAndApply);

chrome.storage.sync.get(['rente', 'egenkapital', 'ar'], (data) => {
  document.getElementById('rente').value =
    data.rente !== undefined ? data.rente : DEFAULT_RENTE;
  document.getElementById('egenkapital').value =
    data.egenkapital !== undefined ? data.egenkapital : 0;
  const ar = data.ar !== undefined ? data.ar : DEFAULT_AR;
  slider.value = ar;
  arLabel.textContent = ar;
  arDisplay.textContent = ar;
  saveAndApply();
});
