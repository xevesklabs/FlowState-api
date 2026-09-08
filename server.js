const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const Telemetry = require('./models/Telemetry');
const Download = require('./models/Download');

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Utility Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// --- MONGODB CONNECTION ---
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected successfully'))
    .catch(err => console.error('MongoDB connection error:', err));
} else {
  console.warn('⚠️ MONGO_URI is missing in .env file. Database will not connect.');
}

// --- ENDPOINTS ---

// 1. Anonymous Telemetry Ping
app.post('/api/telemetry/ping', async (req, res) => {
  const { clientId, appVersion, platform, event } = req.body;

  if (!clientId) {
    return res.status(400).json({ error: 'Client ID required' });
  }

  try {
    const log = new Telemetry({ clientId, appVersion, platform, event });
    await log.save();
    console.log(`[Telemetry] ${event} from ${clientId} on ${platform} (v${appVersion})`);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving telemetry:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 2. Download Tracker
app.get('/api/downloads/:platform', async (req, res) => {
  const { platform } = req.params;

  try {
    // Increment download count in MongoDB (creates it if it doesn't exist)
    await Download.findOneAndUpdate(
      { platform },
      { $inc: { count: 1 }, $set: { lastDownloaded: Date.now() } },
      { upsert: true, new: true }
    );
    
    // Temporary redirect to dummy file
    res.redirect(`https://xevesk.com/downloads/flowstate-${platform}-latest.exe`);
  } catch (error) {
    console.error('Error updating download tracker:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 3. Health Check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    dbConnected: mongoose.connection.readyState === 1 
  });
});

app.listen(PORT, () => {
  console.log(`FlowState API running on http://localhost:${PORT}`);
});
