const mongoose = require('mongoose');
require('dotenv').config();

async function testConnection() {
  const uri = process.env.MONGODB_URI;
  console.log('Connecting to:', uri);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log('Successfully connected to MongoDB');
    process.exit(0);
  } catch (err) {
    console.error('Failed to connect:', err.message);
    process.exit(1);
  }
}

testConnection();
