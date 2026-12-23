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
import { attachWebSocketHub } from "./ws/hub.js";
import { ensureDemoMatch, startDemoSimulator } from "./simulator/demo.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/matches", aiRoutes);

const server = http.createServer(app);
attachWebSocketHub(server);

const start = async () => {
  await connectDB();
  await ensureDemoMatch();
  startDemoSimulator(3000);

  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

start().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});