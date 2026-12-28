// use only textContent and not innerHTML injection as the latter can trigger XSS

const PRESETS = {
  portfolio:
    'Need a clean, modern portfolio website ASAP. Add a contact form and make it look nice on mobile.',
  club:
    "Can you redesign our club's landing page before the fest next week? Nothing too complicated, just better than the old one.",
  dashboard:
    'Make a dashboard for my team to track tasks. Needs to be easy to use and let everyone see updates.',
};

const rawInput = document.getElementById('rawInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearBtn = document.getElementById('clearBtn');
const statusAlert = document.getElementById('statusAlert');
const pinnedPreviewWrap = document.getElementById('pinnedPreviewWrap');
const pinnedPreview = document.getElementById('pinnedPreview');
const confirmedList = document.getElementById('confirmedList');
const unclearList = document.getElementById('unclearList');
const missingList = document.getElementById('missingList');
const confirmedCount = document.getElementById('confirmedCount');
const unclearCount = document.getElementById('unclearCount');
const missingCount = document.getElementById('missingCount');
const briefSummary = document.getElementById('briefSummary');
const clientQuestions = document.getElementById('clientQuestions');
const copyBriefBtn = document.getElementById('copyBriefBtn');
const copyQuestionsBtn = document.getElementById('copyQuestionsBtn');

// alert functions

function showAlert(message, type = 'warning') {
  statusAlert.className = `alert alert-${type} py-2 px-3 small mt-3 mb-0`;
  statusAlert.textContent = message;
}

function hideAlert() {
  statusAlert.classList.add('d-none');
  statusAlert.textContent = '';
}

function clearElement(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function createResultCard({ badgeText, badgeClass, title, detail, quote }) {
  const card = document.createElement('div');
  card.className = 'border rounded p-2 bg-white';

  const header = document.createElement('div');
  header.className = 'd-flex align-items-center gap-2 mb-1';

  const badge = document.createElement('span');
  badge.className = `badge ${badgeClass}`;
  badge.textContent = badgeText;

  const heading = document.createElement('span');
  heading.className = 'fw-semibold small';
  heading.textContent = title;

  header.appendChild(badge);
  header.appendChild(heading);
  card.appendChild(header);

  const desc = document.createElement('p');
  desc.className = 'small text-secondary mb-1';
  desc.textContent = detail;
  card.appendChild(desc);

  if (quote) {
    const q = document.createElement('div');
    q.className = 'quote-box text-dark';
    q.textContent = `"${quote}"`;
    card.appendChild(q);
  }

  return card;
}

// preset buttons

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.getAttribute('data-preset');
    rawInput.value = PRESETS[key] || '';
    pinnedPreview.textContent = rawInput.value;
    pinnedPreviewWrap.classList.remove('d-none');
    hideAlert();
  });
});

clearBtn.addEventListener('click', () => {
  rawInput.value = '';
  pinnedPreview.textContent = '';
  pinnedPreviewWrap.classList.add('d-none');
  hideAlert();
  clearElement(confirmedList);
  clearElement(unclearList);
  clearElement(missingList);
  confirmedCount.textContent = '0';
  unclearCount.textContent = '0';
  missingCount.textContent = '0';
  briefSummary.value = '';
  clientQuestions.value = '';
});

