import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const BLOCKED_WORDS = [
  "fuck",
  "shit",
  "idiot",
  "mc",
  "bc",
  "bsdk",
  "chutiya",
  "madarchod",
  "bhenchod",
  "gandu",
  "harami",
  "kamina",
  "saala",
];

const getAI = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};

export const moderateChat = async (text) => {
  const words = String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (BLOCKED_WORDS.some((word) => words.includes(word))) {
    return { allowed: false, reason: "Abusive language detected" };
  }

  try {
    const ai = getAI();
    if (!ai) return { allowed: true };

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        "You are a cricket chat moderator. Reply strictly with YES if the message (in English or Hindi/Hinglish) is abusive, hateful, threatening, or toxic. Otherwise reply NO.",
      input: `Message: "${text}"`,
      generation_config: {
        temperature: 0,
        max_output_tokens: 16,
      },
    });

    const verdict = (interaction.output_text || "").trim().toUpperCase();
    if (verdict.startsWith("YES")) {
      return { allowed: false, reason: "Message flagged by AI moderation" };
    }
    return { allowed: true };
  } catch (error) {
    console.error("[gemini] moderation fallback:", error.message);
    return { allowed: true };
  }
};

export const generateBallCommentary = async (ball, scoreboard) => {
  const totalRuns = (ball.runsOffBat ?? 0) + (ball.extras ?? 0);
  const simpleFallback = `${ball.batsman} faces ${ball.bowler}: ${totalRuns} run(s)${
    ball.isWicket ? " and WICKET!" : "."
  }`;

  try {
    const ai = getAI();
    if (!ai) return simpleFallback;

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        "Write 1 short exciting cricket commentary line (max 18 words) using ONLY the provided numbers and names.",
      input: JSON.stringify({ ball, scoreboard }),
      generation_config: { temperature: 0.3, max_output_tokens: 60 },
    });

    return interaction.output_text?.trim() || simpleFallback;
  } catch (error) {
    console.error("[gemini] commentary fallback:", error.message);
    return simpleFallback;
  }
};

export const fallbackMatchAnswer = (question, matchStats, noDataMsg) => {
  const q = String(question || "").toLowerCase();
  const activeScore =
    matchStats?.currentInnings === 2 ? matchStats?.innings2 : matchStats?.innings1;
  const activeTeam =
    matchStats?.currentInnings === 2 ? matchStats?.teamB : matchStats?.teamA;

  if (q.includes("top scorer") || q.includes("most runs") || q.includes("highest scorer")) {
    const entries = Object.entries(matchStats?.batters || {});
    if (entries.length === 0) return noDataMsg;
    entries.sort((a, b) => b[1].runs - a[1].runs);
    const [name, stat] = entries[0];
    return `${name} is the top scorer with ${stat.runs} run(s) off ${stat.balls} ball(s).`;
  }

  if (q.includes("top bowler") || q.includes("most wickets") || q.includes("best bowler")) {
    const entries = Object.entries(matchStats?.bowlers || {});
    if (entries.length === 0) return noDataMsg;
    entries.sort((a, b) =>
      b[1].wickets !== a[1].wickets
        ? b[1].wickets - a[1].wickets
        : a[1].runsConceded - b[1].runsConceded
    );
    const [name, stat] = entries[0];
    return `${name} leads the bowling with ${stat.wickets} wicket(s) for ${stat.runsConceded} run(s).`;
  }

  if (q.includes("run rate") || q.includes("crr")) {
    if (!activeScore) return noDataMsg;
    return `${activeTeam}'s current run rate is ${Number(activeScore.runRate ?? 0).toFixed(2)} (${activeScore.runs}/${activeScore.wickets} in ${activeScore.overs} overs).`;
  }

  if (q.includes("wicket")) {
    if (!activeScore) return noDataMsg;
    return `${activeScore.wickets} wicket(s) have fallen in the current innings (${activeTeam}: ${activeScore.runs}/${activeScore.wickets} in ${activeScore.overs} overs).`;
  }

  if (q.includes("score") && (q.includes("current") || q.includes("match") || q.includes("now"))) {
    if (!activeScore) return noDataMsg;
    return `${activeTeam} is ${activeScore.runs}/${activeScore.wickets} in ${activeScore.overs} overs (RR ${Number(activeScore.runRate ?? 0).toFixed(2)}).`;
  }

  return noDataMsg;
};

export const answerMatchQuestion = async (question, matchStats, previousInteractionId = null) => {
  const noDataMsg = "I don't have enough match data to answer that.";

  try {
    const ai = getAI();
    if (!ai) {
      return {
        answer: fallbackMatchAnswer(question, matchStats, noDataMsg),
        interactionId: null,
      };
    }

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
      system_instruction: `Answer ONLY from the provided matchStats JSON. Never invent numbers. If not in the data, reply: "${noDataMsg}"`,
      input: JSON.stringify({ question, matchStats }),
      generation_config: { temperature: 0.1, max_output_tokens: 150 },
    });

    return {
      answer: interaction.output_text?.trim() || noDataMsg,
      interactionId: interaction.id || null,
    };
  } catch (error) {
    console.error("[gemini] ask fallback:", error.message);
    return {
      answer: fallbackMatchAnswer(question, matchStats, noDataMsg),
      interactionId: null,
    };
  }
};

export const buildFallbackInningsSummary = (innings, match, inningsBalls, scoreboard) => {
  const battingTeam = innings === 1 ? match?.teamA || "IND" : match?.teamB || "AUS";
  const batters = {};
  const bowlers = {};
  let fours = 0;
  let sixes = 0;

  for (const b of inningsBalls || []) {
    if (b.isLegal && b.runsOffBat === 4) fours += 1;
    if (b.isLegal && b.runsOffBat === 6) sixes += 1;

    if (!batters[b.batsman]) batters[b.batsman] = { runs: 0, balls: 0 };
    batters[b.batsman].runs += b.runsOffBat ?? 0;
    if (b.isLegal) batters[b.batsman].balls += 1;

    if (!bowlers[b.bowler]) bowlers[b.bowler] = { wickets: 0, runsConceded: 0 };
    bowlers[b.bowler].runsConceded += (b.runsOffBat ?? 0) + (b.extras ?? 0);
    if (b.isWicket) bowlers[b.bowler].wickets += 1;
  }

  const topBatter = Object.entries(batters).sort((a, b) => b[1].runs - a[1].runs)[0];
  const topBowler = Object.entries(bowlers).sort((a, b) =>
    b[1].wickets !== a[1].wickets
      ? b[1].wickets - a[1].wickets
      : a[1].runsConceded - b[1].runsConceded
  )[0];

  const highlights = [
    `${battingTeam} finished Innings ${innings} at ${scoreboard.runs}/${scoreboard.wickets} in ${scoreboard.overs} overs (RR ${Number(scoreboard.runRate ?? 0).toFixed(2)}).`,
    topBatter
      ? `${topBatter[0]} led the batting with ${topBatter[1].runs} run(s) off ${topBatter[1].balls} ball(s).`
      : `Boundary count reached ${fours} four(s) and ${sixes} six(es).`,
    topBowler
      ? `${topBowler[0]} topped the bowling with ${topBowler[1].wickets} wicket(s) for ${topBowler[1].runsConceded} run(s).`
      : `Total of ${fours} four(s) and ${sixes} six(es) were struck in the innings.`,
  ];

  return {
    innings,
    battingTeam,
    title: `${battingTeam} Innings ${innings} Summary`,
    score: `${scoreboard.runs}/${scoreboard.wickets} (${scoreboard.overs} ov)`,
    highlights,
    stats: {
      scoreboard,
      fours,
      sixes,
      topBatter: topBatter ? { name: topBatter[0], ...topBatter[1] } : null,
      topBowler: topBowler ? { name: topBowler[0], ...topBowler[1] } : null,
    },
    generatedAt: new Date().toISOString(),
  };
};

export const generateInningsSummary = async (innings, match, inningsBalls, scoreboard) => {
  const baseSummary = buildFallbackInningsSummary(innings, match, inningsBalls, scoreboard);

  try {
    const ai = getAI();
    if (!ai) {
      return {
        innings: baseSummary.innings,
        battingTeam: baseSummary.battingTeam,
        title: baseSummary.title,
        score: baseSummary.score,
        highlights: baseSummary.highlights,
        generatedAt: baseSummary.generatedAt,
      };
    }

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        'Return strictly a JSON array of exactly 3 concise cricket innings highlight strings (max 16 words each) using ONLY the provided JSON stats. Never invent numbers or names.',
      input: JSON.stringify({
        innings: baseSummary.innings,
        battingTeam: baseSummary.battingTeam,
        stats: baseSummary.stats,
      }),
      generation_config: { temperature: 0.2, max_output_tokens: 180 },
    });

    const raw = (interaction.output_text || "").trim();
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    if (
      Array.isArray(parsed) &&
      parsed.length >= 3 &&
      parsed.slice(0, 3).every((line) => typeof line === "string" && line.trim().length > 0)
    ) {
      return {
        innings: baseSummary.innings,
        battingTeam: baseSummary.battingTeam,
        title: baseSummary.title,
        score: baseSummary.score,
        highlights: parsed.slice(0, 3).map((s) => s.trim()),
        generatedAt: baseSummary.generatedAt,
      };
    }
  } catch (error) {
    console.error("[gemini] summary fallback:", error.message);
  }

  return {
    innings: baseSummary.innings,
    battingTeam: baseSummary.battingTeam,
    title: baseSummary.title,
    score: baseSummary.score,
    highlights: baseSummary.highlights,
    generatedAt: baseSummary.generatedAt,
  };
};
