const asyncHandler = require("express-async-handler");
const sharp = require("sharp");
const { uploadMixOfImages } = require("../middleware/uploadimageMiddleware");
const ApiError = require("../utils/apiError");
const ApiFeatures = require("../utils/apiFeatures");
const Conversation = require("../models/conversationModels");
const Message = require("../models/messageModel");
const socketService = require("../socket");
let uuidv4;

(async () => {
  try {
    const { v4 } = await import("uuid");
    uuidv4 = v4;
  } catch (error) {
    console.error("Failed to load uuid library:", error);
  }
})();

exports.UploadImages = uploadMixOfImages([{ name: "image", maxCount: 5 }]);

exports.resizeimage = asyncHandler(async (req, res, next) => {
  if (req.files && req.files.image) {
    req.body.image = [];

    await Promise.all(
      req.files.image.map(async (img, index) => {
        const uuid = uuidv4();
        const ImageName = `message-${uuid}-${Date.now()}-${index}.jpeg`;

        await sharp(img.buffer)
          .toFormat("jpeg")
          .jpeg({ quality: 90 })
          .toFile(`uploads/message/${ImageName}`);

        req.body.image.push(ImageName);
      })
    );
  }

  next();
});

// desc create Conversation
// POST /api/v1/messages/:conversationId
// access Private/protect
exports.sendMessage = asyncHandler(async (req, res, next) => {
  const { text, image } = req.body;
  const userId = req.user._id;
  const conversationId = req.params.id;

  // تأكد إن المستخدم عضو في المحادثة
  const conversation = await Conversation.findById(conversationId);
  if (!conversation || !conversation.members.includes(userId)) {
    return next(new ApiError("You are not part of this conversation.", 403));
  }

  // إنشاء الرسالة
  const message = await Message.create({
    conversationId,
    sender: userId,
    text,
    image,
  });

  // تحديث آخر رسالة في المحادثة
  conversation.lastMessage = {
    text: text || "📷 Image",
    sender: userId,
    createdAt: new Date(),
  };
  await conversation.save();

  const io = socketService.getIO();
  if (io) {
    io.to(conversationId).emit("receiveMessage", {
      _id: message._id,
      conversationId,
      sender: userId,
      text,
      image,
      createdAt: message.createdAt,
    });
  } else {
    console.error("Socket.IO instance not initialized");
  }

  res.status(201).json({ data: message });
});

// desc get All Message for specific conversation
// Get /api/v1/messages/:conversationId
// access Private/protect
exports.getMessages = asyncHandler(async (req, res, next) => {
  const userId = req.user._id;
  const conversationId = req.params.id;

  const conversation = await Conversation.findById(conversationId);
  if (!conversation || !conversation.members.includes(userId)) {
    return next(new ApiError("You are not part of this conversation.", 403));
  }

  const messages = await Message.find({ conversationId })
    .populate("sender", "fullname imageProfile")
    .sort({ createdAt: 1 });

  res.status(200).json({ results: messages.length, data: messages });
});
