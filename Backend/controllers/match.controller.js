import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import { Scoreboard } from "../utils/scoreboard.js";
import { emitNextBall } from "../simulator/demo.js";

export const getMatches = async (req, res) => {
  try {
    const matches = await Match.find().lean();

    const results = await Promise.all(
      matches.map(async (match) => {
        const inningsBalls = await Ball.find({
          matchId: match.matchId,
          innings: match.currentInnings,
          seq: { $gte: match.loopStartSeq ?? 0 },
        }).lean();

        return {
          id: match.matchId,
          title: match.title,
          teamA: match.teamA,
          teamB: match.teamB,
          status: match.status,
          currentInnings: match.currentInnings,
          totalOvers: match.totalOvers,
          scoreboard: Scoreboard(inningsBalls),
          lastInningsSummary: match.lastInningsSummary || null,
        };
      })
    );

    return res.status(200).json({ matches: results, success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch matches", success: false });
  }
};

export const getMatchBalls = async (req, res) => {
  try {
    const matchId = req.params.id;
    const rawSince = Number(req.query.since ?? 0);
    const since = Number.isFinite(rawSince) && rawSince >= 0 ? Math.floor(rawSince) : 0;

    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: `Match '${matchId}' not found`, success: false });
    }

    const balls = await Ball.find({
      matchId,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .lean();

    const inningsBalls = await Ball.find({
      matchId,
      innings: match.currentInnings,
      seq: { $gte: match.loopStartSeq ?? 0 },
    }).lean();

    return res.status(200).json({
      balls,
      scoreboard: Scoreboard(inningsBalls),
      success: true,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch balls", success: false });
  }
};

export const simulateBall = async (req, res) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: `Match '${matchId}' not found`, success: false });
    }

    const event = await emitNextBall(matchId, req.body || {});
    return res.status(201).json({ ...event, success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to simulate ball", success: false });
  }
};