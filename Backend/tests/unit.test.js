import test from "node:test";
import assert from "node:assert/strict";
import { Scoreboard, formatOvers } from "../utils/scoreboard.js";
import {
  getBucketForRuns,
  calculatePredictionPoints,
} from "../controllers/prediction.controller.js";
import {
  moderateChat,
  fallbackMatchAnswer,
  buildFallbackInningsSummary,
} from "../utils/gemini.js";
import { isAuthenticated, requireAdmin } from "../middleware/isAuthenticated.js";
import { validateProfilePhoto, serializeUser } from "../controllers/auth.controller.js";

test("formatOvers converts legal ball counts accurately", () => {
  assert.equal(formatOvers(0), "0.0");
  assert.equal(formatOvers(5), "0.5");
  assert.equal(formatOvers(6), "1.0");
  assert.equal(formatOvers(14), "2.2");
});

test("Scoreboard counts runs, wickets, legal-only overs, and run rate", () => {
  const balls = [
    { runsOffBat: 4, extras: 0, isLegal: true, isWicket: false },
    { runsOffBat: 0, extras: 1, isLegal: false, isWicket: false }, // wide
    { runsOffBat: 6, extras: 0, isLegal: true, isWicket: false },
    { runsOffBat: 0, extras: 0, isLegal: true, isWicket: true },
    { runsOffBat: 1, extras: 0, isLegal: true, isWicket: false },
    { runsOffBat: 0, extras: 1, isLegal: false, isWicket: false }, // no-ball
    { runsOffBat: 2, extras: 0, isLegal: true, isWicket: false },
    { runsOffBat: 0, extras: 0, isLegal: true, isWicket: false },
  ];

  const board = Scoreboard(balls);
  assert.equal(board.runs, 15);
  assert.equal(board.wickets, 1);
  assert.equal(board.legalBalls, 6);
  assert.equal(board.overs, "1.0");
  assert.equal(board.runRate, 15);
});

test("Scoreboard returns zero runRate when zero legal balls bowled", () => {
  const board = Scoreboard([{ runsOffBat: 0, extras: 2, isLegal: false, isWicket: false }]);
  assert.equal(board.runs, 2);
  assert.equal(board.legalBalls, 0);
  assert.equal(board.overs, "0.0");
  assert.equal(board.runRate, 0);
});

test("getBucketForRuns maps run totals to prediction buckets", () => {
  assert.equal(getBucketForRuns(0), "0-5");
  assert.equal(getBucketForRuns(5), "0-5");
  assert.equal(getBucketForRuns(6), "6-10");
  assert.equal(getBucketForRuns(10), "6-10");
  assert.equal(getBucketForRuns(11), "11+");
  assert.equal(getBucketForRuns(24), "11+");
});

test("calculatePredictionPoints scores exact (10), adjacent (3), and miss (0)", () => {
  assert.equal(calculatePredictionPoints("0-5", 3), 10);
  assert.equal(calculatePredictionPoints("6-10", 8), 10);
  assert.equal(calculatePredictionPoints("11+", 15), 10);

  assert.equal(calculatePredictionPoints("0-5", 7), 3);
  assert.equal(calculatePredictionPoints("6-10", 2), 3);
  assert.equal(calculatePredictionPoints("6-10", 14), 3);
  assert.equal(calculatePredictionPoints("11+", 9), 3);

  assert.equal(calculatePredictionPoints("0-5", 12), 0);
  assert.equal(calculatePredictionPoints("11+", 1), 0);
});

test("moderateChat blocks abusive English and Hinglish terms locally", async () => {
  const res1 = await moderateChat("You are an idiot!");
  assert.equal(res1.allowed, false);

  const res2 = await moderateChat("what a bsdk delivery");
  assert.equal(res2.allowed, false);
});

test("fallbackMatchAnswer answers strictly from matchStats and refuses unknown questions", () => {
  const noData = "I don't have enough match data to answer that.";
  const matchStats = {
    teamA: "IND",
    teamB: "AUS",
    currentInnings: 1,
    innings1: { runs: 42, wickets: 2, overs: "3.2", runRate: 12.6 },
    innings2: { runs: 0, wickets: 0, overs: "0.0", runRate: 0 },
    batters: {
      "R. Sharma": { runs: 12, balls: 8 },
      "V. Kohli": { runs: 26, balls: 11 },
    },
    bowlers: {
      "M. Starc": { wickets: 2, runsConceded: 18 },
      "P. Cummins": { wickets: 0, runsConceded: 24 },
    },
  };

  assert.match(fallbackMatchAnswer("Who is the top scorer?", matchStats, noData), /V\. Kohli.*26/);
  assert.match(fallbackMatchAnswer("Who is the top bowler?", matchStats, noData), /M\. Starc.*2 wicket/);
  assert.match(fallbackMatchAnswer("What is the run rate?", matchStats, noData), /12\.60/);
  assert.match(fallbackMatchAnswer("How many wickets have fallen?", matchStats, noData), /2 wicket/);
  assert.equal(
    fallbackMatchAnswer("Who won the 1999 World Cup final?", matchStats, noData),
    noData
  );
});

test("buildFallbackInningsSummary produces 3 grounded highlights", () => {
  const summary = buildFallbackInningsSummary(
    1,
    { teamA: "IND", teamB: "AUS" },
    [
      { batsman: "V. Kohli", bowler: "M. Starc", runsOffBat: 6, extras: 0, isLegal: true, isWicket: false },
      { batsman: "V. Kohli", bowler: "M. Starc", runsOffBat: 4, extras: 0, isLegal: true, isWicket: false },
      { batsman: "V. Kohli", bowler: "M. Starc", runsOffBat: 0, extras: 0, isLegal: true, isWicket: true },
    ],
    { runs: 10, wickets: 1, overs: "0.3", runRate: 20 }
  );

  assert.equal(summary.highlights.length, 3);
  assert.match(summary.highlights[0], /10\/1/);
  assert.match(summary.highlights[1], /V\. Kohli/);
  assert.match(summary.highlights[2], /M\. Starc/);
});

test("auth middleware rejects missing bearer token and non-admin roles", async () => {
  const makeRes = () => {
    const res = { statusCode: null, body: null };
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      res.body = data;
      return res;
    };
    return res;
  };

  const res1 = makeRes();
  await isAuthenticated({ headers: {} }, res1, () => {});
  assert.equal(res1.statusCode, 401);

  const res2 = makeRes();
  let nextCalled = false;
  requireAdmin({ user: { role: "fan" } }, res2, () => {
    nextCalled = true;
  });
  assert.equal(res2.statusCode, 403);
  assert.equal(nextCalled, false);

  const res3 = makeRes();
  requireAdmin({ user: { role: "admin" } }, res3, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test("validateProfilePhoto accepts valid image URLs/uploads and rejects unsafe values", () => {
  assert.deepEqual(validateProfilePhoto(""), { valid: true, value: "" });
  assert.deepEqual(validateProfilePhoto("https://example.com/a.jpg"), {
    valid: true,
    value: "https://example.com/a.jpg",
  });
  assert.equal(validateProfilePhoto("data:image/jpeg;base64,/9j/4AAQ==").valid, true);
  assert.equal(validateProfilePhoto("javascript:alert(1)").valid, false);
  assert.equal(validateProfilePhoto("data:image/svg+xml;base64,PHN2Zz4=").valid, false);
});

test("serializeUser includes profilePhoto defaulting to empty string", () => {
  const user = serializeUser({
    _id: "u1",
    name: "Samy",
    email: "samy@test.com",
    role: "fan",
  });
  assert.deepEqual(user, {
    _id: "u1",
    name: "Samy",
    email: "samy@test.com",
    role: "fan",
    profilePhoto: "",
  });
});
