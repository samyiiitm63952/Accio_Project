import { GoogleGenAI } from "@google/genai";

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
  const words = String(text || "").toLowerCase().split(/\s+/);
  if (BLOCKED_WORDS.some((word) => words.includes(word))) {
    return { allowed: false, reason: "Abusive language detected" };
  }

  try {
    const ai = getAI();
    if (!ai) return { allowed: true };

    const interaction = await ai.interactions.create({
      model: "gemini-2.5-flash",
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
  const simpleFallback = `${ball.batsman} faces ${ball.bowler}: ${ball.runsOffBat + ball.extras} run(s)${ball.isWicket ? " and WICKET!" : "."}`;

  try {
    const ai = getAI();
    if (!ai) return simpleFallback;

    const interaction = await ai.interactions.create({
      model: "gemini-2.5-flash",
      system_instruction:
        "Write 1 short exciting cricket commentary line (max 18 words) using ONLY the provided numbers and names.",
      input: JSON.stringify({ ball, scoreboard }),
      generation_config: { temperature: 0.3, max_output_tokens: 60 },
    });

    return interaction.output_text?.trim() || simpleFallback;
  } catch {
    return simpleFallback;
  }
};

const fallbackMatchAnswer = (question, matchStats, noDataMsg) => {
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
      model: "gemini-2.5-flash",
      ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
      system_instruction:
        `Answer ONLY from the provided matchStats JSON. Never invent numbers. If not in the data, reply: "${noDataMsg}"`,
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
