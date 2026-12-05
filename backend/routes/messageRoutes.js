import express from "express";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import Message from "../models/Message.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

const MAX_NAME_LENGTH = 60;
const MAX_MESSAGE_LENGTH = 10000;

// Limits only the public "send a wish" route, not Robin's dashboard
const sendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages sent. Please try again in a few minutes.",
  },
});

// GET: Retrieve birthday messages
router.get("/", protect, async (req, res) => {
  try {
    const messages = await Message.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .select("name message createdAt archived"); // archived added

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    console.error("Fetch error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve birthday messages.",
    });
  }
});

// POST: Submit a birthday message
router.post("/", sendLimiter, async (req, res) => {
  try {
    const { name, message } = req.body;

    if (
      typeof name !== "string" ||
      typeof message !== "string" ||
      !name.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name and message are required.",
      });
    }

    if (
      name.trim().length > MAX_NAME_LENGTH ||
      message.trim().length > MAX_MESSAGE_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message: "Your name or message is too long.",
      });
    }

    const newMessage = await Message.create({
      name: name.trim(),
      message: message.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Birthday message submitted successfully!",
      data: newMessage,
    });
  } catch (error) {
    console.error("Submission error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your birthday wish.",
    });
  }
});

// PATCH: Archive or restore a message (Robin only)
router.patch("/:id/archive", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { archived } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message id.",
      });
    }

    if (typeof archived !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "archived must be true or false.",
      });
    }

    const updated = await Message.findByIdAndUpdate(
      id,
      { archived },
      { new: true },
    ).select("name message createdAt archived");

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Message not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    console.error("Archive error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update this message.",
    });
  }
});

export default router;