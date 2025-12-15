const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

// Generate JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            res.json({
                _id: user._id,
                email: user.email,
                role: user.role,
                token: generateToken(user._id)
            });
        } else {
            res.status(401).json({ message: 'Email hoac mat khau khong dung' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/auth/register
// @desc    Register new user (Admin only)
// @access  Admin
router.post('/register', protect, adminOnly, async (req, res) => {
    try {
        const { email, password, role } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'Email da ton tai' });
        }

        const user = await User.create({
            email,
            password,
            role: role || 'guest'
        });

        res.status(201).json({
            _id: user._id,
            email: user.email,
            role: user.role
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
    res.json({
        _id: req.user._id,
        email: req.user.email,
        role: req.user.role
    });
});

// @route   GET /api/auth/users
// @desc    Get all users (Admin only)
// @access  Admin
router.get('/users', protect, adminOnly, async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/auth/init
// @desc    Initialize default users (run once)
// @access  Public (only works if no users exist)
router.post('/init', async (req, res) => {
    try {
        const userCount = await User.countDocuments();
        if (userCount > 0) {
            return res.status(400).json({ message: 'Users already exist' });
        }

        // Create default admin
        const admin = await User.create({
            email: 'admin@gmail.com',
            password: 'admin123',
            role: 'admin'
        });

        // Create default guest
        const guest = await User.create({
            email: 'guest@gmail.com',
            password: 'guest123',
            role: 'guest'
        });

        res.status(201).json({
            message: 'Default users created',
            admin: { email: admin.email, role: admin.role },
            guest: { email: guest.email, role: guest.role }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
