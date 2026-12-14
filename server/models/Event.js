const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  date: {
    type: Date,
    required: true
  },
  capacity: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Capacity must be a whole number.'
    }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // Maintained by the registration routes to prevent overbooking.
  confirmedCount: {
    type: Number,
    default: 0,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Confirmed count must be a whole number.'
    }
  }
});

module.exports = mongoose.model('Event', eventSchema);
