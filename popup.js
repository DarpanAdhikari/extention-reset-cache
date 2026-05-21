const urlInput     = document.getElementById('url-input');
const clearBtn     = document.getElementById('clear-btn');
const originPreview= document.getElementById('origin-preview');
const resetBtn     = document.getElementById('reset-btn');
const statusEl     = document.getElementById('status');
const statusIcon   = document.getElementById('status-icon');
const statusText   = document.getElementById('status-text');
const optionLabels = document.querySelectorAll('.option');

// --- Auto-fill current tab URL on open ---
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs[0]?.url && tabs[0].url.startsWith('http')) {
    urlInput.value = tabs[0].url;
    updateOriginPreview(tabs[0].url);
    resetBtn.disabled = false;
  }
});

// --- Toggle option checkboxes ---
optionLabels.forEach(label => {
  label.addEventListener('click', () => {
    const cb = label.querySelector('input[type="checkbox"]');
    cb.checked = !cb.checked;
    label.classList.toggle('checked', cb.checked);
  });
});

// --- URL input: live origin preview ---
urlInput.addEventListener('input', () => {
  const val = urlInput.value.trim();
  updateOriginPreview(val);
  resetBtn.disabled = !isValidUrl(val);
  hideStatus();
});

// --- Clear button ---
clearBtn.addEventListener('click', () => {
  urlInput.value = '';
  originPreview.textContent = '';
  originPreview.classList.add('hidden');
  resetBtn.disabled = true;
  hideStatus();
  urlInput.focus();
});

// --- Reset button ---
resetBtn.addEventListener('click', async () => {
  const url = urlInput.value.trim();
  if (!isValidUrl(url)) { showStatus('error', '✕', 'Invalid URL — include https://'); return; }

  const origin = new URL(url).origin;

  // Build selected options object
  const dataTypes = {};
  optionLabels.forEach(label => {
    const key = label.dataset.key;
    const cb  = label.querySelector('input[type="checkbox"]');
    if (key) dataTypes[key] = cb.checked;
  });

  const nothingSelected = !Object.values(dataTypes).some(Boolean);
  if (nothingSelected) { showStatus('error', '✕', 'Select at least one option to clear'); return; }

  resetBtn.disabled = true;
  resetBtn.textContent = 'Clearing…';

  chrome.browsingData.remove(
    { origins: [origin] },
    dataTypes,
    () => {
      if (chrome.runtime.lastError) {
        showStatus('error', '✕', 'Error: ' + chrome.runtime.lastError.message);
      } else {
        const cleared = Object.entries(dataTypes)
          .filter(([, v]) => v)
          .map(([k]) => k)
          .join(', ');
        showStatus('success', '✓', `Cleared for ${origin}`);
      }
      resetBtn.disabled = false;
      resetBtn.textContent = 'Reset Site';
    }
  );
});

// --- Helpers ---
function isValidUrl(str) {
  try { const u = new URL(str); return u.protocol === 'http:' || u.protocol === 'https:'; }
  catch { return false; }
}

function updateOriginPreview(url) {
  if (isValidUrl(url)) {
    const origin = new URL(url).origin;
    originPreview.textContent = '→ ' + origin;
    originPreview.classList.remove('hidden');
  } else {
    originPreview.textContent = '';
    originPreview.classList.add('hidden');
  }
}

function showStatus(type, icon, message) {
  statusEl.className = 'status ' + type;
  statusIcon.textContent = icon;
  statusText.textContent = message;
}

function hideStatus() {
  statusEl.className = 'status';
}
