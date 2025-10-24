const express = require("express");
const authService = require("../services/authService");

const {
  createConversation,
  getUserConversations,
  getConversationBetweenUsers,
} = require("../services/conversationService");

const router = express.Router();

router.use(authService.protect);
router.post("/:id", createConversation);
router.get("/", getUserConversations);
router.get("/:id", getConversationBetweenUsers);

module.exports = router;
