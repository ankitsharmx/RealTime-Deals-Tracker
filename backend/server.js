// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

// ======================================
// 1. SSE SETUP AND BROADCAST FUNCTION (MUST BE FIRST)
// ======================================
const sseClients = new Set();

function broadcastNewDeal(deal) {
  const payload = JSON.stringify(deal);
  // Send the payload to every client currently connected
  for (const res of sseClients) {
    try {
      res.write(`event: newDeal\n`);
      res.write(`data: ${payload}\n\n`);
    } catch (err) {
      // Clean up broken connections
      sseClients.delete(res);
    }
  }
}

// Attach the function to app.locals so the routers can use it globally
app.locals.broadcastNewDeal = broadcastNewDeal;

// SSE Connection Endpoint (Used by React frontend to establish the connection)
app.get('/events', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });
  res.flushHeaders();
  res.write('retry: 10000\n\n');

  sseClients.add(res);
  console.log('SSE client connected — total:', sseClients.size);

  // Remove client when connection closes
  req.on('close', () => {
    sseClients.delete(res);
  });
});
// ======================================


// ======================================
// 2. ROUTE MOUNTING (Uses the broadcast function)
// ======================================

// Mount public deals router (Used by your Python script)
if (fs.existsSync('./routes/deals.js')) {
  const dealsRouter = require('./routes/deals');
  app.use('/api/deals', dealsRouter);
}

// Mount admin routes only if middleware and route file exist
if (fs.existsSync('./middleware/auth.js') && fs.existsSync('./routes/adminDeals.js')) {
  const adminAuth = require('./middleware/auth');
  const adminDeals = require('./routes/adminDeals');
  app.use('/api/admin/deals', adminAuth, adminDeals);
}

// Optional auth route (if file exists)
if (fs.existsSync('./routes/auth.js')) {
  app.use('/api/auth', require('./routes/auth'));
}


// ======================================
// 3. START SERVER
// ======================================
(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB connected');
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log('Server running on', PORT));
  } catch (err) {
    console.error('DB error', err);
    process.exit(1);
  }
})();