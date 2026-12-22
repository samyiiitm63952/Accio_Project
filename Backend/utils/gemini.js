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

export const answerMatchQuestion = async (question, matchStats, previousInteractionId = null) => {
  const noDataMsg = "I don't have enough match data to answer that.";

  try {
    const ai = getAI();
    if (!ai) return { answer: noDataMsg, interactionId: null };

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
  } catch {
    return { answer: noDataMsg, interactionId: null };
  }
};
