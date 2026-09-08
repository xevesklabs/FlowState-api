const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema({
  clientId: {
    type: String,
    required: true,
    index: true
  },
  appVersion: {
    type: String,
  },
  platform: {
    type: String,
  },
  event: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Telemetry', telemetrySchema);
