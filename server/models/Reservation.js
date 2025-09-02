// server/models/Reservation.js
const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // NEW: link to the user who booked (optional if guest)
  tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table' }, // keep optional for now
  customerName: { type: String, required: true },
  phone: { type: String, required: true },
  guests: { type: Number, required: true },

  start: { type: Date, required: true },           // store UTC
  durationMinutes: { type: Number, default: 60 },   // default 60

  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'cancelled'],
    default: 'pending'
  },
}, { timestamps: true });

reservationSchema.index({ start: 1 });
reservationSchema.index({ userId: 1, start: -1 }); // fast "mine" queries

module.exports = mongoose.model('Reservation', reservationSchema);
