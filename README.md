# KrikBuzz Live — Real-Time Cricket Match Centre with AI

Mobile-first real-time cricket match centre featuring sub-second WebSocket score updates, gap-free `since=<seq>` ball replay, over-by-over predictions with a live leaderboard, rate-limited & AI-moderated fan chat, grounded "Ask the Match" Q&A, AI 3-highlight innings summaries, and offline PWA + wicket notification support.

## Architecture

- **Frontend (`Frontend/`):** Next.js 16 (App Router, React 19, Tailwind CSS v4), PWA service worker (`public/sw.js`) + offline scorecard cache (`localStorage`), WebSocket client (`hooks/useMatchSocket.js`) with `lastSeqRef` catch-up, browser Voice Q&A (`SpeechRecognition`), and Wicket Notification alerts.
- **Backend (`Backend/`):** Express 5 REST API + `ws` WebSocket hub (`ws/hub.js`) + deterministic scoreboard math (`utils/scoreboard.js`) + 3-second looping `demo` match simulator (`simulator/demo.js`) + optional Redis Pub/Sub (`REDIS_URL`) for multi-instance scaling.
- **Persistence:** MongoDB (Mongoose models for `User`, `Match`, `Ball`, `Prediction`, `ChatMessage`).
- **AI (`utils/gemini.js`):** `@google/genai` (`gemini-3.5-flash-lite` default, configurable via `GEMINI_MODEL`) for non-blocking ball commentary, English/Hinglish chat moderation, grounded Q&A, and 3-highlight innings summaries, with deterministic grounded fallbacks when an LLM key is unavailable.

## Local Setup

### 1. Backend

```bash
cd Backend
npm install
cp .env.example .env   # Fill MONGODB_URI, JWT_SECRET, GEMINI_API_KEY
npm run dev            # Runs API + /ws + 3s demo simulator on PORT (default 3011/5000)
```

### 2. Frontend

```bash
cd Frontend
npm install
cp .env.example .env.local
npm run dev            # Runs on http://localhost:3000
```

## Required API & WebSocket Contract

| Method / Protocol | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Returns `{ "status": "ok" }` |
| `POST` | `/api/auth/signup` | Create `fan` user and return `{ token, user }` |
| `POST` | `/api/auth/login` | Authenticate user and return `{ token, user }` |
| `GET` | `/api/matches` | List matches with computed scoreboards and latest innings summary |
| `GET` | `/api/matches/:id/balls?since=<seq>` | Ordered deliveries with `seq > since` |
| `WS` | `/ws?matchId=<id>&since=<seq>` | Ordered replay (`seq > since`) followed by live `ball`, `commentary`, `chat`, and `innings_summary` events |
| `POST` | `/api/matches/:id/predictions` | Predict `0-5`, `6-10`, or `11+` (JWT required; locks once over starts) |
| `GET` | `/api/matches/:id/leaderboard` | Ranked fan leaderboard (`10` exact, `3` adjacent, `0` miss) |
| `POST` | `/api/matches/:id/chat` | Moderated chat (`5` msgs / `10s`, returns `422` on abuse, `429` on burst) |
| `POST` | `/api/matches/:id/ask` | Grounded Q&A over persisted match stats |
| `POST` | `/api/matches/:id/simulate` | Admin-only manual delivery trigger (`403` for `fan` role) |

## Scaling Out Across 2 Instances (G1 — Redis Pub/Sub)

`Backend/ws/hub.js` automatically enables Redis Pub/Sub when `REDIS_URL` is configured:

```bash
# Instance 1 (runs API + WS + 3s demo simulator)
PORT=3011 REDIS_URL=redis://127.0.0.1:6379 ENABLE_SIMULATOR=true node index.js

# Instance 2 (runs API + WS, shares broadcasts via Redis)
PORT=3012 REDIS_URL=redis://127.0.0.1:6379 ENABLE_SIMULATOR=false node index.js
```

When `REDIS_URL` is omitted, the hub falls back seamlessly to single-instance local broadcast.

## Deployment (Vercel + Render/Railway + MongoDB Atlas)

1. **MongoDB Atlas:** Provision a cluster and set `MONGODB_URI` (whitelist backend egress IPs or `0.0.0.0/0`).
2. **Backend (Render / Railway / Fly.io):** Deploy `Backend/` as an always-on Node Web Service (`npm start`) — never serverless, because WebSockets and the `setInterval` ball simulator require a persistent process. Set `PORT`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and optionally `REDIS_URL`.
3. **Frontend (Vercel):** Deploy `Frontend/` (Root Directory: `Frontend`) with:
   - `NEXT_PUBLIC_API_URL=https://<your-backend-domain>`
   - `NEXT_PUBLIC_WS_URL=wss://<your-backend-domain>`

## Testing

```bash
cd Backend
npm test                              # Runs unit tests + live contract & 50-client WS test
node --test tests/unit.test.js        # Hermetic unit tests (no DB/network required)
```

```bash
cd Frontend
npm run lint
npm run build
```

## Walkthrough Notes

1. **How a reconnecting fan gets missed balls:**
   The client tracks the highest received delivery sequence (`lastSeqRef` in `Frontend/hooks/useMatchSocket.js`) and reconnects to `/ws?matchId=demo&since=<seq>`. On connection, `Backend/ws/hub.js` sets `client.replaying = true`, queries MongoDB for `{ matchId, seq: { $gt: since } }` sorted by `seq: 1`, sends all missed balls in order, buffers any live broadcasts that arrive mid-query, and flushes only buffered balls with `seq > client.lastSentSeq` before resuming live delivery.
2. **How we stop the AI from inventing stats:**
   `Backend/controllers/ai.controllers.js` pre-computes exact batter totals, bowler figures, and innings scoreboards directly from persisted `Ball` documents and sends only that verified JSON to Gemini (`temperature: 0.1`) with strict instructions to refuse unanswerable questions (`"I don't have enough match data to answer that."`). If the LLM API is unavailable, `fallbackMatchAnswer` answers only verifiable stats queries from `matchStats` and refuses everything else.
3. **What breaks first at 100,000 fans:**
   A single Node process hits event-loop saturation, memory pressure, and OS file-descriptor limits during 100k WebSocket fan-out, while repeated MongoDB queries per reconnect spike database read IOPS. Fixing it requires: (a) multiple stateless WebSocket nodes synchronized via Redis Pub/Sub / NATS, (b) caching recent balls and computed scoreboards in Redis so reconnects avoid hitting MongoDB directly, (c) separating the ball simulator/write leader from read/WS fan-out pods, and (d) sticky/WS-aware load balancing with compressed/batched payloads.
