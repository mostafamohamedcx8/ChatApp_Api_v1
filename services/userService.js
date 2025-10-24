const asyncHandler = require("express-async-handler");
const sharp = require("sharp");
const bcrypt = require("bcrypt");
const createtoken = require("../utils/createtoken");
const { uploadSingleImage } = require("../middleware/uploadimageMiddleware");
const User = require("../models/userModel");
const ApiError = require("../utils/apiError");
const ApiFeatures = require("../utils/apiFeatures");

const uuidv4 = async () => {
  const { v4 } = await import("uuid");
  return v4();
};

// upload single image
exports.UploadUserImage = uploadSingleImage("imageProfile");

exports.resizeimage = asyncHandler(async (req, res, next) => {
  const filename = `user-${await uuidv4()}-${Date.now()}.jpeg`;
  if (req.file) {
    await sharp(req.file.buffer)
      .resize(600, 600)
      .toFormat("jpeg")
      .jpeg({ quality: 90 })
      .toFile(`uploads/profile/${filename}`);

    req.body.imageProfile = filename;
  }

  next();
});

// @desc    Update logged user data (without password, role)
// @route   PUT /api/v1/users/updateMe
// @access  Private/Protect
exports.UpdateLoggedUserData = asyncHandler(async (req, res, next) => {
  const updateduser = await User.findByIdAndUpdate(
    req.user._id,
    {
      fullname: req.body.name,
      email: req.body.email,
      imageProfile: req.body.imageProfile,
    },
    { new: true }
  );
  res.status(200).json({ data: updateduser });
});

// desc get list of Users
// route get /api/v1/Users
// access Private/protect
exports.getUsers = asyncHandler(async (req, res) => {
  // Build query
  const countDocuments = await User.countDocuments();
  const apifeatures = new ApiFeatures(
    User.find().select("fullname imageProfile"),
    req.query
  )
    .filter()
    .paginate(countDocuments)
    .sort()
    .Limitfields()
    .search();
  // excute query
  const { paginationresults, mongooseQuery } = apifeatures;
  const Documents = await mongooseQuery;
  res
    .status(200)
    .json({ results: Documents.length, paginationresults, data: Documents });
});
