const express = require("express");
const router = express.Router();

const {
    createRoom,
    joinRoom
} = require("../controllers/roomController");

const { protect } = require("../middleware/authMiddleware");

// Create room
router.post("/create", protect, createRoom);

// Join room
router.post("/join", protect, joinRoom);

module.exports = router;