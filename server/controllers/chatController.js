const Message = require("../models/Message");

// Send Message
exports.sendMessage = async (req, res) => {
  try {
    const { room, text } = req.body;

    if (!room || !text) {
      return res.status(400).json({
        success: false,
        message: "Room and message are required",
      });
    }

    const message = await Message.create({
      sender: req.user._id,
      room,
      text,
    });

    res.status(201).json({
      success: true,
      message,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// Get Messages
exports.getMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      room: req.params.room,
    })
      .populate("sender", "name email")
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// Delete MY Message
exports.deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    // Check message owner
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own messages",
      });
    }

    await Message.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Message deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// Clear Entire Room Chat
exports.clearRoom = async (req, res) => {
  try {
    const room = req.params.room;

    const result = await Message.deleteMany({
      room: room,
    });

    res.json({
      success: true,
      message: `Room chat cleared successfully`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};