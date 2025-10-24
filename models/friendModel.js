const mongoose = require("mongoose");

const friendSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

//  منع تكرار إرسال نفس الطلب بين نفس المستخدمين
friendSchema.index({ sender: 1, receiver: 1 }, { unique: true });

//  (اختياري) منع المستخدم من إرسال طلب لنفسه
friendSchema.pre("save", function (next) {
  if (this.sender.equals(this.receiver)) {
    return next(new Error("You cannot send a friend request to yourself."));
  }
  next();
});

module.exports = mongoose.model("Friend", friendSchema);
