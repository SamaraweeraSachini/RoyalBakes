// server/utils/availability.js
const Reservation = require('../models/Reservation');

const TABLE_COUNT = Number(process.env.TABLE_COUNT || 10);
const OPEN_TIME = process.env.OPEN_TIME || '11:00';
const CLOSE_TIME = process.env.CLOSE_TIME || '22:00';

// Build Date for local day + "HH:MM"
function atLocal(dateStr, hm) {
  return new Date(`${dateStr}T${hm}:00`);
}

function addMinutes(d, m) {
  return new Date(d.getTime() + m * 60 * 1000);
}

function sameDayRange(dateStr) {
  const start = new Date(`${dateStr}T00:00:00`);
  const end = new Date(`${dateStr}T23:59:59.999`);
  return { start, end };
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Compute capacity for each slot for a given date.
 * Counts reservations with status in ['pending','accepted'] as occupying capacity.
 */
async function computeAvailability({ dateStr, slotMinutes }) {
  const open = atLocal(dateStr, OPEN_TIME);
  const close = atLocal(dateStr, CLOSE_TIME);

  // build slot starts
  const slotStarts = [];
  for (let t = new Date(open); t < close; t = addMinutes(t, slotMinutes)) {
    slotStarts.push(new Date(t));
  }

  // load reservations for that day (blocking statuses)
  const { start, end } = sameDayRange(dateStr);
  const blockingStatuses = ['pending', 'accepted'];
  const dayReservations = await Reservation.find({
    start: { $gte: start, $lte: end },
    status: { $in: blockingStatuses },
  }).lean();

  // compute usage per slot
  const slots = slotStarts.map((slotStart) => {
    const slotEnd = addMinutes(slotStart, slotMinutes);
    let used = 0;

    for (const r of dayReservations) {
      const rStart = new Date(r.start);
      const rEnd = addMinutes(rStart, Number(r.durationMinutes || 60));
      if (overlaps(rStart, rEnd, slotStart, slotEnd)) used += 1;
    }

    const capacity = Math.max(TABLE_COUNT - used, 0);
    return {
      startISO: slotStart.toISOString(),
      label: slotStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      capacity,
      isFull: capacity <= 0,
    };
  });

  return { date: dateStr, slotMinutes, slots, open: open.toISOString(), close: close.toISOString(), tableCount: TABLE_COUNT };
}

/**
 * Check if a specific start/duration is bookable (capacity left > 0)
 */
async function isSlotBookable({ start, durationMinutes }) {
  const dateStr = start.toISOString().slice(0, 10);
  const slotMinutes = Number(durationMinutes || 60);

  // compute usage for the exact window
  const { start: dayStart, end: dayEnd } = sameDayRange(dateStr);

  const blockingStatuses = ['pending', 'accepted'];
  const dayReservations = await Reservation.find({
    start: { $gte: dayStart, $lte: dayEnd },
    status: { $in: blockingStatuses },
  }).lean();

  const newStart = new Date(start);
  const newEnd = addMinutes(newStart, slotMinutes);

  let used = 0;
  for (const r of dayReservations) {
    const rStart = new Date(r.start);
    const rEnd = addMinutes(rStart, Number(r.durationMinutes || 60));
    if (overlaps(rStart, rEnd, newStart, newEnd)) used += 1;
  }

  return used < TABLE_COUNT;
}

module.exports = {
  computeAvailability,
  isSlotBookable,
};
