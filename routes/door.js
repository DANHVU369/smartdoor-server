const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const mqttClient = require('../mqtt/mqttClient');
const History = require('../models/History');
const Status = require('../models/Status');

// @route   POST /api/door/command
// @desc    Send door command (OPEN/CLOSE)
// @access  Admin only
router.post('/command', protect, adminOnly, async (req, res) => {
    try {
        const { command } = req.body;

        if (!['OPEN', 'CLOSE'].includes(command)) {
            return res.status(400).json({ message: 'Lenh khong hop le. Su dung OPEN hoac CLOSE' });
        }

        // Send to MQTT
        mqttClient.sendCommand(command);

        // Save to history
        const currentStatus = await Status.findById('current');
        await History.create({
            action: command === 'OPEN' ? 'OPEN' : 'CLOSE',
            mode: currentStatus?.mode || 'MANUAL',
            triggeredBy: 'web'
        });

        res.json({ success: true, command });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @route   POST /api/door/mode
// @desc    Set door mode (AUTO/MANUAL)
// @access  Admin only
router.post('/mode', protect, adminOnly, async (req, res) => {
    try {
        const { mode } = req.body;

        if (!['AUTO', 'MANUAL'].includes(mode)) {
            return res.status(400).json({ message: 'Che do khong hop le. Su dung AUTO hoac MANUAL' });
        }

        // Send to MQTT
        mqttClient.setMode(mode);

        // Update in database
        await Status.findOneAndUpdate(
            { _id: 'current' },
            { mode, lastUpdate: new Date() },
            { upsert: true }
        );

        res.json({ success: true, mode });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
