import { WebSocketServer, WebSocket } from "ws";
import { createClient } from "redis";
import { Ball } from "../models/ball.model.js";
import { Match } from "../models/match.model.js";

const clientsByMatch = new Map();
const REDIS_CHANNEL_PREFIX = "krikbuzz:match:";

let pubClient = null;
let subClient = null;
let redisReady = false;

const getRoom = (matchId) => {
  if (!clientsByMatch.has(matchId)) {
    clientsByMatch.set(matchId, new Set());
  }
  return clientsByMatch.get(matchId);
};

const sendSafe = (ws, payload) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(payload);
  }
};

const deliverLocal = (matchId, message, serializedOverride = null) => {
  const room = clientsByMatch.get(matchId);
  if (!room || room.size === 0) return;

  const serialized = serializedOverride || JSON.stringify(message);
  const isBall = message?.type === "ball";
  const seq = typeof message?.seq === "number" ? message.seq : null;

  for (const client of room) {
    if (client.replaying) {
      client.buffer.push({ isBall, seq, serialized });
      continue;
    }
    if (isBall && seq !== null && seq <= client.lastSentSeq) {
      continue;
    }
    sendSafe(client.ws, serialized);
    if (isBall && seq !== null) {
      client.lastSentSeq = seq;
    }
  }
};

export const initWebSocketPubSub = async () => {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) {
    console.log("WebSocket hub running in local mode (REDIS_URL not set)");
    return false;
  }

  try {
    pubClient = createClient({ url: redisUrl });
    subClient = pubClient.duplicate();

    pubClient.on("error", (err) => {
      redisReady = false;
      console.error("[redis] pub error:", err.message);
    });
    subClient.on("error", (err) => {
      redisReady = false;
      console.error("[redis] sub error:", err.message);
    });

    await Promise.all([pubClient.connect(), subClient.connect()]);
    await subClient.pSubscribe(`${REDIS_CHANNEL_PREFIX}*`, (raw, channel) => {
      const matchId = channel.slice(REDIS_CHANNEL_PREFIX.length);
      try {
        const parsed = JSON.parse(raw);
        deliverLocal(matchId, parsed, raw);
      } catch {
        // Ignore malformed pub/sub payload
      }
    });

    redisReady = true;
    console.log("WebSocket hub connected to Redis pub/sub");
    return true;
  } catch (err) {
    redisReady = false;
    console.error("[redis] init failed, falling back to local broadcast:", err.message);
    return false;
  }
};

export const closeWebSocketPubSub = async () => {
  redisReady = false;
  const tasks = [];
  if (subClient) {
    tasks.push(subClient.quit().catch(() => {}));
    subClient = null;
  }
  if (pubClient) {
    tasks.push(pubClient.quit().catch(() => {}));
    pubClient = null;
  }
  await Promise.all(tasks);
};

export const broadcastToMatch = (matchId, message) => {
  const serialized = JSON.stringify(message);
  if (redisReady && pubClient?.isReady) {
    pubClient
      .publish(`${REDIS_CHANNEL_PREFIX}${matchId}`, serialized)
      .catch((err) => {
        console.error("[redis] publish fallback:", err.message);
        deliverLocal(matchId, message, serialized);
      });
    return;
  }
  deliverLocal(matchId, message, serialized);
};

export const attachWebSocketHub = (server) => {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url || "/ws", "http://localhost");
    const matchId = url.searchParams.get("matchId") || "demo";
    const rawSince = Number(url.searchParams.get("since") ?? 0);
    const since = Number.isFinite(rawSince) && rawSince >= 0 ? Math.floor(rawSince) : 0;

    const client = {
      ws,
      replaying: true,
      buffer: [],
      lastSentSeq: since,
    };

    const room = getRoom(matchId);
    room.add(client);

    ws.on("close", () => {
      room.delete(client);
      if (room.size === 0) clientsByMatch.delete(matchId);
    });

    try {
      let querySince = since;
      if (since === 0) {
        const match = await Match.findOne({ matchId }).select("loopStartSeq").lean();
        if (match?.loopStartSeq && match.loopStartSeq > 0) {
          querySince = match.loopStartSeq - 1;
        }
      }

      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: querySince },
      })
        .sort({ seq: 1 })
        .lean();

      for (const ball of missedBalls) {
        sendSafe(ws, JSON.stringify({ type: "ball", seq: ball.seq, ball }));
        client.lastSentSeq = ball.seq;
      }

      for (const item of client.buffer) {
        if (item.isBall && item.seq !== null && item.seq <= client.lastSentSeq) {
          continue;
        }
        sendSafe(ws, item.serialized);
        if (item.isBall && item.seq !== null) {
          client.lastSentSeq = item.seq;
        }
      }

      client.buffer = [];
      client.replaying = false;
    } catch (error) {
      console.error("[ws] Replay error:", error.message);
      client.replaying = false;
      sendSafe(ws, JSON.stringify({ type: "error", message: "Replay failed" }));
    }
  });

  console.log("WebSocket hub attached at /ws");
  return wss;
};
