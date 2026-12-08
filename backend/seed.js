require('dotenv').config();
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const seedDatabase = async () => {
  await connectDB();
  const doctors = [
    { name: 'Dr. Aarav Mehta', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Priya Patel', specialization: 'Dermatology', consultationFee: 400, isAvailable: true },
    { name: 'Dr. Rohan Desai', specialization: 'General Medicine', consultationFee: 300, isAvailable: false },
  ];
  for (const doc of doctors) {
    await Doctor.findOneAndUpdate({ name: doc.name }, doc, { upsert: true, new: true, runValidators: true });
  }
  const doctorPasswordHash = await bcrypt.hash('Doctor@123', 10);
  await User.findOneAndUpdate(
    { email: 'doctor@medislot.com' },
    { name: 'Dr. Aarav Mehta', email: 'doctor@medislot.com', password: doctorPasswordHash, phone: '9876543210', role: 'doctor' },
    { upsert: true, new: true, runValidators: true }
  );
  console.log('[SEED] Doctors and sample doctor user seeded successfully.');
  process.exit(0);
};

seedDatabase();

