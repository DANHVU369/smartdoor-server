const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Status = require('../models/Status');

// @route   GET /api/status
// @desc    Get current system status
// @access  All authenticated users
router.get('/', protect, async (req, res) => {
    try {
        let status = await Status.findById('current');

        if (!status) {
            // Create default status if not exists
            status = await Status.create({
                _id: 'current',
                door: 'CLOSED',
                distance: 0,
                fire: false,
                mode: 'AUTO'
            });
        }

        res.json(status);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   GET /api/status/public
// @desc    Get current status (no auth, for testing)
// @access  Public
router.get('/public', async (req, res) => {
    try {
        let status = await Status.findById('current');

        if (!status) {
            status = {
                door: 'CLOSED',
                distance: 0,
                fire: false,
                mode: 'AUTO'
            };
        }

        res.json(status);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
