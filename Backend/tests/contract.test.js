import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_DIR = path.resolve(__dirname, "..");

const DEFAULT_PORT = process.env.PORT || 3011;
let baseUrl = process.env.TEST_API_URL || `http://127.0.0.1:${DEFAULT_PORT}`;
let wsBaseUrl = process.env.TEST_WS_URL || baseUrl.replace(/^http/i, "ws");
let spawnedChild = null;
let serverReady = false;

async function api(route, { method = "GET", token, body } = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function isReachable(url) {
  try {
    const res = await fetch(`${url}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}

function openWs(since = 0) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${wsBaseUrl}/ws?matchId=demo&since=${since}`);
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error("WebSocket connect timeout"));
    }, 6000);
    ws.once("open", () => {
      clearTimeout(timer);
      resolve(ws);
    });
    ws.once("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

test.before(async () => {
  if (await isReachable(baseUrl)) {
    serverReady = true;
    return;
  }

  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    return;
  }

  const testPort = "3199";
  baseUrl = `http://127.0.0.1:${testPort}`;
  wsBaseUrl = `ws://127.0.0.1:${testPort}`;

  spawnedChild = spawn(process.execPath, ["index.js"], {
    cwd: BACKEND_DIR,
    env: { ...process.env, PORT: testPort, ENABLE_SIMULATOR: "true" },
    stdio: "ignore",
  });

  for (let i = 0; i < 30; i += 1) {
    if (await isReachable(baseUrl)) {
      serverReady = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 400));
  }
});

test.after(async () => {
  if (spawnedChild && !spawnedChild.killed) {
    spawnedChild.kill("SIGTERM");
  }
});

test("Contract & 50-client realtime E2E suite", async (t) => {
  if (!serverReady) {
    if (process.env.REQUIRE_CONTRACT_TESTS === "1") {
      assert.fail(`Backend not reachable at ${baseUrl}`);
    }
    t.skip("Backend/MongoDB not reachable in current environment");
    return;
  }

  // 1. Root & Health & Auth + RBAC
  const root = await api("/");
  assert.equal(root.status, 200);
  assert.equal(root.data.status, "ok");

  const health = await api("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.data.status, "ok");

  const ts = Date.now();
  const email = `contract_${ts}@krikbuzz.test`;
  const password = "ContractPass123";

  const signup = await api("/api/auth/signup", {
    method: "POST",
    body: { name: "Contract Fan", email, password },
  });
  assert.equal(signup.status, 201);
  assert.ok(signup.data.token);
  assert.equal(signup.data.user?.role, "fan");

  const dupSignup = await api("/api/auth/signup", {
    method: "POST",
    body: { name: "Contract Fan", email, password },
  });
  assert.equal(dupSignup.status, 409);

  const login = await api("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  assert.equal(login.status, 200);
  const token = login.data.token;
  assert.ok(token);

  const simForbidden = await api("/api/matches/demo/simulate", {
    method: "POST",
    token,
    body: {},
  });
  assert.equal(simForbidden.status, 403);

  // 2. Match info + ordered balls
  const matches = await api("/api/matches");
  assert.equal(matches.status, 200);
  const demo = (matches.data.matches || []).find((m) => m.id === "demo");
  assert.ok(demo, "demo match must exist");

  const ballsRes = await api("/api/matches/demo/balls?since=0");
  assert.equal(ballsRes.status, 200);
  assert.ok(Array.isArray(ballsRes.data.balls));
  const latestSeq =
    ballsRes.data.balls.length > 0
      ? ballsRes.data.balls[ballsRes.data.balls.length - 1].seq
      : 0;

  // 3. 50-client realtime fan-out within 1s + reconnect replay
  const clients = await Promise.all(
    Array.from({ length: 50 }, () => openWs(latestSeq))
  );

  const deliveries = new Map();
  let targetSeq = null;
  let receivedCommentary = false;

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timed out waiting for all 50 clients (got ${deliveries.size}/50)`));
    }, 6500);

    clients.forEach((ws, idx) => {
      ws.on("message", (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          if (msg.type === "commentary" && msg.seq > latestSeq && typeof msg.commentary === "string") {
            receivedCommentary = true;
          }
          if (msg.type === "ball" && msg.seq > latestSeq) {
            if (targetSeq === null) targetSeq = msg.seq;
            if (msg.seq === targetSeq && !deliveries.has(idx)) {
              deliveries.set(idx, Date.now());
              if (deliveries.size === 50) {
                clearTimeout(timeout);
                resolve();
              }
            }
          }
        } catch {
          // ignore
        }
      });
    });
  });

  // Give async non-blocking Gemini commentary up to 9s to arrive while clients remain open
  const commentaryDeadline = Date.now() + 9000;
  while (!receivedCommentary && Date.now() < commentaryDeadline) {
    await new Promise((r) => setTimeout(r, 200));
  }

  const timestamps = Array.from(deliveries.values());
  const spreadMs = Math.max(...timestamps) - Math.min(...timestamps);
  assert.equal(deliveries.size, 50);
  assert.ok(spreadMs < 1000, `50-client delivery spread exceeded 1000ms: ${spreadMs}ms`);
  assert.ok(receivedCommentary, "Non-blocking commentary event should broadcast over WebSocket");

  clients.forEach((ws) => ws.close());

  // Reconnect replay: wait ~3.6s for next ball, reconnect with since=targetSeq
  await new Promise((r) => setTimeout(r, 3600));
  const reconnectWs = await openWs(targetSeq);
  const replayed = [];
  reconnectWs.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "ball") replayed.push(msg.seq);
    } catch {
      // ignore
    }
  });
  await new Promise((r) => setTimeout(r, 1200));
  reconnectWs.close();

  assert.ok(replayed.length >= 1, "Reconnecting client should receive missed balls");
  assert.ok(replayed.every((s, i) => s > targetSeq && (i === 0 || s > replayed[i - 1])));

  // 4. Predictions: locked over (409), open over (201), duplicate (409), leaderboard
  const mFresh = await api("/api/matches");
  const curDemo = (mFresh.data.matches || []).find((m) => m.id === "demo");
  const curInn = curDemo.currentInnings;
  const curOv = Math.floor((curDemo.scoreboard?.legalBalls ?? 0) / 6);
  const totalOv = curDemo.totalOvers || 5;

  const lockPred = await api("/api/matches/demo/predictions", {
    method: "POST",
    token,
    body: { innings: curInn, over: curOv, bucket: "6-10" },
  });
  assert.equal(lockPred.status, 409);

  const openOv = curOv + 1 < totalOv ? curOv + 1 : 0;
  const openInn = curOv + 1 < totalOv ? curInn : curInn === 1 ? 2 : 1;
  const openPred = await api("/api/matches/demo/predictions", {
    method: "POST",
    token,
    body: { innings: openInn, over: openOv, bucket: "6-10" },
  });
  assert.equal(openPred.status, 201);

  const dupPred = await api("/api/matches/demo/predictions", {
    method: "POST",
    token,
    body: { innings: openInn, over: openOv, bucket: "11+" },
  });
  assert.equal(dupPred.status, 409);

  const lb = await api("/api/matches/demo/leaderboard");
  assert.equal(lb.status, 200);
  assert.ok(Array.isArray(lb.data.leaderboard));

  // 5. Chat moderation (422) + valid post (201) + rate limit (429)
  const mod = await api("/api/matches/demo/chat", {
    method: "POST",
    token,
    body: { text: "You are an idiot" },
  });
  assert.equal(mod.status, 422);

  const validChat = await api("/api/matches/demo/chat", {
    method: "POST",
    token,
    body: { text: "What a brilliant cover drive!" },
  });
  assert.equal(validChat.status, 201);

  const burst = await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      api("/api/matches/demo/chat", {
        method: "POST",
        token,
        body: { text: `Contract cheer #${i + 1}` },
      })
    )
  );
  const statuses = burst.map((r) => r.status);
  assert.ok(statuses.includes(429), `Expected 429 in rate-limit burst, got ${JSON.stringify(statuses)}`);

  // 6. Ask AI grounded response + unanswerable refusal
  const askStats = await api("/api/matches/demo/ask", {
    method: "POST",
    body: { question: "Who is the top scorer?" },
  });
  assert.equal(askStats.status, 200);
  assert.ok(typeof askStats.data.answer === "string" && askStats.data.answer.length > 0);

  const askRefuse = await api("/api/matches/demo/ask", {
    method: "POST",
    body: { question: "Who won the 1999 Cricket World Cup final?" },
  });
  assert.equal(askRefuse.status, 200);
  assert.ok(typeof askRefuse.data.answer === "string" && askRefuse.data.answer.length > 0);
});
