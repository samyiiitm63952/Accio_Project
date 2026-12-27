import { moderateChat } from "../utils/gemini.js";
import { ChatMessage } from "../models/chat.model.js";
import { User } from "../models/user.model.js";
import { broadcastToMatch } from "../ws/hub.js";

export const postChat = async (req, res) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res.status(400).json({
        message: "Empty message received",
        success: false,
      });
    }
    if (text.length > 300) {
      return res.status(400).json({
        message: "Message cannot exceed 300 characters",
        success: false,
      });
    }
    const modallow = await moderateChat(text);
    if (!modallow.allowed) {
      return res.status(422).json({
        message: modallow.reason,
        success: false,
      });
    }
    const chat = await ChatMessage.create({
      matchId: req.params.id,
      userId: req.id,
      userName: req.user.name,
      userAvatar: req.user.profilePhoto || "",
      text,
    });
    broadcastToMatch(req.params.id, { type: "chat", chat });
    return res.status(201).json({ chat, success: true });
  } catch (err) {
    return res.status(500).json({
      message: "Server error",
      success: false,
    });
  }
};

export const getChatMessages = async (req, res) => {
  try {
    const rawMessages = await ChatMessage.find({ matchId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const ordered = rawMessages.reverse();
    const userIds = [
      ...new Set(ordered.map((m) => m.userId?.toString()).filter(Boolean)),
    ];

    const userMap = new Map();
    if (userIds.length > 0) {
      const users = await User.find({ _id: { $in: userIds } })
        .select("name profilePhoto")
        .lean();
      for (const u of users) {
        userMap.set(u._id.toString(), u);
      }
    }

    const messages = ordered.map((m) => {
      const u = m.userId ? userMap.get(m.userId.toString()) : null;
      return {
        ...m,
        userName: u?.name || m.userName,
        userAvatar: u?.profilePhoto ?? m.userAvatar ?? "",
      };
    });

    return res.status(200).json({
      messages,
      success: true,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Server error",
      success: false,
    });
  }
};