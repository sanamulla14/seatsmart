const express = require('express');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');

const router = express.Router();

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

router.get('/', async (req, res, next) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    res.json(events);
  } catch (error) {
    next(error);
  }
});

router.get('/:eventId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.eventId)) {
      throw httpError(400, 'Invalid event ID.');
    }
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      throw httpError(404, 'Event not found.');
    }
    res.json(event);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const body = req.body;

    if (!isObject(body)) {
      throw httpError(400, 'Send an event object in the request body.');
    }

    if (typeof body.title !== 'string' || !body.title.trim()) {
      throw httpError(400, 'A non-empty title is required.');
    }

    if (
      typeof body.date !== 'string' ||
      !body.date.trim() ||
      Number.isNaN(new Date(body.date).getTime())
    ) {
      throw httpError(400, 'A valid date is required.');
    }

    if (!Number.isSafeInteger(body.capacity) || body.capacity < 1) {
      throw httpError(400, 'Capacity must be a positive whole number.');
    }

    const event = new Event({
      title: body.title.trim(),
      date: new Date(body.date),
      capacity: body.capacity,
      createdBy: req.user.id
    });

    await event.save();
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
});

router.post('/:eventId/registrations', async (req, res, next) => {
  let session;

  try {
    const { eventId } = req.params;
    const body = req.body;

    if (!mongoose.isValidObjectId(eventId)) {
      throw httpError(400, 'Invalid event ID.');
    }

    if (!isObject(body)) {
      throw httpError(400, 'Send a registration object in the request body.');
    }

    if (typeof body.name !== 'string' || !body.name.trim()) {
      throw httpError(400, 'A non-empty name is required.');
    }

    if (typeof body.email !== 'string' || !body.email.trim()) {
      throw httpError(400, 'A valid email address is required.');
    }

    const name = body.name.trim();
    const email = body.email.trim().toLowerCase();

    if (name.length > 100) {
      throw httpError(400, 'Name must be 100 characters or fewer.');
    }

    if (email.length > 254 || !isValidEmail(email)) {
      throw httpError(400, 'A valid email address is required.');
    }

    session = await mongoose.startSession();

    let registration;

    await session.withTransaction(async () => {
      const event = await Event.findById(eventId).session(session);

      if (!event) {
        throw httpError(404, 'Event not found.');
      }

      const existing = await Registration.findOne({
        event: event._id,
        email
      }).session(session);

      if (existing) {
        throw httpError(409, 'This email is already registered for the event.');
      }

      // Only increment the count if a seat is still available.
      const eventWithSeat = await Event.findOneAndUpdate(
        {
          _id: event._id,
          $expr: {
            $lt: [
              { $ifNull: ['$confirmedCount', 0] },
              '$capacity'
            ]
          }
        },
        { $inc: { confirmedCount: 1 } },
        { new: true, session }
      );

      registration = new Registration({
        event: event._id,
        name,
        email,
        status: eventWithSeat ? 'confirmed' : 'waitlisted'
      });

      await registration.save({ session });
    });

    res.status(201).json(registration);
  } catch (error) {
    next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
});

router.delete(
  '/:eventId/registrations/:registrationId',
  async (req, res, next) => {
    let session;

    try {
      const { eventId, registrationId } = req.params;

      if (
        !mongoose.isValidObjectId(eventId) ||
        !mongoose.isValidObjectId(registrationId)
      ) {
        throw httpError(400, 'Invalid event or registration ID.');
      }

      session = await mongoose.startSession();

      let result;

      await session.withTransaction(async () => {
        const registration = await Registration.findOne({
          _id: registrationId,
          event: eventId
        }).session(session);

        if (!registration) {
          throw httpError(404, 'Registration not found for this event.');
        }

        let promoted = null;

        if (registration.status === 'confirmed') {
          const event = await Event.findById(eventId).session(session);

          if (!event) {
            throw httpError(404, 'Event not found.');
          }

          const decrement = await Event.updateOne(
            { _id: eventId, confirmedCount: { $gt: 0 } },
            { $inc: { confirmedCount: -1 } },
            { session }
          );

          if (decrement.matchedCount !== 1) {
            throw httpError(500, 'Event seat count is inconsistent.');
          }

          const oldestWaiting = await Registration.findOne({
            event: eventId,
            status: 'waitlisted'
          })
            .sort({ createdAt: 1, _id: 1 })
            .session(session);

          if (oldestWaiting) {
            const promotion = await Registration.updateOne(
              { _id: oldestWaiting._id, status: 'waitlisted' },
              { $set: { status: 'confirmed' } },
              { session }
            );

            if (promotion.modifiedCount !== 1) {
              throw httpError(500, 'Could not promote the waitlisted registration.');
            }

            const increment = await Event.updateOne(
              { _id: eventId },
              { $inc: { confirmedCount: 1 } },
              { session }
            );

            if (increment.matchedCount !== 1) {
              throw httpError(500, 'Event not found while promoting registration.');
            }

            promoted = {
              id: oldestWaiting._id,
              name: oldestWaiting.name,
              email: oldestWaiting.email,
              status: 'confirmed'
            };
          }
        }

        await Registration.deleteOne({ _id: registration._id }).session(session);

        result = {
          cancelled: true,
          promoted
        };
      });

      res.json(result);
    } catch (error) {
      next(error);
    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }
);

router.get('/:eventId/registrations', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.eventId)) {
      throw httpError(400, 'Invalid event ID.');
    }
    const registrations = await Registration.find({ event: req.params.eventId }).sort({ createdAt: 1 });
    res.json(registrations);
  } catch (error) {
    next(error);
  }
});
module.exports = router;

