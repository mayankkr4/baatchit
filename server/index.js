require("dotenv").config({
  path: __dirname + "/.env"
});
console.log("MONGO_URI loaded:", !!process.env.MONGO_URI);
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const chatRoutes = require("./routes/chatRoutes");
const roomRoutes = require("./routes/roomRoutes");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Room = require("./models/room");

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);

const PORT = process.env.PORT || 3000;
// ======================================================
// SERVE FRONTEND
// ======================================================

app.use(express.static(path.join(__dirname, "../client")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../client/index.html"));
});

// ======================================================
// MIDDLEWARE
// ======================================================

app.use(helmet());

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: "Too many requests. Please try again after 15 minutes."
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use(limiter);

// ======================================================
// API ROUTES
// ======================================================

app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/rooms", roomRoutes);

// ======================================================
// SOCKET.IO
// ======================================================

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});


// ======================================================
// IN MEMORY DATA
// ======================================================

const messages = [];
const users = {};

// ======================================================
// SOCKET CONNECTION
// ======================================================
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  // ====================================================
  // JOIN ROOM
  // ====================================================

  socket.on("join", async ({ username, accessCode, silent = false }) => {
    try {
        if (!accessCode) {
            socket.emit("join-error", {
                message: "Room code is required"
            });
            return;
        }

        const room = await Room.findOne({
            accessCode: accessCode.trim().toUpperCase(),
            isActive: true
        });

        if (!room) {
            socket.emit("join-error", {
                message: "Invalid room code"
            });
            return;
        }

        const cleanUsername = (username || "")
    .trim()
    .slice(0, 24);

if (!cleanUsername) {
    socket.emit("join-error", {
        message: "Username is required"
    });
    return;
}

        const roomId = room._id.toString();

        users[socket.id] = {
            id: socket.id,
            userId: null,
            username: cleanUsername,
            room: roomId,
            roomName: room.name
        };

        socket.join(roomId);
       
        // Previous messages
        socket.emit(
            "message_history",
            messages
                .filter(message => message.roomId === roomId)
                .slice(-50)
        );

        // Join system message
// Don't create a message when reconnecting
if (!silent) {

  const systemMessage = {
      id: `${Date.now()}_system`,
      type: "system",
      text: `${cleanUsername} joined the chat`,
      timestamp: new Date().toISOString(),
      roomId: roomId
  };

  messages.push(systemMessage);

  io.to(roomId).emit(
      "message",
      systemMessage
  );
}

        // Send room information to client
        socket.emit("join-success", {
            roomId: roomId,
            roomName: room.name,
            accessCode: room.accessCode
        });

        broadcastMembers(roomId);

        console.log(
            `${cleanUsername} joined ${room.name} (${room.accessCode})`
        );

    } catch (error) {
        console.error("JOIN ERROR:", error);

        socket.emit("join-error", {
            message: "Unable to join room"
        });
    }
});
  // ====================================================
  // SEND MESSAGE
  // ====================================================

  socket.on("send_message", ({ text }) => {
    console.log("📩 SEND MESSAGE EVENT:", {
      socketId: socket.id,
      text,
      user: users[socket.id]
  });
    const user = users[socket.id];

    if (!user) return;

    if (!text || !text.trim()) return;

    const message = {
      id: `${Date.now()}_${socket.id}`,
      type: "chat",
      text: text.trim().slice(0, 2000),
      username: user.username,
      senderId: socket.id,
      userId: user.userId,
      timestamp: new Date().toISOString(),
      roomId: user.room
    };

    messages.push(message);

    // Keep latest 200 messages
    if (messages.length > 200) {
      messages.shift();
    }

    io.to(user.room).emit(
      "message",
      message
    );

    

  });

  // ====================================================
  // DELETE MESSAGE
  // ====================================================

  socket.on(
    "delete-message",
    ({ messageId }) => {
  
      const user = users[socket.id];
  
      if (!user) return;
  
      if (!messageId) return;
  
      const index = messages.findIndex(
        (message) =>
          message.id === messageId &&
          message.type === "chat" &&
          message.roomId === user.room
      );
  
      if (index === -1) {
        console.log("[DELETE] Message not found:", messageId);
        return;
      }
  
      const message = messages[index];
  // Only owner can delete
if (
  message.senderId !== socket.id &&
  message.userId !== user.userId
) {
  return;
}
  
      messages.splice(index, 1);
  
      io.to(user.room).emit(
        "message-deleted",
        {
          messageId: messageId
        }
      );
  
      console.log(
        `[DELETE] ${user.username} deleted message ${messageId}`
      );
    }
  );
  // ====================================================
  // GET MEMBERS
  // ====================================================

  socket.on("get_members", () => {
    const user = users[socket.id];

    if (!user) return;

    sendMembers(socket, user.room);
  });

  // ====================================================
  // TYPING
  // ====================================================

  socket.on("typing", () => {
    const user = users[socket.id];

    if (!user) return;

    socket
      .to(user.room)
      .emit("user-typing", {
        username: user.username
      });
  });

  // ====================================================
  // STOP TYPING
  // ====================================================

  socket.on("stop_typing", () => {
    const user = users[socket.id];

    if (!user) return;

    socket
      .to(user.room)
      .emit("user-stop-typing");
  });

  // ====================================================
  // LEAVE CHAT
  // ====================================================

  socket.on("leave-chat", () => {
    removeUser(socket);
  });

  // ====================================================
  // DISCONNECT
  // ====================================================

  socket.on("disconnect", () => {

    const user = users[socket.id];

    if (user) {
        removeUser(socket);
    }

    console.log(
        "Socket disconnected:",
        socket.id
    );
});

  // ====================================================
  // REMOVE USER
  // ====================================================
  function removeUser(socket) {

    const user = users[socket.id];

    if (!user) {
        return;
    }

    const roomId = user.room;

    delete users[socket.id];

    if (roomId) {
        socket.leave(roomId);
        broadcastMembers(roomId);
    }

    console.log(
        `${user.username} left ${user.roomName}`
    );
}
  

  // ====================================================
  // MEMBERS
  // ====================================================

  function sendMembers(targetSocket, roomId) {
    const memberList = Object.values(users)
      .filter((user) => user.room === roomId)
      .map((user) => ({
        id: user.id,
        username: user.username
      }));

    targetSocket.emit(
      "members",
      memberList
    );
  }

  function broadcastMembers(roomId) {

    const roomUsers = Object.values(users)
        .filter((user) => user.room === roomId);

    // Same username ko sirf ek baar show karo
    const uniqueUsers = [];

    const seenUsernames = new Set();

    for (const user of roomUsers) {

        const key = user.username.trim().toLowerCase();

        if (seenUsernames.has(key)) {
            continue;
        }

        seenUsernames.add(key);

        uniqueUsers.push({
            id: user.id,
            username: user.username
        });
    }

    io.to(roomId).emit(
        "members",
        uniqueUsers
    );

    io.to(roomId).emit(
        "online-count",
        uniqueUsers.length
    );
}
});
  // ======================================================
// START SERVER
// ======================================================

const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, () => {
      console.log(`🚀 BAATCHIT server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
