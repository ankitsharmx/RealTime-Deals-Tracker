// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Simple root
app.get('/', (req, res) => res.send('CozzyDeal backend is running'));

// SSE clients storage
const sseClients = new Set();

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

  req.on('close', () => {
    sseClients.delete(res);
    // console.log('SSE client disconnected — total:', sseClients.size);
  });
});

function broadcastNewDeal(deal) {
  const payload = JSON.stringify(deal);
  for (const res of sseClients) {
    try {
      res.write(`event: newDeal\n`);
      res.write(`data: ${payload}\n\n`);
    } catch (err) {
      sseClients.delete(res);
    }
  }
}

app.locals.broadcastNewDeal = broadcastNewDeal;

// mount routes
const dealsRouter = require('./routes/deals');
app.use('/api/deals', dealsRouter);

// connect db and start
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
