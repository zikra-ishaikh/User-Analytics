const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/analytics';

function connectDB() {
  console.log(`Analytics Backend: Attempting connection to MongoDB at: ${MONGODB_URI}`);
  
  mongoose.connect(MONGODB_URI)
    .then(() => {
      console.log('Analytics Backend: Connected to MongoDB successfully.');
    })
    .catch((err) => {
      console.error('\n========================================================================');
      console.error('ERROR: Analytics Backend failed to connect to MongoDB.');
      console.error('Details:', err.message);
      console.error('------------------------------------------------------------------------');
      console.error('HOW TO RESOLVE:');
      console.error('1. If you have Docker running, start a MongoDB container:');
      console.error('   docker run -d --name mongo-analytics -p 27017:27017 mongo');
      console.error('2. If you are using MongoDB Atlas, update MONGODB_URI in your backend/.env file:');
      console.error('   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/analytics');
      console.error('3. Make sure local MongoDB service is installed and started.');
      console.error('========================================================================\n');
    });

  const db = mongoose.connection;

  db.on('error', (err) => {
    console.error('Mongoose connection error:', err);
  });

  db.on('disconnected', () => {
    console.warn('Mongoose disconnected from MongoDB. Retrying to connect in 10s...');
    setTimeout(connectDB, 10000);
  });
}

module.exports = { connectDB };
