# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are mobile-first cricket fans in India watching live matches on their phones, alongside hackathon evaluators and technical interviewers testing real-time reliability and AI guardrails.

## Product Purpose

Krikbuzz Live is a real-time AI-powered cricket match centre that keeps fans engaged throughout a match with sub-second live score updates, lossless ball-by-ball catch-up after network drops, over-by-over predictions, moderated fan chat, and verified match Q&A.

## Positioning

Unlike static score trackers or ungrounded chatbots, every live ball uses an incrementing sequence number (`seq`) for gap-free reconnect replay, every AI answer is strictly grounded in persisted database stats (refusing unanswerable questions rather than inventing numbers), and ball commentary runs asynchronously without blocking the live feed.

## Operating Context

Designed primarily for phone screens on intermittent mobile networks, with desktop browser support. Includes an always-live looping `demo` match simulator emitting at least one delivery every 3 seconds, REST + WebSocket API contracts (`/api/*` and `/ws`), and offline scorecard caching via PWA service worker and device storage.

## Capabilities and Constraints

- **Auth & Roles:** Signup and login with JWT Bearer auth enforcing `fan` and `admin` roles on the server (`POST /api/matches/:id/simulate` is admin-only).
- **Live Feed & Replay:** Sequenced balls (`seq`), deterministic scorecard math (runs, wickets, legal-ball overs, run rate), and ordered replay via `since=<seq>`.
- **Predictions & Leaderboard:** Per-over run bucket predictions (`0-5`, `6-10`, `11+`), locked once an over starts, one prediction per fan per over, scored `10` (exact) / `3` (adjacent) / `0` (miss).
- **Fan Chat:** Real-time match chat rate-limited to 5 messages per 10 seconds and moderated against English and Hindi/Hinglish abuse (`HTTP 422`).
- **Grounded AI:** Non-blocking single-line ball commentary and "Ask the match" Q&A (with optional browser voice input) backed exclusively by computed match statistics.
- **Tech Stack:** Next.js 16 (React 19, Tailwind CSS v4) frontend in `Frontend/`; Express 5, Mongoose, `ws`, and `@google/genai` backend in `Backend/`.

## Brand Commitments

- **Name:** Krikbuzz Live
- **Color Palette (User-specified constraint):** Red and white theme.

## Evidence on Hand

- Problem statement and evaluation rubric saved at `docs/PROBLEM_STATEMENT.md`.
- Working backend API, WebSocket hub, and demo simulator in `Backend/`.
- Working mobile-first frontend match centre and PWA shell in `Frontend/`.

## Product Principles

1. **Speed over ceremony:** Live score updates and ball feeds never wait on AI generation or heavy state layers.
2. **Catch-up without gaps:** Reconnecting fans receive every missed delivery in order before live broadcasts resume.
3. **Truth over guesswork:** AI commentary and match Q&A report only verified delivery and database statistics.
4. **Resilient on mobile:** Graceful loading, empty, error, and offline states keep the scorecard useful even when connectivity drops.

## Accessibility & Inclusion

Keyboard-navigable tabs (`ArrowLeft`/`ArrowRight`), proper ARIA landmarks and `aria-live="polite"` score/status regions, labeled form controls, and visible focus indicators.
