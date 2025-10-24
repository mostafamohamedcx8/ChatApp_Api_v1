const express = require("express");
const authService = require("../services/authService");

const {
  UploadImages,
  resizeimage,
  sendMessage,
  getMessages,
} = require("../services/messageService");

const router = express.Router();

router.use(authService.protect);
router
  .route("/:id")
  .post(UploadImages, resizeimage, sendMessage)
  .get(getMessages);

module.exports = router;
