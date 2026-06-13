require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const newsAggregator = require('./src/services/newsAggregator');
const heroService = require('./src/services/heroService');

const run = async () => {
  try {
    await connectDB();
    console.log('Database connected. Fetching latest news right now...');
    await newsAggregator.fetchAllSources();
    console.log('News fetched! Now selecting the Hero Story...');
    await heroService.updateHeroStory();
    console.log('All done! You can check Postman now.');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

run();
