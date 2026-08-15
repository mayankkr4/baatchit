const User = require("../models/User");
const jwt = require("jsonwebtoken");

// Generate JWT
const generateToken = (id) => {
    return jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};

// Register User
exports.register = async (req, res) => {
    console.log("REGISTER HIT");
    console.log("BODY:", req.body);

    try {
        const { name, email, password } = req.body;
        

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "User already exists"
            });
        }

        const user = await User.create({
            name,
            email,
            password
        });

        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });
    }catch (error) {
            console.error("========== REGISTER ERROR ==========");
            console.error(error);
            console.error(error.stack);
        
            return res.status(500).json({
                success: false,
                message: error.message
            });
        }
};
// Login User
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password"
            });
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user._id);

        return res.status(200).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("========== LOGIN ERROR ==========");
        console.error(error);
        console.error(error.stack);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
exports.getMe = async (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user
    });
};