const dns = require('dns');
const mongoose = require('mongoose');

// Some ISPs block the SRV DNS lookup that mongodb+srv:// needs,
// so we use Google and Cloudflare DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function connectDB(uri) {
  if (!uri) throw new Error('MONGO_URI is not set in .env');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}

module.exports = connectDB;