import { WebSocketServer, WebSocket } from "ws";
import { Ball } from "../models/ball.model.js";

const clientsByMatch = new Map();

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

export const broadcastToMatch = (matchId, message) => {
  const room = clientsByMatch.get(matchId);
  if (!room || room.size === 0) return;

  const serialized = JSON.stringify(message);
  const seq = typeof message.seq === "number" ? message.seq : null;

  for (const client of room) {
    if (client.replaying) {
      client.buffer.push({ seq, serialized });
      continue;
    }
    if (seq !== null && seq <= client.lastSentSeq) {
      continue;
    }
    sendSafe(client.ws, serialized);
    if (seq !== null) {
      client.lastSentSeq = seq;
    }
  }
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
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since },
      })
        .sort({ seq: 1 })
        .lean();

      for (const ball of missedBalls) {
        sendSafe(ws, JSON.stringify({ type: "ball", seq: ball.seq, ball }));
        client.lastSentSeq = ball.seq;
      }

      for (const item of client.buffer) {
        if (item.seq !== null && item.seq <= client.lastSentSeq) continue;
        sendSafe(ws, item.serialized);
        if (item.seq !== null) client.lastSentSeq = item.seq;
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