const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const authController = require("../controllers/authController");

router.post(
  "/register",
  (req, res, next) => {
    console.log("REGISTER ROUTE HIT");
    next();
  },
  authController.register
);

router.post("/login", authController.login);
router.get("/me", protect, authController.getMe);
router.get("/profile", protect, (req, res) => {
    res.json({
        success: true,
        message: "Welcome to BAATCHIT",
        user: req.user
    });
});
module.exports = router;