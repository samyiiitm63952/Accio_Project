import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import connectDB from "./utils/db.js";
import authRoutes from "./routes/auth.route.js";
import matchRoutes from "./routes/match.route.js";
import predictionRoutes from "./routes/prediction.route.js";
import chatRoutes from "./routes/chat.route.js";
import aiRoutes from "./routes/ai.route.js";
import {
  attachWebSocketHub,
  initWebSocketPubSub,
  closeWebSocketPubSub,
} from "./ws/hub.js";
import { ensureDemoMatch, startDemoSimulator } from "./simulator/demo.js";

export const createApp = () => {
  const app = express();
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "512kb" }));

  app.get("/", (req, res) => {
    res.json({
      status: "ok",
      service: "KrikBuzz Live API",
      health: "/api/health",
      matches: "/api/matches",
      ws: "/ws",
    });
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/matches", matchRoutes);
  app.use("/api/matches", predictionRoutes);
  app.use("/api/matches", chatRoutes);
  app.use("/api/matches", aiRoutes);

  return app;
};

const app = createApp();
const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
attachWebSocketHub(server);

const start = async () => {
  await connectDB();
  await initWebSocketPubSub();
  await ensureDemoMatch();

  if (process.env.ENABLE_SIMULATOR !== "false") {
    startDemoSimulator(3000);
  } else {
    console.log("Demo simulator disabled on this instance (ENABLE_SIMULATOR=false)");
  }

  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

const shutdown = async () => {
  await closeWebSocketPubSub();
  server.close(() => process.exit(0));
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
