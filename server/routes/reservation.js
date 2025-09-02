// server/routes/reservation.js
const express = require('express');
const router = express.Router();
const Reservation = require('../models/Reservation');
const verifyToken = require('../middleware/auth');
const { computeAvailability, isSlotBookable } = require('../utils/availability');

// Optional auth: only verifies if Authorization header is present
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader) return next();
  return verifyToken(req, res, next);
}

function toStartDate({ startISO, date, time }) {
  if (startISO) {
    const d = new Date(startISO);
    return isNaN(d) ? null : d;
  }
  if (date && time) {
    const d = new Date(`${date}T${time}:00`);
    return isNaN(d) ? null : d;
  }
  return null;
}

/**
 * NEW: Availability
 * GET /api/reservation/availability?date=YYYY-MM-DD&slotMinutes=60
 */
router.get('/availability', async (req, res) => {
  try {
    const { date, slotMinutes } = req.query;
    if (!date) return res.status(400).json({ error: 'date (YYYY-MM-DD) is required' });
    const minutes = Number(slotMinutes || 60);
    const data = await computeAvailability({ dateStr: date, slotMinutes: minutes });
    res.json(data);
  } catch (e) {
    console.error('availability error', e);
    res.status(500).json({ error: 'server error' });
  }
});

/**
 * Create reservation (public or logged-in)
 * POST /api/reservation
 */
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { customerName, phone, guests, date, time, startISO, durationMinutes } = req.body;
    if (!customerName || !phone || !guests) {
      return res.status(400).json({ error: 'customerName, phone, guests are required' });
    }

    const start = toStartDate({ startISO, date, time });
    if (!start) return res.status(400).json({ error: 'Provide a valid start time (startISO or date+time)' });
    if (start.getTime() <= Date.now()) return res.status(400).json({ error: 'Start time must be in the future' });

    const minutes = Number(durationMinutes || 60);
    const ok = await isSlotBookable({ start, durationMinutes: minutes });
    if (!ok) {
      return res.status(409).json({ error: 'Sorry, that time is fully booked. Try another slot.' });
    }

    const userId = req.userId || req.user?._id || req.user?.id || undefined;

    const doc = await Reservation.create({
      userId,
      customerName: customerName.trim(),
      phone: phone.trim(),
      guests: Number(guests),
      start,
      durationMinutes: minutes,
      status: 'pending',
    });

    // 👇 If you want, emit a "reservation-created" event for live refresh of availability
    const io = req.app.get('io');
    if (io) io.emit('reservation-created', { date: start.toISOString().slice(0, 10) });

    res.status(201).json({ ok: true, reservation: doc });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

/** Get my reservations (auth) */
router.get('/mine', verifyToken, async (req, res) => {
  try {
    const userId = req.userId || req.user?._id || req.user?.id;
    const list = await Reservation.find({ userId }).sort({ start: -1 }).lean();
    res.json(list);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

/** Get by id (public) — used by tracker */
router.get('/:id', async (req, res) => {
  try {
    const r = await Reservation.findById(req.params.id).lean();
    if (!r) return res.status(404).json({ error: 'reservation not found' });
    res.json({
      _id: r._id,
      status: r.status,
      start: r.start,
      guests: r.guests,
      customerName: r.customerName,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

/** Cancel my reservation (auth) */
router.patch('/:id/cancel', verifyToken, async (req, res) => {
  try {
    const userId = String(req.userId || req.user?._id || req.user?.id);
    const r = await Reservation.findById(req.params.id);
    if (!r) return res.status(404).json({ error: 'reservation not found' });

    if (!r.userId || String(r.userId) !== userId) {
      return res.status(403).json({ error: 'not your reservation' });
    }

    if (!['pending', 'accepted'].includes(r.status)) {
      return res.status(400).json({ error: 'only pending/accepted reservations can be cancelled' });
    }

    r.status = 'cancelled';
    await r.save();
    res.json({ ok: true, reservation: r });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
