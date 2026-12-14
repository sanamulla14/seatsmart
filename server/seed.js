require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  const email = 'demo@seatsmart.com';

  if (await User.findOne({ email })) {
    console.log('Demo user already exists.');
  } else {
    await User.create({
      name: 'Demo User',
      email,
      passwordHash: await bcrypt.hash('Demo@1234', 10),
    });
    console.log('Demo user created.');
  }

  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
