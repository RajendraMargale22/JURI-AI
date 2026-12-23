import connectDB from '../config/database';
import User from '../models/User';
import dotenv from 'dotenv';

dotenv.config();

const createAdminUser = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (!adminEmail) throw new Error('Configure ADMIN_EMAIL');
    await connectDB();
    
    console.log('📝 Creating initial admin user...');
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminEmail });
    
    if (existingAdmin) {
      if (existingAdmin.role !== 'admin') throw new Error('The specified email belongs to a non-administrator account');
      console.log('Administrator account already exists');
      process.exit(0);
    }
    
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword || adminPassword.length < 12 || Buffer.byteLength(adminPassword, 'utf8') > 72) {
      throw new Error('Configure a strong ADMIN_PASSWORD between 12 characters and 72 UTF-8 bytes');
    }

    // Create admin user
    const adminUser = new User({
      name: 'System Administrator',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isEmailVerified: true,
      isActive: true
    });
    
    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
    process.exit(1);
  }
};

createAdminUser();
