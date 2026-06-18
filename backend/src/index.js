require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { connectDB } = require('./db');
const Event = require('./models/event');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for dashboard and tracking script origins
app.use(cors());
app.use(express.json());

// Initialize Database Connection
connectDB();

// Health Check and DB Status Endpoint
app.get('/api/status', (req, res) => {
  const dbStatus = mongoose.connection.readyState;
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const statusMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  res.json({
    status: 'online',
    database: statusMap[dbStatus] || 'unknown',
    uptime: process.uptime()
  });
});

// 1. Receive and store events
app.post('/api/events', async (req, res) => {
  try {
    const { sessionId, eventType, url, timestamp, clickData } = req.body;

    if (!sessionId || !eventType || !url) {
      return res.status(400).json({ error: 'Missing required event fields: sessionId, eventType, url' });
    }

    const event = new Event({
      sessionId,
      eventType,
      url,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      clickData: eventType === 'click' ? clickData : undefined
    });

    await event.save();
    res.status(201).json({ success: true, eventId: event._id });
  } catch (err) {
    console.error('Error saving event:', err);
    res.status(500).json({ error: 'Failed to save event', details: err.message });
  }
});

// 2. Fetch a list of sessions with event counts and timeline stats
app.get('/api/sessions', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ 
        error: 'Database not connected. Please ensure MongoDB is running.',
        dbStatus: 'disconnected'
      });
    }

    // Aggregate sessions
    const sessions = await Event.aggregate([
      {
        $sort: { timestamp: 1 } // Sort events chronologically to find start/end
      },
      {
        $group: {
          _id: '$sessionId',
          totalEvents: { $sum: 1 },
          pageViews: {
            $sum: { $cond: [{ $eq: ['$eventType', 'page_view'] }, 1, 0] }
          },
          clicks: {
            $sum: { $cond: [{ $eq: ['$eventType', 'click'] }, 1, 0] }
          },
          startTime: { $first: '$timestamp' },
          endTime: { $last: '$timestamp' },
          landingPage: { $first: '$url' }
        }
      },
      {
        $project: {
          sessionId: '$_id',
          _id: 0,
          totalEvents: 1,
          pageViews: 1,
          clicks: 1,
          startTime: 1,
          endTime: 1,
          landingPage: 1,
          durationMs: { $subtract: ['$endTime', '$startTime'] }
        }
      },
      {
        $sort: { startTime: -1 } // Most recent sessions first
      }
    ]);

    res.json(sessions);
  } catch (err) {
    console.error('Error fetching sessions:', err);
    res.status(500).json({ error: 'Failed to fetch sessions', details: err.message });
  }
});

// 3. Fetch all events for a specific session ordered chronologically
app.get('/api/sessions/:sessionId/events', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    const events = await Event.find({ sessionId: req.params.sessionId })
      .sort({ timestamp: 1 });

    res.json(events);
  } catch (err) {
    console.error('Error fetching session events:', err);
    res.status(500).json({ error: 'Failed to fetch session events', details: err.message });
  }
});

// 4. Fetch click data for a specific page URL (for heatmap)
// Also returns a list of unique pages that have click events to help the frontend build a filter
app.get('/api/heatmap', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    const { url } = req.query;

    // Get all unique URLs that have click events to populate page dropdown
    const availablePages = await Event.distinct('url', { eventType: 'click' });

    let clicks = [];
    if (url) {
      clicks = await Event.find({
        eventType: 'click',
        url: url
      }).select('clickData timestamp sessionId url');
    }

    res.json({
      availablePages,
      clicks
    });
  } catch (err) {
    console.error('Error fetching heatmap data:', err);
    res.status(500).json({ error: 'Failed to fetch heatmap data', details: err.message });
  }
});

// Basic landing endpoint
app.get('/', (req, res) => {
  res.send('User Analytics API Server is running. Endpoints: /api/status, /api/events, /api/sessions, /api/heatmap');
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Analytics Backend: Server running on port ${PORT}`);
});
