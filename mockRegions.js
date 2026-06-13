require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const News = require('./src/models/News');

const run = async () => {
  try {
    await connectDB();
    const regions = ['India', 'US', 'China', 'Europe', 'Middle East'];
    
    for (const region of regions) {
      // Check if already exists
      const exists = await News.findOne({ countryRegion: region });
      if (!exists) {
        const mock = new News({
          title: `Breaking Updates from ${region} Today`,
          slug: `breaking-news-${region.toLowerCase().replace(' ', '-')}-${Date.now()}`,
          description: `Latest important developments and top headlines emerging from ${region}.`,
          content: `Full story content from ${region} covering political, economic, and social updates...`,
          source: 'Mock Aggregator',
          category: 'world',
          countryRegion: region,
          url: `https://mocknews.com/${region.toLowerCase().replace(' ', '-')}-${Date.now()}`,
          publishedAt: new Date(),
          editorialScore: 50,
          image: 'https://via.placeholder.com/600x400?text=News+' + region.replace(' ', '+')
        });
        await mock.save();
      }
    }
    console.log('Mock regional news inserted!');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};
run();
