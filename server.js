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