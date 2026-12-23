import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User';
import connectDB from '../config/database';
import bcrypt from 'bcryptjs';

async function resetAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const mongoUri = process.env.MONGODB_URI;
  if (!email || !password || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72 || !mongoUri) {
    throw new Error('Configure MONGODB_URI, ADMIN_EMAIL and a strong ADMIN_PASSWORD');
  }

  await connectDB();
  try {
    // updateOne skips the document password hashing hook.
    const result = await User.updateOne({ email, role: 'admin' }, {
      $set: { password: await bcrypt.hash(password, 10) },
      $unset: { resetPasswordToken: 1, resetPasswordExpire: 1, loginFailures: 1, lastLoginFailure: 1 },
      $inc: { sessionVersion: 1 }
    });
    if (!result.modifiedCount) throw new Error('The specified administrator account does not exist');
    console.log('Administrator password reset. Previous sessions were revoked.');
  } finally {
    await mongoose.disconnect();
  }
}

resetAdmin().catch(error => {
  console.error(error.name === 'Error' ? error.message : 'Administrator reset failed. Check database connectivity.');
  process.exitCode = 1;
});
