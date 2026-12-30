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

// Safe DOM builder — uses textContent only to prevent XSS
function createResultCard({ badgeText, badgeClass, title, detail, quote, downgraded = false }) {
  const card = document.createElement('div');
  card.className = 'border rounded p-2 bg-white';

  const header = document.createElement('div');
  header.className = 'd-flex flex-wrap align-items-center gap-2 mb-1';

  const badge = document.createElement('span');
  badge.className = `badge ${badgeClass}`;
  badge.textContent = badgeText;

  if (downgraded) {
    const guardBadge = document.createElement('span');
    guardBadge.className = 'badge text-bg-dark';
    guardBadge.textContent = 'Auto-downgraded: quote not found';
    header.appendChild(guardBadge);
  }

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

// sending the input

analyzeBtn.addEventListener('click', async () => {
  const text = rawInput.value.trim();
  if (!text) {
    showAlert('Please paste a client project request or click a preset first.');
    return;
  }

  hideAlert();
  pinnedPreview.textContent = text;
  pinnedPreviewWrap.classList.remove('d-none');

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Analyzing... (this may take up to 30 seconds)';

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: text }),
    });

    if (!res.ok) {
      throw new Error('Analysis endpoint not connected.');
    }

    const data = await res.json();
    renderResults(data);
  } catch (err) {
    showAlert(
      'UI is ready but there was an error connecting to the backend.',
      'info'
    );
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = 'Analyze Request';
  }
});

function renderResults(data) {
  const confirmed = data.confirmed || [];
  const unclear = data.unclear || [];
  const missing = data.missing || [];

  confirmedCount.textContent = String(confirmed.length);
  unclearCount.textContent = String(unclear.length);
  missingCount.textContent = String(missing.length);

  clearElement(confirmedList);
  confirmed.forEach((item) => {
    confirmedList.appendChild(
      createResultCard({
        badgeText: 'Confirmed',
        badgeClass: 'bg-success',
        title: item.label,
        detail: item.detail,
        quote: item.quote,
      })
    );
  });

  clearElement(unclearList);
  unclear.forEach((item) => {
    unclearList.appendChild(
      createResultCard({
        badgeText: 'Unclear',
        badgeClass: 'bg-warning text-dark',
        title: item.label,
        detail: item.detail,
        quote: item.quote,
        downgraded: item.verified === false,
      })
    );
  });

  clearElement(missingList);
  missing.forEach((item) => {
    missingList.appendChild(
      createResultCard({
        badgeText: 'Missing',
        badgeClass: 'bg-danger',
        title: item.label,
        detail: item.detail,
      })
    );
  });

  const b = data.brief || {};
  briefSummary.value = [
    `Summary: ${b.summary || 'To be confirmed'}`,
    `Timeline: ${b.timeline || 'To be confirmed'}`,
    `Budget: ${b.budget || 'To be confirmed'}`,
    `Content Owner: ${b.contentOwner || 'To be confirmed'}`,
    '',
    'Confirmed Deliverables:',
    ...(b.deliverables && b.deliverables.length
      ? b.deliverables.map((d) => `- ${d}`)
      : ['- To be confirmed']),
  ].join('\n');

  clientQuestions.value = (data.questions || [])
    .map((q, i) => `${i + 1}. ${q}`)
    .join('\n');
}

async function copyText(el, btn, defaultLabel) {
  if (!el.value.trim()) return;
  try {
    await navigator.clipboard.writeText(el.value);
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = defaultLabel;
    }, 1500);
  } catch {
    showAlert('Could not copy automatically! Select the text and press Ctrl+C.');
  }
}

copyBriefBtn.addEventListener('click', () => copyText(briefSummary, copyBriefBtn, 'Copy Brief'));
copyQuestionsBtn.addEventListener('click', () =>
  copyText(clientQuestions, copyQuestionsBtn, 'Copy Questions')
);
