const express = require("express");
const router = express.Router();

const {
    createRoom,
    joinRoom
} = require("../controllers/roomController");



// Create room
router.post("/create", createRoom);

// Join room
router.post("/join", joinRoom);

module.exports = router;
