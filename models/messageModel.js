const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      trim: true,
    },
    image: [
      String, // URL of uploaded image
    ],
  },
  { timestamps: true }
);

const setImageURL = (doc) => {
  if (doc.image) {
    const imageList = [];
    doc.image.forEach((image) => {
      const imageUrl = `${process.env.BASE_URL}/message/${image}`;
      imageList.push(imageUrl);
    });
    doc.image = imageList;
  }
};

// findOne, findAll, Update
messageSchema.post("init", (doc) => {
  setImageURL(doc);
});

// create
messageSchema.post("save", (doc) => {
  setImageURL(doc);
});

module.exports = mongoose.model("Message", messageSchema);
