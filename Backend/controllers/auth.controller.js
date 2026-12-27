import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { ChatMessage } from "../models/chat.model.js";

const MAX_PHOTO_DATA_LEN = 250_000;
const BASE64_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export const serializeUser = (doc) => ({
  _id: doc._id,
  name: doc.name,
  email: doc.email,
  role: doc.role,
  profilePhoto: doc.profilePhoto || "",
});

export const validateProfilePhoto = (value) => {
  if (typeof value !== "string") {
    return { valid: false, message: "Profile photo must be a string" };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: true, value: "" };
  }
  if (BASE64_IMAGE_RE.test(trimmed)) {
    if (trimmed.length > MAX_PHOTO_DATA_LEN) {
      return { valid: false, message: "Profile photo exceeds size limit" };
    }
    return { valid: true, value: trimmed };
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && trimmed.length <= 512) {
    return { valid: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol === "https:" || parsed.protocol === "http:") && trimmed.length <= 2048) {
      return { valid: true, value: trimmed };
    }
  } catch {
    // invalid URL
  }
  return {
    valid: false,
    message: "Profile photo must be a valid image URL or JPEG/PNG/WebP upload",
  };
};

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Missing required fields",
        success: false,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        message: "User already exists with this email",
        success: false,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "fan",
    });

    const token = jwt.sign(
      { id: newUser._id.toString(), role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const user = serializeUser(newUser);

    return res.status(201).json({
      message: `Account created successfully for ${user.name}`,
      token,
      user,
      success: true,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Server error during signup",
      success: false,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: "Missing required fields",
        success: false,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const foundUser = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!foundUser) {
      return res.status(401).json({
        message: "Incorrect email or password",
        success: false,
      });
    }

    const isMatch = await bcrypt.compare(password, foundUser.password);
    if (!isMatch) {
      return res.status(401).json({
        message: "Incorrect email or password",
        success: false,
      });
    }

    const token = jwt.sign(
      { id: foundUser._id.toString(), role: foundUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const user = serializeUser(foundUser);

    return res.status(200).json({
      message: `Welcome back ${user.name}`,
      token,
      user,
      success: true,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Server error login failed",
      success: false,
    });
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    user: serializeUser(req.user),
    success: true,
  });
};

export const updateProfile = async (req, res) => {
  try {
    const updates = {};

    if (req.body?.name !== undefined) {
      const trimmedName = typeof req.body.name === "string" ? req.body.name.trim() : "";
      if (!trimmedName || trimmedName.length > 60) {
        return res.status(400).json({
          message: "Name must be between 1 and 60 characters",
          success: false,
        });
      }
      updates.name = trimmedName;
    }

    if (req.body?.profilePhoto !== undefined) {
      const check = validateProfilePhoto(req.body.profilePhoto);
      if (!check.valid) {
        return res.status(400).json({
          message: check.message,
          success: false,
        });
      }
      updates.profilePhoto = check.value;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid profile fields provided",
        success: false,
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.id,
      { $set: updates },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    const chatSync = {};
    if (updates.name !== undefined) chatSync.userName = updatedUser.name;
    if (updates.profilePhoto !== undefined) chatSync.userAvatar = updatedUser.profilePhoto;
    if (Object.keys(chatSync).length > 0) {
      await ChatMessage.updateMany({ userId: updatedUser._id }, { $set: chatSync });
    }

    return res.status(200).json({
      message: "Profile updated",
      user: serializeUser(updatedUser),
      success: true,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Failed to update profile",
      success: false,
    });
  }
};