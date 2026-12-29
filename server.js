require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

//  text normalization & verification 
function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function verifyExtraction(rawRequest, draft) {
  const normalizedSource = normalizeText(rawRequest);
  const confirmed = [];
  const unclear = Array.isArray(draft.unclear) ? [...draft.unclear] : [];
  const missing = Array.isArray(draft.missing) ? [...draft.missing] : [];
  let downgradedCount = 0;

  for (const item of draft.confirmed || []) {
    const quote = String(item.quote || '').trim();
    const normalizedQuote = normalizeText(quote);

    if (normalizedQuote.length > 0 && normalizedSource.includes(normalizedQuote)) {
      confirmed.push({
        label: item.label || 'Requirement',
        detail: item.detail || quote,
        quote,
        verified: true,
      });
    } else {
      downgradedCount += 1;
      unclear.push({
        label: item.label || 'Unverified item',
        detail: `${item.detail || 'Claimed requirement'} (Auto-downgraded: exact quote not found in original request)`,
        quote: quote || 'No matching quote found',
        verified: false,
      });
    }
  }

  return {
    confirmed,
    unclear,
    missing,
    questions: Array.isArray(draft.questions) ? draft.questions : [],
    brief: {
      summary: draft.brief?.summary || 'To be confirmed',
      deliverables: Array.isArray(draft.brief?.deliverables) ? draft.brief.deliverables : [],
      timeline: draft.brief?.timeline || 'To be confirmed',
      budget: draft.brief?.budget || 'To be confirmed',
      contentOwner: draft.brief?.contentOwner || 'To be confirmed',
    },
    meta: {
      downgradedCount,
      mode: process.env.LLM_API_KEY ? 'live' : 'local-demo',
    },
  };
}

const VAGUE_TERMS = [
  'modern',
  'clean',
  'simple',
  'nice',
  'asap',
  'quickly',
  'soon',
  'better',
  'easy to use',
  'not too complicated',
];

function localAnalyze(rawRequest) {
  const lower = rawRequest.toLowerCase();
  const confirmed = [];
  const unclear = [];
  const missing = [];
  const questions = [];

  const clauses = rawRequest
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  if (clauses.length > 0) {
    confirmed.push({
      label: 'Core request stated',
      detail: clauses[0],
      quote: clauses[0],
    });
  }

  // Flag vague wording verbatim
  for (const term of VAGUE_TERMS) {
    const idx = lower.indexOf(term);
    if (idx !== -1) {
      const exactPhrase = rawRequest.slice(idx, idx + term.length);
      unclear.push({
        label: `Vague term: "${exactPhrase}"`,
        detail: `The phrase "${exactPhrase}" is subjective and needs a concrete definition before scoping.`,
        quote: exactPhrase,
      });
    }
  }

  const checks = [
    {
      key: ['page', 'pages', 'screen', 'section'],
      label: 'Page / screen count',
      detail: 'No exact page or screen list is specified.',
      question: 'Exactly which pages or screens should be included in v1?',
    },
    {
      key: ['copy', 'content', 'image', 'photo', 'asset', 'logo'],
      label: 'Content & asset ownership',
      detail: 'It is unclear who will provide final copy, images, or brand assets.',
      question: 'Will you be supplying the final text, images, and brand assets, or do you need placeholders/help creating them?',
    },
    {
      key: ['budget', 'price', 'cost', '$', '₹', 'rs'],
      label: 'Budget',
      detail: 'No budget or cost ceiling is stated.',
      question: 'Do you have a target budget range for this project?',
    },
    {
      key: ['deadline', 'by ', 'launch', 'date', 'friday', 'monday'],
      label: 'Target deadline',
      detail: 'No specific delivery date is confirmed.',
      question: 'What is the exact target date you need this delivered or live by?',
    },
    {
      key: ['host', 'domain', 'deploy', 'server', 'email', 'smtp'],
      label: 'Hosting / technical setup',
      detail: 'Hosting, domain, or backend delivery setup is not defined.',
      question: 'Do you already have a domain/hosting setup, and where should any form submissions or data go?',
    },
  ];

  for (const check of checks) {
    const found = check.key.some((kw) => lower.includes(kw));
    if (!found) {
      missing.push({ label: check.label, detail: check.detail });
      questions.push(check.question);
    }
  }

  if (lower.includes('contact form')) {
    missing.push({
      label: 'Contact form destination',
      detail: 'The request mentions a contact form but does not specify where submissions should be sent.',
    });
    questions.push('Where should contact form submissions be delivered (e.g., an email address, spreadsheet, or backend)?');
  }

  if (/\b(dashboard|team|everyone)\b/i.test(rawRequest)) {
    missing.push(
      { label: 'User roles & permissions', detail: 'Unclear whether all team members have equal access or need admin/editor/viewer roles.' },
      { label: 'Login / authentication method', detail: 'No sign-in method (email/password, SSO, invite-only) is specified.' },
      { label: 'Real-time vs. manual refresh', detail: 'Unclear if "see updates" requires live real-time syncing or manual page refreshes.' }
    );
    questions.push(
      'Do all team members get the same access, or do you need separate roles (e.g., admin, editor, viewer)?',
      'How should users sign in (email/password, SSO, invite link, or no login)?',
      'Do updates need to appear in real time, or is manual page refresh okay?'
    );
  }

  return {
    confirmed,
    unclear,
    missing,
    questions: questions.slice(0, 6),
    brief: {
      summary: clauses[0] || 'To be confirmed',
      deliverables: confirmed.map((c) => `${c.detail} [Verified]`),
      timeline: 'To be confirmed',
      budget: 'To be confirmed',
      contentOwner: 'To be confirmed',
    },
  };
}

// LLM Calls
async function callGemini(rawRequest) {
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL || 'gemini-3.8-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = `You are BriefReady, a strict project-scoping extractor.
Analyze the user's raw client project request and return ONLY valid JSON matching this exact shape:
{
  "confirmed": [{ "label": "string", "detail": "string", "quote": "exact verbatim substring from the request" }],
  "unclear": [{ "label": "string", "detail": "string", "quote": "exact vague phrase from the request" }],
  "missing": [{ "label": "string", "detail": "string" }],
  "questions": ["short, polite, prioritized question for the client"],
  "brief": {
    "summary": "string (only confirmed facts, or 'To be confirmed')",
    "deliverables": ["string"],
    "timeline": "string (or 'To be confirmed')",
    "budget": "string (or 'To be confirmed')",
    "contentOwner": "string (or 'To be confirmed')"
  }
}
CRITICAL RULES:
- Never invent features, page counts, tech stacks, or timelines not explicitly stated.
- Every "confirmed" item MUST include an exact verbatim substring from the client's message in "quote".
- Flag vague wording (e.g., "modern", "clean", "ASAP", "simple", "easy to use") under "unclear".
- Mark missing critical decisions (page count, copy/assets, hosting, budget, deadline, definition of done) under "missing".`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(25000), // 10s cap before falling back to localAnalyze()
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: rawRequest }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API ${response.status}: ${errText}`);
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  return JSON.parse(rawText);
}


// API routes ---
app.post('/api/analyze', async (req, res) => {
  try {
    const rawRequest = String(req.body?.request || '').trim();
    if (!rawRequest) {
      return res.status(400).json({ error: 'Please paste a client project request first.' });
    }

    let draft;
    let mode = 'local-demo';

    if (process.env.LLM_API_KEY) {
      try {
        draft = await callGemini(rawRequest);
        mode = 'gemini-live';
      } catch (llmErr) {
        console.warn('Gemini call failed, falling back to local analyzer:', llmErr.message);
        draft = localAnalyze(rawRequest);
        mode = 'local-fallback';
      }
    } else {
      draft = localAnalyze(rawRequest);
    }

    const verifiedResult = verifyExtraction(rawRequest, draft);
    verifiedResult.meta.mode = mode;

    res.json(verifiedResult);
  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: 'Something went wrong while analyzing the request.' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`BriefReady running at http://localhost:${PORT}`);
});