require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Event = require('./models/Event');
const Registration = require('./models/Registration');
const eventsRouter = require('./routes/events');
const authRouter = require('./routes/auth');
const requireAuth = require('./middleware/auth');

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET in server/.env (see .env.example).');
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/events', requireAuth, eventsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.use((error, req, res, next) => {
  let status = error.status;
  let message = error.message;

  if (error.code === 11000) {
    status = 409;
    message = 'This email is already registered for the event.';
  } else if (error.name === 'ValidationError') {
    status = 400;
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid input.';
  }

  if (!Number.isInteger(status) || status < 400 || status > 599) {
    status = 500;
  }

  if (status >= 500) {
    console.error(error);
    message = 'Internal server error.';
  }

  res.status(status).json({ error: message || 'Request failed.' });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    // Ensure the unique registration index exists before accepting requests.
    await Promise.all([Event.init(), Registration.init()]);

    app.listen(5000, () => {
      console.log('Running on 5000');
    });
  })
  .catch((error) => {
    console.error('DB error:', error.message);
  });