const express = require("express");
const authService = require("../services/authService");

const {
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
  getPendingFriendRequests,
  getFriendsList,
} = require("../services/friendService");

const router = express.Router();

router.use(authService.protect);
router.post("/:id", sendFriendRequest);
router.get("/myfriends", getFriendsList);
router.put("/accept/:id", acceptFriendRequest);
router.delete("/reject/:id", rejectFriendRequest);
router.delete("/cancel/:id", cancelFriendRequest);
router.get("/requests", getPendingFriendRequests);
module.exports = router;
