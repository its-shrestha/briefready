# BriefReady

Stateless client-request scoping assistant for Round 2 of **BuildX HackTheFuture**. BriefReady turns messy client messages into **Confirmed**, **Unclear**, and **Missing** items, an editable project brief draft with `To be confirmed` placeholders, and prioritized client questions—without inventing requirements.

- **Live Demo:** [briefready-872l.onrender.com](https://briefready-872l.onrender.com/)
- **Repository:** [https://github.com/its-shrestha/briefready](https://github.com/its-shrestha/briefready)
- **Solo Builder:** Shrestha

## Architecture & Pipeline

- **Frontend:** Vanilla HTML/CSS/JS with Bootstrap 5 split-pane UI, pinned raw client wording, sample presets, copy-to-clipboard buttons, and XSS-safe `textContent` rendering (no `innerHTML` injection).
- **Backend:** Node.js + Express 5 (`server.js`), stateless (no database, no accounts, no persisted client messages).
- **Extraction & Guardrails:**
  1. **Gemini API (model-agnostic via `LLM_MODEL`):** Attempts structured JSON extraction when `LLM_API_KEY` is configured and within rate limits.
  2. **Deterministic Verifier (`verifyExtraction`):** Normalizes whitespace/quotes and checks verbatim substring grounding so unverified claims cannot stay `Confirmed` (`meta.downgradedCount`).
  3. **Fallback (`localAnalyze`):** Deterministic heuristic analyzer engaged automatically when Gemini is unavailable, misconfigured, or rate-limited (`meta.mode: "local-fallback"`).

## Progress Against Plan

- **Phase 1 (UI/UX):** Completed split-pane layout, sample presets (*Portfolio Site*, *Club Landing Page*, *Task Dashboard*), copy controls, and `textContent` rendering.
- **Phase 2 (Backend & Guardrails):** Completed Express 5 API, Gemini integration, `verifyExtraction`, and `localAnalyze` fallback.
- **Phase 3 (QA & Deployment):** Documented preset/fallback runs, added XSS verification steps, and preparing Render deployment.

## Testing & QA Log

*Note: During Phase 3 QA, live Gemini calls hit rate limits/availability constraints, so all three presets below were verified via the active `local-fallback` path (`meta.downgradedCount: 0`).*

| Case | Mode | Key Output Summary | Status |
| :--- | :--- | :--- | :--- |
| **Club Landing Page** preset | `local-fallback` | 1 confirmed core quote; 1 unclear (`"better"`); 4 missing items; 4 questions; `timeline: "To be confirmed"` | Pass |
| **Portfolio Site** preset | `local-fallback` | Core quote confirmed; 4 unclear vague terms; 6 missing items; 6 questions; `timeline: "To be confirmed"` | Pass |
| **Task Dashboard** preset | `local-fallback` | 1 confirmed core quote (`"Make a dashboard for my team to track tasks"`); 1 unclear vague term; 7 missing items;  questions; no invented auth/Kanban | Pass |
| **XSS payload** (`<img src=x onerror=alert(1)>`) | `local-fallback` / UI | no `alert(1)` and literal text in Pinned Original Wording | Pass |

## Known Limitations & Trade-offs

- Substring quote verification (`includes()`) can match short fragments inside unrelated words and does not yet return character spans for UI highlighting.
- `localAnalyze` has lower recall and simpler phrasing than live Gemini extraction when free-tier quotas/rate limits trigger fallback.
- No contradiction detector yet for conflicting client statements (e.g., clashing deadlines).
- Render free-tier instances can spin down after idle periods, causing cold starts on the first request.

## Three Improvements For The Future

1. **Hardened Quote Verification & Contradiction Detection:** Upgrade `verifyExtraction()` to word-boundary/span-indexed matching with inline quote highlights, plus conflict detection for contradictory deadlines or scope notes.
2. **Brief-to-Evidence Locking & Exports:** Lock brief fields to verified/user-approved evidence and add Markdown, plain-text email, and print/PDF export options.
3. **Multi-Round Revision Tracking & Automated Tests:** Support pasting client replies to diff status changes across rounds, backed by a `node --test` suite covering messy and adversarial inputs.

## AI Usage Disclosure

- An AI assistant (Gemini) was used during development to help scaffold the initial Express/Bootstrap boilerplate, split-pane UI layout, and documentation drafts. All code, architecture decisions, verification logic, and testing were reviewed, edited, and assembled by Shrestha.

## Local Setup & Environment Variables

```bash
npm install
npm start
```

Configure `.env` in the project root (never commit secrets):

```env
NODE_ENV=production
LLM_API_KEY=your_key_here
LLM_MODEL=gemini-2.5-flash
```
