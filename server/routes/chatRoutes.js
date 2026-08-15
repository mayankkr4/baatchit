const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  sendMessage,
  getMessages,
  deleteMessage,
  clearRoom,
} = require("../controllers/chatController");


// Send Message
router.post("/", protect, sendMessage);


// Get Messages of Room
router.get("/:room", protect, getMessages);


// Delete MY Message
router.delete("/message/:id", protect, deleteMessage);


// Clear Entire Room Chat
router.delete("/room/:room", protect, clearRoom);


module.exports = router;