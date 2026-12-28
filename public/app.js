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