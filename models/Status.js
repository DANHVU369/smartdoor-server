const mongoose = require('mongoose');

const statusSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: 'current'
    },
    door: {
        type: String,
        enum: ['OPEN', 'CLOSED'],
        default: 'CLOSED'
    },
    distance: {
        type: Number,
        default: 0
    },
    fire: {
        type: Boolean,
        default: false
    },
    mode: {
        type: String,
        enum: ['AUTO', 'MANUAL'],
        default: 'AUTO'
    },
    lastUpdate: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Status', statusSchema);
