const express = require("express");
const authService = require("../services/authService");

const {
  UploadUserImage,
  resizeimage,
  UpdateLoggedUserData,
  getUsers,
} = require("../services/userService");

const router = express.Router();

router.use(authService.protect);
router.put("/updatemydata", UploadUserImage, resizeimage, UpdateLoggedUserData);
router.get("/", getUsers);

module.exports = router;
