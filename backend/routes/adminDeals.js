// backend/routes/adminDeals.js
const express = require('express');
const router = express.Router();
const Deal = require('../models/Deal');

// Utility: safe SSE broadcast
function tryBroadcast(app, deal) {
  try {
    if (app && typeof app.locals.broadcastNewDeal === 'function') {
      app.locals.broadcastNewDeal(deal);
    }
  } catch (e) {
    console.error('Broadcast error', e);
  }
}

// ==============================
// 🔹 GET: List all deals (admin)
// ==============================
router.get('/', async (req, res) => {
  try {
    const q = req.query.q || '';
    const store = req.query.store;
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.max(1, parseInt(req.query.limit || '30', 10));
    const hidden = req.query.hidden; // optional: 'true'|'false'

    const filter = {};
    if (q) filter.title = { $regex: q, $options: 'i' };
    if (store) filter.store = store;
    if (hidden === 'true') filter.hidden = true;
    if (hidden === 'false') filter.hidden = { $ne: true };

    const skip = (page - 1) * limit;

    const [docs, total] = await Promise.all([
      Deal.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Deal.countDocuments(filter)
    ]);

    const hiddenCount = await Deal.countDocuments({ hidden: true });

    res.json({
      docs,
      page,
      limit,
      total,
      hiddenCount
    });
  } catch (err) {
    console.error('Admin list error', err);
    res.status(500).json({ error: err.message });
  }
});

// =====================================
// 🔹 POST: Create a new deal (admin)
// =====================================
router.post('/', async (req, res) => {
  try {
    const data = req.body;

    // Optional: Dedupe by URL
    if (data.url) {
      const exist = await Deal.findOne({ url: data.url });
      if (exist) return res.status(200).json(exist);
    }

    const deal = new Deal(data);
    await deal.save();

    // Broadcast if available
    tryBroadcast(req.app, deal);

    res.status(201).json(deal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// =====================================
// 🔹 PUT: Update a deal (admin)
// =====================================
router.put('/:id', async (req, res) => {
  try {
    const updated = await Deal.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ error: 'Not found' });

    // Optional: Broadcast update
    tryBroadcast(req.app, updated);

    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// =====================================
// 🔹 DELETE: Delete or soft-delete
// =====================================
router.delete('/:id', async (req, res) => {
  try {
    const soft = req.query.soft === 'true';
    if (soft) {
      const updated = await Deal.findByIdAndUpdate(req.params.id, { hidden: true }, { new: true });
      if (!updated) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true, soft: true, deal: updated });
    } else {
      const d = await Deal.findByIdAndDelete(req.params.id);
      if (!d) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true });
    }
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// =====================================
// 🔹 BULK: Upload multiple deals
// =====================================
router.post('/bulk', async (req, res) => {
  try {
    const items = Array.isArray(req.body) ? req.body : (req.body.items || []);
    if (!items.length) return res.status(400).json({ error: 'No items provided' });

    const created = [];
    const skipped = [];

    for (const row of items) {
      try {
        if (row.url) {
          const exist = await Deal.findOne({ url: row.url });
          if (exist) {
            skipped.push(row.url);
            continue;
          }
        }
        const deal = new Deal(row);
        await deal.save();
        created.push(deal._id);

        // Broadcast new deal
        tryBroadcast(req.app, deal);
      } catch (e) {
        console.error('Bulk upload error:', e.message);
      }
    }

    res.json({ created: created.length, skipped: skipped.length, createdIds: created.slice(0, 50) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
