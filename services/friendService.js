const Friend = require("../models/friendModel");
const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/apiError");
const ApiFeatures = require("../utils/apiFeatures");
const Conversation = require("../models/conversationModels");

// desc send Request
// route get /api/v1/friend/:receiverId
// access Private/protect
exports.sendFriendRequest = asyncHandler(async (req, res, next) => {
  const senderId = req.user._id; // جاي من middleware بتاع auth
  const receiverId = req.params.id;

  // منع ارسال طلب لنفسك
  if (senderId.toString() === receiverId) {
    return next(
      new ApiError("You cannot send a friend request to yourself.", 400)
    );
  }

  // التأكد هل الطلب اتبعت قبل كده
  const existingRequest = await Friend.findOne({
    sender: senderId,
    receiver: receiverId,
  });

  if (existingRequest) {
    return next(new ApiError("Friend request already sent.", 400));
  }

  // إنشاء طلب صداقة
  const friendRequest = await Friend.create({
    sender: senderId,
    receiver: receiverId,
  });

  res.status(201).json({
    message: "Friend request sent successfully",
    data: friendRequest,
  });
});

// desc   Accept friend request
// route  PUT /api/v1/friend/accept/:id
// access Private/protect
exports.acceptFriendRequest = asyncHandler(async (req, res, next) => {
  const userId = req.user._id; // الشخص اللي بيوافق على الطلب
  const requestId = req.params.id; // id بتاع طلب الصداقة

  // 1️⃣ نلاقي الطلب
  const friendRequest = await Friend.findOne({
    _id: requestId,
    receiver: userId,
    status: "pending",
  });

  // 2️⃣ تحقق من وجود الطلب وصحته
  if (!friendRequest) {
    return next(
      new ApiError("Friend request not found or already handled.", 404)
    );
  }

  // 3️⃣ نحدث حالة الطلب لـ accepted
  friendRequest.status = "accepted";
  await friendRequest.save();

  // 4️⃣ إنشاء محادثة جديدة بين المستخدمين (لو مش موجودة)
  const senderId = friendRequest.sender; // اللي بعت الطلب
  const receiverId = friendRequest.receiver; // اللي وافق

  // رتب الـ members عشان نضمن إن الترتيب ميأثرش
  const sortedMembers = [senderId, receiverId].sort(); // ترتيب الأيديهات أبجدياً

  // تحقق إذا كانت المحادثة موجودة بالفعل
  let conversation = await Conversation.findOne({
    members: { $all: sortedMembers },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      members: sortedMembers,
    });
  }

  // 5️⃣ نرجع الرد
  res.status(200).json({
    message: "Friend request accepted successfully and conversation created.",
    data: {
      friendRequest,
      conversation,
    },
  });
});

// desc   Reject friend request (delete it)
// route  DELETE /api/v1/friend/reject/:id
// access Private/protect
exports.rejectFriendRequest = asyncHandler(async (req, res, next) => {
  const userId = req.user._id; // الشخص اللي هيرفض الطلب
  const requestId = req.params.id; // ID بتاع طلب الصداقة

  // 1- نلاقي الطلب
  const friendRequest = await Friend.findOne({
    _id: requestId,
    receiver: userId,
    status: "pending",
  });

  // 2- لو الطلب مش موجود أو مش ليك
  if (!friendRequest) {
    return next(
      new ApiError("Friend request not found or already handled.", 404)
    );
  }

  // 3- نحذفه نهائي
  await Friend.deleteOne({ _id: requestId });

  // 4- نرجع رد
  res.status(200).json({
    message: "Friend request rejected and removed successfully",
  });
});

// desc   Cancel friend request (sender can cancel his request)
// route  DELETE /api/v1/friend/cancel/:id
// access Private/protect
exports.cancelFriendRequest = asyncHandler(async (req, res, next) => {
  const userId = req.user._id; // اللي هيعمل cancel
  const requestId = req.params.id; // ID بتاع طلب الصداقة

  // 1- هل الطلب موجود وانا اللي باعتُه ولسه pending؟
  const friendRequest = await Friend.findOne({
    _id: requestId,
    sender: userId,
    status: "pending",
  });

  if (!friendRequest) {
    return next(
      new ApiError("Friend request not found or already handled.", 404)
    );
  }

  // 2- حذف الطلب
  await Friend.deleteOne({ _id: requestId });

  // 3- Response
  res.status(200).json({
    message: "Friend request has been canceled successfully",
  });
});

// desc   Get all pending friend requests for logged user
// route  GET /api/v1/friend/requests
// access Private/protect
exports.getPendingFriendRequests = asyncHandler(async (req, res, next) => {
  const userId = req.user._id;

  // حساب عدد الطلبات
  const countDocuments = await Friend.countDocuments({
    receiver: userId,
    status: "pending",
  });

  // بناء الـ query الأساسية
  const baseQuery = Friend.find({
    receiver: userId,
    status: "pending",
  })
    .populate("sender", "fullname imageProfile")
    .sort({ createdAt: -1 });

  // تطبيق ApiFeatures
  const apiFeatures = new ApiFeatures(baseQuery, req.query)
    .filter()
    .paginate(countDocuments)
    .sort()
    .Limitfields()
    .search();

  const { paginationresults, mongooseQuery } = apiFeatures;

  // تنفيذ الـ query بعد تطبيق الفلاتر
  const requests = await mongooseQuery;

  // إرسال الرد
  res.status(200).json({
    results: requests.length,
    paginationresults,
    data: requests,
  });
});

// desc   Get friends list for logged user
// route  GET /api/v1/friend
// access Private/protect

exports.getFriendsList = asyncHandler(async (req, res, next) => {
  const userId = req.user._id;
  // بناء الـ filter الأساسي
  const baseFilter = {
    status: "accepted",
    $or: [{ sender: userId }, { receiver: userId }],
  };

  const countDocuments = await Friend.countDocuments(baseFilter);

  // بناء الـ query
  const baseQuery = Friend.find(baseFilter)
    .populate("sender", "fullname imageProfile")
    .populate("receiver", "fullname imageProfile")
    .sort({ createdAt: -1 });

  // تطبيق ApiFeatures
  const apiFeatures = new ApiFeatures(baseQuery, req.query)
    .filter()
    .paginate(countDocuments)
    .sort()
    .Limitfields()
    .search();

  const { paginationresults, mongooseQuery } = apiFeatures;

  // تنفيذ الـ query
  const friendships = await mongooseQuery;

  // ✅ استخراج فقط بيانات الشخص التاني (اللي مش المستخدم الحالي)
  const friendsList = friendships.map((f) => {
    if (f.sender._id.toString() === userId.toString()) {
      return f.receiver;
    } else {
      return f.sender;
    }
  });

  // إرسال الرد
  res.status(200).json({
    results: friendsList.length,
    paginationresults,
    data: friendsList,
  });
});
