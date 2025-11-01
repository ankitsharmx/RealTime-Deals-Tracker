const express = require('express');
const router = express.Router();
const Deal = require('../models/Deal');

// Utility to safely broadcast the SSE event
function tryBroadcast(app, deal) {
  try {
    if (app && typeof app.locals.broadcastNewDeal === 'function') {
      app.locals.broadcastNewDeal(deal);
    }
  } catch (e) {
    console.error('Broadcast error from public deals route', e);
  }
}

// GET list (Public feed)
router.get('/', async (req, res) => {
  try {
    const q = req.query.q || '';
    const tag = req.query.tag;
    const filter = {};
    if (q) filter.title = { $regex: q, $options: 'i' };
    if (tag) filter.tags = tag;
    const deals = await Deal.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(deals);
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

// POST add (dedupe by url) - THIS IS THE PYTHON TRACKER ENDPOINT
router.post('/', async (req, res) => {
  try {
    const data = req.body;
    
    // Step 1: Deduplication
    if (data.url) {
      const existing = await Deal.findOne({ url: data.url });
      if (existing) {
        // Deal already exists, no broadcast needed for existing data
        return res.status(200).json(existing);
      }
    }
    
    // Step 2: Save the new deal
    const deal = new Deal(data);
    const saved = await deal.save();

    // Step 3: Broadcast the new deal immediately to all frontend clients
    tryBroadcast(req.app, saved); 

    res.status(201).json(saved);
  } catch (err) { 
    res.status(400).json({ error: err.message }); 
  }
});

module.exports = router;