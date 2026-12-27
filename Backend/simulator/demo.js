import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import { Scoreboard } from "../utils/scoreboard.js";
import { broadcastToMatch } from "../ws/hub.js";
import { scoreOverPredictions } from "../controllers/prediction.controller.js";
import { generateBallCommentary, generateInningsSummary } from "../utils/gemini.js";


const BATTERS_A = ["R. Sharma", "V. Kohli", "S. Gill", "S. Yadav", "H. Pandya", "R. Jadeja"];
const BOWLERS_B = ["J. Bumrah", "M. Starc", "P. Cummins", "R. Khan", "T. Boult"];

const BATTERS_B = ["D. Warner", "T. Head", "M. Marsh", "G. Maxwell", "S. Smith", "J. Inglis"];
const BOWLERS_A = ["M. Shami", "M. Siraj", "K. Yadav", "A. Singh", "J. Bumrah"];

const OUTCOMES = [
  { runsOffBat: 0, extras: 0, isLegal: true, isWicket: false },
  { runsOffBat: 0, extras: 0, isLegal: true, isWicket: false },
  { runsOffBat: 1, extras: 0, isLegal: true, isWicket: false },
  { runsOffBat: 1, extras: 0, isLegal: true, isWicket: false },
  { runsOffBat: 2, extras: 0, isLegal: true, isWicket: false },
  { runsOffBat: 4, extras: 0, isLegal: true, isWicket: false },
  { runsOffBat: 6, extras: 0, isLegal: true, isWicket: false },
  { runsOffBat: 0, extras: 1, isLegal: false, isWicket: false }, // wide / no-ball
  { runsOffBat: 0, extras: 0, isLegal: true, isWicket: true },   // wicket
];

const pickOutcome = () => {
  const index = Math.floor(Math.random() * OUTCOMES.length);
  return OUTCOMES[index];
};

export const ensureDemoMatch = async () => {
  let match = await Match.findOne({ matchId: "demo" });
  if (!match) {
    match = await Match.create({
      matchId: "demo",
      title: "India vs Australia — Live Demo",
      teamA: "IND",
      teamB: "AUS",
      status: "live",
      currentInnings: 1,
      totalOvers: 5,
      loopStartSeq: 0,
    });
  }
  return match;
};

export const emitNextBall = async (matchId = "demo", overrides = {}) => {
  const match = await Match.findOne({ matchId });
  if (!match) throw new Error(`Match '${matchId}' not found`);

  const lastBall = await Ball.findOne({ matchId }).sort({ seq: -1 }).lean();
  const nextSeq = (lastBall?.seq ?? 0) + 1;

  let inningsBalls = await Ball.find({
    matchId,
    innings: match.currentInnings,
    seq: { $gte: match.loopStartSeq ?? 0 },
  }).lean();

  let score = Scoreboard(inningsBalls);
  const maxLegalBalls = (match.totalOvers || 5) * 6;

  // Innings khatam hone par 1 -> 2, ya 2 -> 1 (loop forever, seq kabhi reset nahi hoga)
  if (score.legalBalls >= maxLegalBalls || score.wickets >= 10) {
    const completedInnings = match.currentInnings;
    const completedBalls = inningsBalls;
    const completedScore = score;

    if (match.currentInnings === 1) {
      match.currentInnings = 2;
    } else {
      match.currentInnings = 1;
      match.loopStartSeq = nextSeq;
    }
    await match.save();
    inningsBalls = [];
    score = Scoreboard(inningsBalls);

    generateInningsSummary(completedInnings, match, completedBalls, completedScore)
      .then(async (summary) => {
        await Match.updateOne({ matchId }, { lastInningsSummary: summary });
        broadcastToMatch(matchId, { type: "innings_summary", summary });
      })
      .catch((err) => console.error("[innings_summary] error:", err.message));
  }

  const outcome = pickOutcome();
  const runsOffBat = overrides.runsOffBat ?? outcome.runsOffBat;
  const extras = overrides.extras ?? outcome.extras;
  const isLegal = overrides.isLegal ?? outcome.isLegal;
  const isWicket = overrides.isWicket ?? outcome.isWicket;

  const over = Math.floor(score.legalBalls / 6);
  const ballInOver = inningsBalls.filter((b) => b.over === over).length + 1;

  const batters = match.currentInnings === 1 ? BATTERS_A : BATTERS_B;
  const bowlers = match.currentInnings === 1 ? BOWLERS_B : BOWLERS_A;
  const batsman = overrides.batsman || batters[Math.min(score.wickets, batters.length - 1)];
  const bowler = overrides.bowler || bowlers[over % bowlers.length];

  const ball = await Ball.create({
    matchId,
    seq: nextSeq,
    innings: match.currentInnings,
    over,
    ballInOver,
    batsman,
    bowler,
    runsOffBat,
    extras,
    isLegal,
    isWicket,
  });

  const updatedScoreboard = Scoreboard([...inningsBalls, ball]);
  const event = { type: "ball", seq: ball.seq, ball, scoreboard: updatedScoreboard };

  broadcastToMatch(matchId, event);

  generateBallCommentary(ball, updatedScoreboard)
    .then(async (commentary) => {
      await Ball.updateOne({ _id: ball._id }, { commentary });
      broadcastToMatch(matchId, { type: "commentary", seq: ball.seq, commentary });
    })
    .catch((err) => console.error("[commentary] error:", err.message));

  if (isLegal && updatedScoreboard.legalBalls % 6 === 0) {
    const overBalls = [...inningsBalls, ball].filter((b) => b.over === over);
    const overRuns = overBalls.reduce(
      (sum, b) => sum + (b.runsOffBat ?? 0) + (b.extras ?? 0),
      0
    );
    await scoreOverPredictions(matchId, match.currentInnings, over, overRuns);
  }

  return event;
};

let timer = null;
let isRunning = false;

export const startDemoSimulator = (intervalMs = 3000) => {
  if (timer) return;
  timer = setInterval(async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      await emitNextBall("demo");
    } catch (err) {
      console.error("[simulator] error:", err.message);
    } finally {
      isRunning = false;
    }
  }, intervalMs);
  console.log(`Demo simulator running every ${intervalMs}ms`);
};