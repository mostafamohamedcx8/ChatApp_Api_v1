let io;

module.exports = {
  init: function (ioInstance) {
    io = ioInstance;
  },
  getIO: function () {
    if (!io) {
      throw new Error("Socket.IO not initialized!");
    }
    return io;
  },
};
