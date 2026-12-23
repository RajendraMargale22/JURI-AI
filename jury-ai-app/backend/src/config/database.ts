import mongoose from 'mongoose';
import dns from 'dns';

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jury-ai';
  if (uri.startsWith('mongodb+srv://')) {
    // Node's SRV resolver may be unavailable on local Windows installations.
    const servers = process.env.MONGODB_DNS_SERVERS ??
      (process.platform === 'win32' && process.env.NODE_ENV !== 'production' ? '8.8.8.8,8.8.4.4,1.1.1.1' : '');
    if (servers) dns.setServers(servers.split(',').map(value => value.trim()));
  }
  await mongoose.connect(uri, {
    dbName: 'jury-ai',
    family: 4,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000
  });
};

export default connectDB;
