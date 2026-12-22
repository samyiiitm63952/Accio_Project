import { GoogleGenAI } from "@google/genai";

const BLOCKED_WORDS = ["fuck", "shit", "bitch", "asshole", "bastard", "idiot", "mc", "bc"];

const getAI = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};

export const moderateChat = async (text) => {
  const lower = String(text || "").toLowerCase();
  if (BLOCKED_WORDS.some((word) => new RegExp(`\\b${word}\\b`, "i").test(lower))) {
    return { allowed: false, reason: "Abusive language detected" };
  }

  try {
    const ai = getAI();
    if (!ai) return { allowed: true };

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Is this cricket fan chat message abusive, hateful, threatening, or toxic? Reply strictly with YES or NO.\nMessage: "${text}"`,
      config: { temperature: 0 },
    });

    const verdict = (response.text || "").trim().toUpperCase();
    if (verdict.startsWith("YES")) {
      return { allowed: false, reason: "Message flagged by AI moderation" };
    }
    return { allowed: true };
  } catch (error) {
    console.error("[gemini] moderation fallback:", error.message);
    return { allowed: true };
  }
};
