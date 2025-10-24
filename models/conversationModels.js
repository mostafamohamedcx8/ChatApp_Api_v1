const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // آخر رسالة في المحادثة (ممكن تستخدمها في عرض الشات)
    lastMessage: {
      text: { type: String, default: "" },
      sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      createdAt: { type: Date },
    },
  },
  { timestamps: true }
);

//  التحقق من أن المحادثة تحتوي على عضوين على الأقل
conversationSchema.pre("save", function (next) {
  if (this.members.length < 2) {
    return next(new Error("A conversation must have at least two members."));
  }
  next();
});

module.exports = mongoose.model("Conversation", conversationSchema);
