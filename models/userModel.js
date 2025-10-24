const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    fullname: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [3, "Full name must be at least 3 characters"],
      maxlength: [100, "Full name too long"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please fill a valid email address",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },
    imageProfile: {
      type: String, // store URL or path
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  // Hashing user password
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

const setImageURLs = (doc) => {
  if (
    doc.imageProfile &&
    !doc.imageProfile.startsWith("http://") &&
    !doc.imageProfile.startsWith("https://")
  ) {
    doc.imageProfile = `${process.env.BASE_URL}/profile/${doc.imageProfile}`;
  }
};

// findOne, findAll, Update
userSchema.post("init", setImageURLs);

const User = mongoose.model("User", userSchema);
module.exports = User;
