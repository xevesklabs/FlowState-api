const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const Telemetry = require('./models/Telemetry');
const Download = require('./models/Download');

const app = express();
const PORT = process.env.PORT || 5000;

// --- RATE LIMITING ---
// Protects the API against brute-force, spam, and basic DDoS
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per 15 mins
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Security & Utility Middleware
app.use(helmet());

// Restrict CORS to trusted origins (marketing site, local dev, and Tauri webviews)
app.use(cors({
  origin: [
    'https://flowstate.xevesk.com',
    'http://localhost:5173',
    'http://localhost:1420',
    'http://tauri.localhost',
    'https://tauri.localhost',
    'tauri://localhost'
  ],
  methods: ['GET', 'POST'],
  credentials: true
}));

app.use(express.json());
app.use(morgan('dev'));

// Apply the rate limiter to all /api/ routes
app.use('/api/', apiLimiter);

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

// --- GITHUB RELEASES CONFIG ---
// TODO: Paste your actual GitHub Release asset URLs here once uploaded
const RELEASE_URLS = {
  windows: 'https://github.com/xevesklabs/FlowState/releases/download/v0.1.0/FlowState_0.1.0_x64-setup.exe',
  mac:     'https://github.com/xevesklabs/FlowState/releases/download/v0.1.0/FlowState_0.1.0_aarch64.dmg',
  linux:   'https://github.com/xevesklabs/FlowState/releases/download/v0.1.0/FlowState_0.1.0_amd64.AppImage'
};

// 2. Download Tracker & Asset Redirection
app.get('/api/downloads/:platform', async (req, res) => {
  const platform = req.params.platform.toLowerCase();
  const downloadUrl = RELEASE_URLS[platform];

  if (!downloadUrl) {
    return res.status(404).json({ error: 'Unsupported platform' });
  }

  try {
    if (mongoose.connection.readyState === 1) {
      // Increment download count in MongoDB
      await Download.findOneAndUpdate(
        { platform },
        { $inc: { count: 1 }, $set: { lastDownloaded: Date.now() } },
        { upsert: true, new: true }
      );
    }
    
    // Redirect the user directly to the GitHub Release file download
    res.redirect(downloadUrl);
  } catch (error) {
    console.error('Error updating download tracker:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 3. Stats Tracker
app.get('/api/stats', async (req, res) => {
  try {
    // Return mock data for local dev if DB is not connected
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ totalDownloads: 1420 });
    }

    const allDownloads = await Download.find({});
    const totalDownloads = allDownloads.reduce((sum, doc) => sum + doc.count, 0);
    res.status(200).json({ totalDownloads });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 4. Health Check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    dbConnected: mongoose.connection.readyState === 1 
  });
});

app.listen(PORT, () => {
  console.log(`FlowState API running on http://localhost:${PORT}`);
});
