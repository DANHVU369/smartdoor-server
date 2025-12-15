const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const History = require('../models/History');

// @route   GET /api/report/weekly
// @desc    Get weekly statistics
// @access  All authenticated users
router.get('/weekly', protect, async (req, res) => {
    try {
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const history = await History.find({
            timestamp: { $gte: weekAgo }
        });

        // Calculate statistics
        const stats = {
            totalOpen: history.filter(h => h.action === 'OPEN').length,
            totalClose: history.filter(h => h.action === 'CLOSE').length,
            totalFireAlarms: history.filter(h => h.action === 'FIRE_ALARM').length,
            totalEvents: history.length,
            byDay: [],
            byHour: []
        };

        // Group by day
        const dayMap = {};
        history.forEach(h => {
            const day = h.timestamp.toISOString().split('T')[0];
            if (!dayMap[day]) {
                dayMap[day] = { date: day, open: 0, close: 0, fire: 0 };
            }
            if (h.action === 'OPEN') dayMap[day].open++;
            else if (h.action === 'CLOSE') dayMap[day].close++;
            else if (h.action === 'FIRE_ALARM') dayMap[day].fire++;
        });
        stats.byDay = Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date));

        // Find peak hour
        const hourMap = {};
        history.forEach(h => {
            const hour = h.timestamp.getHours();
            hourMap[hour] = (hourMap[hour] || 0) + 1;
        });

        let peakHour = 0;
        let peakCount = 0;
        Object.entries(hourMap).forEach(([hour, count]) => {
            if (count > peakCount) {
                peakHour = parseInt(hour);
                peakCount = count;
            }
        });
        stats.peakHour = { hour: peakHour, count: peakCount };

        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/report/monthly
// @desc    Get monthly statistics
// @access  All authenticated users
router.get('/monthly', protect, async (req, res) => {
    try {
        const now = new Date();
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const history = await History.find({
            timestamp: { $gte: monthAgo }
        });

        const stats = {
            totalOpen: history.filter(h => h.action === 'OPEN').length,
            totalClose: history.filter(h => h.action === 'CLOSE').length,
            totalFireAlarms: history.filter(h => h.action === 'FIRE_ALARM').length,
            totalEvents: history.length,
            byWeek: []
        };

        // Group by week
        const weekMap = {};
        history.forEach(h => {
            const weekNum = getWeekNumber(h.timestamp);
            if (!weekMap[weekNum]) {
                weekMap[weekNum] = { week: weekNum, open: 0, close: 0, fire: 0 };
            }
            if (h.action === 'OPEN') weekMap[weekNum].open++;
            else if (h.action === 'CLOSE') weekMap[weekNum].close++;
            else if (h.action === 'FIRE_ALARM') weekMap[weekNum].fire++;
        });
        stats.byWeek = Object.values(weekMap);

        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/report/summary
// @desc    Get overall summary
// @access  All authenticated users
router.get('/summary', protect, async (req, res) => {
    try {
        const total = await History.countDocuments();
        const opens = await History.countDocuments({ action: 'OPEN' });
        const closes = await History.countDocuments({ action: 'CLOSE' });
        const fires = await History.countDocuments({ action: 'FIRE_ALARM' });

        // Get today's count
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayCount = await History.countDocuments({
            timestamp: { $gte: today }
        });

        res.json({
            total,
            opens,
            closes,
            fires,
            todayCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Helper function to get week number
function getWeekNumber(date) {
    const oneJan = new Date(date.getFullYear(), 0, 1);
    const numberOfDays = Math.floor((date - oneJan) / (24 * 60 * 60 * 1000));
    return Math.ceil((date.getDay() + 1 + numberOfDays) / 7);
}

module.exports = router;
