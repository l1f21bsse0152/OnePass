import express from "express";

import { protect } from "../middleware/auth.middleware.js";
import { answerAssistantQuestion } from "../services/assistant.service.js";

const router = express.Router();

router.post("/query", protect, (req, res) => {
  const question = typeof req.body?.question === "string"
    ? req.body.question.trim()
    : "";

  if (!question) {
    return res.status(400).json({
      success: false,
      message: "Please enter a question."
    });
  }

  if (question.length > 500) {
    return res.status(400).json({
      success: false,
      message: "Keep your question under 500 characters."
    });
  }

  return res.status(200).json({
    success: true,
    data: answerAssistantQuestion(question, req.user)
  });
});

export default router;
