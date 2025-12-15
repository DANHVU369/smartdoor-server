const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
    action: {
        type: String,
        enum: ['OPEN', 'CLOSE', 'FIRE_ALARM'],
        required: true
    },
    mode: {
        type: String,
        enum: ['AUTO', 'MANUAL'],
        default: 'MANUAL'
    },
    triggeredBy: {
        type: String,
        enum: ['sensor', 'web', 'fire'],
        default: 'web'
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

// Index for faster queries
historySchema.index({ timestamp: -1 });
historySchema.index({ action: 1, timestamp: -1 });

module.exports = mongoose.model('History', historySchema);
