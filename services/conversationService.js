const Friend = require("../models/friendModel");
const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/apiError");
const ApiFeatures = require("../utils/apiFeatures");
const Conversation = require("../models/conversationModels");

// desc create Conversation
// POST /api/v1/conversations/:friendId
// access Private/protect

exports.createConversation = asyncHandler(async (req, res, next) => {
  const userId = req.user._id;
  const friendId = req.params.id;

  // تأكد إنهم أصدقاء (status = accepted)
  const isFriend = await Friend.findOne({
    $or: [
      { sender: userId, receiver: friendId, status: "accepted" },
      { sender: friendId, receiver: userId, status: "accepted" },
    ],
  });

  if (!isFriend) {
    return next(
      new ApiError("You can only start a chat with your friends.", 403)
    );
  }

  //  تأكد إن المحادثة مش موجودة مسبقًا
  let conversation = await Conversation.findOne({
    members: { $all: [userId, friendId] },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      members: [userId, friendId],
    });
  }

  res.status(201).json({ data: conversation });
});

// desc create Conversation
// GET /api/v1/conversations
// access Private/protect
exports.getUserConversations = asyncHandler(async (req, res, next) => {
  const userId = req.user._id;

  const conversations = await Conversation.find({
    members: { $in: [userId] },
  })
    .populate("members", "fullname imageProfile")
    .sort({ updatedAt: -1 });

  res.status(200).json({ results: conversations.length, data: conversations });
});

// desc    Get conversation between logged-in user and a specific friend
// route   GET /api/v1/conversations/:friendId
// access  Private/protect
exports.getConversationBetweenUsers = asyncHandler(async (req, res, next) => {
  const userId = req.user._id; // ID المستخدم من التوكن
  const friendId = req.params.id; // ID الصديق من الـ URL

  // 1️⃣ ابحث عن المحادثة اللي بتضم الاتنين دول
  const conversation = await Conversation.findOne({
    members: { $all: [userId, friendId] },
  })
    .populate("members", "fullname imageProfile")
    .populate("lastMessage.sender", "fullname imageProfile");

  // 2️⃣ لو مفيش محادثة بين الاتنين
  if (!conversation) {
    return next(
      new ApiError("No conversation found between these users.", 404)
    );
  }

  // 3️⃣ رجّع المحادثة
  res.status(200).json({
    message: "Conversation retrieved successfully.",
    data: conversation,
  });
});
