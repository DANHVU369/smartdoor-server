const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const History = require('../models/History');

// @route   GET /api/history
// @desc    Get door history (with pagination)
// @access  All authenticated users
router.get('/', protect, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        const history = await History.find()
            .sort({ timestamp: -1 })
            .skip(skip)
            .limit(limit);

        const total = await History.countDocuments();

        res.json({
            history,
            page,
            totalPages: Math.ceil(total / limit),
            total
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/history/today
// @desc    Get today's history
// @access  All authenticated users
router.get('/today', protect, async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const history = await History.find({
            timestamp: { $gte: today }
        }).sort({ timestamp: -1 });

        res.json(history);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/history/range
// @desc    Get history by date range
// @access  All authenticated users
router.get('/range', protect, async (req, res) => {
    try {
        const { start, end } = req.query;

        const startDate = new Date(start);
        startDate.setHours(0, 0, 0, 0);

        const endDate = new Date(end);
        endDate.setHours(23, 59, 59, 999);

        const history = await History.find({
            timestamp: { $gte: startDate, $lte: endDate }
        }).sort({ timestamp: -1 });

        res.json(history);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
