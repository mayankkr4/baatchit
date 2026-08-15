const crypto = require("crypto");
const Room = require("../models/room");

// Generate unique room code
const generateRoomCode = () => {
    const randomPart = crypto
        .randomBytes(4)
        .toString("hex")
        .toUpperCase();

    return `BT-${randomPart}`;
};

// Create Room
exports.createRoom = async (req, res) => {
    try {
        const { name, maxUsers } = req.body;

        // Check room name
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Room name is required"
            });
        }
        

        // Generate unique code
        let accessCode;
        let existingRoom;

        do {
            accessCode = generateRoomCode();

            existingRoom = await Room.findOne({
                accessCode: accessCode
            });

        } while (existingRoom);

        // Create room
        const room = await Room.create({
            name: name.trim(),
            accessCode: accessCode,
            createdBy: req.user._id,
            maxUsers: maxUsers || 50
        });

        // Send response
        return res.status(201).json({
            success: true,
            message: "Room created successfully",
            room: {
                id: room._id,
                name: room.name,
                accessCode: room.accessCode,
                maxUsers: room.maxUsers,
                createdBy: room.createdBy
            }
        });

    } catch (error) {
        console.error("========== CREATE ROOM ERROR ==========");
        console.error(error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Join Room
exports.joinRoom = async (req, res) => {
    try {
        const { accessCode } = req.body;

        // Check access code
        if (!accessCode || !accessCode.trim()) {
            return res.status(400).json({
                success: false,
                message: "Access code is required"
            });
        }

        // Find room
        const room = await Room.findOne({
            accessCode: accessCode.trim().toUpperCase(),
            isActive: true
        });

        // Room not found
        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Invalid access code"
            });
        }

        // Return joined room information
        return res.status(200).json({
            success: true,
            message: "Room joined successfully",
            room: {
                id: room._id,
                name: room.name,
                accessCode: room.accessCode,
                maxUsers: room.maxUsers
            },
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email
            }
        });

    } catch (error) {
        console.error("========== JOIN ROOM ERROR ==========");
        console.error(error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
