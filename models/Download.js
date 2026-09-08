const mongoose = require('mongoose');

const downloadSchema = new mongoose.Schema({
  platform: {
    type: String,
    required: true,
    unique: true
  },
  count: {
    type: Number,
    default: 0
  },
  lastDownloaded: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Download', downloadSchema);
