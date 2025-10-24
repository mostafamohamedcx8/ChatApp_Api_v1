const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
dotenv.config({ path: "config.env" });
const morgan = require("morgan");
const path = require("path");
const cors = require("cors");
const ApiError = require("./utils/apiError");
const GlobalError = require("./middleware/errorMiddleware");
const dbconnection = require("./config/database.js");
const authRoute = require("./routes/authRoutes.js");
const userRoute = require("./routes/userRoutes.js");
const friendRoute = require("./routes/friendRoutes.js");
const conversationRoute = require("./routes/conversationRoutes.js");
const messageRoute = require("./routes/messageRoutes.js");

const app = express();
dbconnection();
app.use(cors());

if (process.env.NODE_ENV == "development") {
  app.use(morgan("dev"));
  console.log(`mode: ${process.env.NODE_ENV}`);
}
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "uploads")));

app.use("/api/v1/conversation", conversationRoute);
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/user", userRoute);
app.use("/api/v1/friend", friendRoute);
app.use("/api/v1/message", messageRoute);
app.use((req, res, next) => {
  next(new ApiError(`Can't find this route: ${req.originalUrl}`, 404));
});

//Global error handling middleware
app.use(GlobalError);

const PORT = process.env.PORT;

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "*", // أو لينك الفرونت
    methods: ["GET", "POST"],
  },
});

const socketService = require("./socket.js");
socketService.init(io);

io.on("connection", (socket) => {
  console.log("🟢 User connected:", socket.id);

  socket.on("joinConversation", (conversationId) => {
    socket.join(conversationId);
    console.log(`👥 User ${socket.id} joined conversation ${conversationId}`);
  });

  socket.on("leaveAllRooms", () => {
    const rooms = Array.from(socket.rooms);
    rooms.forEach((room) => {
      if (room !== socket.id) {
        socket.leave(room);
        console.log(`👥 User ${socket.id} left room ${room}`);
      }
    });
  });

  socket.on("leaveConversation", (conversationId) => {
    socket.leave(conversationId);
    console.log(`👥 User ${socket.id} left conversation ${conversationId}`);
  });

  socket.on("disconnect", () => {
    console.log("🔴 User disconnected:", socket.id);
  });
});

httpServer.listen(PORT, (error) => {
  if (!error)
    console.log(
      "Server is Successfully Running, and App is listening on port " + PORT
    );
  else console.log("Error occurred, server can't start", error);
});

// Handel rejection error outside exprees
process.on("unhandledRejection", (err) => {
  console.error(`UnhandledRejection Error: ${err.name} | ${err.message}`);
  httpServer.close(() => {
    console.error(`Shutting down....`);
    process.exit(1);
  });
});
