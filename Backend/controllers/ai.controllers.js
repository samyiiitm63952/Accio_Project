import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import { Scoreboard } from "../utils/scoreboard.js";
import { answerMatchQuestion } from "../utils/gemini.js";

export const askMatch = async (req, res) => {
  try {
    const { question, previousInteractionId } = req.body || {};
    if (!question || !String(question).trim()) {
      return res.status(400).json({
        message: "Question is required",
        success: false,
      });
    }

    const match = await Match.findOne({ matchId: req.params.id }).lean();
    if (!match) {
      return res.status(404).json({
        message: `Match '${req.params.id}' not found`,
        success: false,
      });
    }

    const balls = await Ball.find({
      matchId: req.params.id,
      seq: { $gte: match.loopStartSeq ?? 0 },
    })
      .sort({ seq: 1 })
      .lean();

    const batters = {};
    const bowlers = {};

    for (const b of balls) {
      if (!batters[b.batsman]) batters[b.batsman] = { runs: 0, balls: 0 };
      batters[b.batsman].runs += b.runsOffBat ?? 0;
      if (b.isLegal) batters[b.batsman].balls += 1;

      if (!bowlers[b.bowler]) bowlers[b.bowler] = { wickets: 0, runsConceded: 0 };
      bowlers[b.bowler].runsConceded += (b.runsOffBat ?? 0) + (b.extras ?? 0);
      if (b.isWicket) bowlers[b.bowler].wickets += 1;
    }

    const matchStats = {
      title: match.title,
      teamA: match.teamA,
      teamB: match.teamB,
      currentInnings: match.currentInnings,
      innings1: Scoreboard(balls.filter((b) => b.innings === 1)),
      innings2: Scoreboard(balls.filter((b) => b.innings === 2)),
      batters,
      bowlers,
      recentBalls: balls.slice(-6),
    };

    const { answer, interactionId } = await answerMatchQuestion(
      question.trim(),
      matchStats,
      previousInteractionId
    );

    return res.status(200).json({ answer, interactionId, success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Server error",
      success: false,
    });
  }
};
