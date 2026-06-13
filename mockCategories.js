require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const News = require('./src/models/News');

const run = async () => {
  try {
    await connectDB();
    console.log('Connected to DB. Mocking categories...');

    const baseArticles = await News.find().limit(20).lean();
    
    if (baseArticles.length === 0) {
      console.log('No articles found to duplicate. Run forceFetch.js first.');
      process.exit(1);
    }

    const categoriesToMock = [
      'politics', 'business', 'technology', 'energy', 
      'gulf', 'china', 'africa', 'security', 'media', 'ceo signal'
    ];

    for (const category of categoriesToMock) {
      const existing = await News.countDocuments({ category });
      if (existing === 0) {
        console.log(`Mocking 5 articles for ${category}...`);
        for (let i = 0; i < 5; i++) {
          const articleToCopy = baseArticles[i % baseArticles.length];
          const newArticle = {
            ...articleToCopy,
            _id: new mongoose.Types.ObjectId(),
            category: category,
            slug: `${articleToCopy.slug}-${category}-${i}`,
            url: `${articleToCopy.url}?mock=${category}${i}`,
            title: `[${category.toUpperCase()}] ${articleToCopy.title}`,
          };
          await News.create(newArticle);
        }
      } else {
        console.log(`Category ${category} already has data.`);
      }
    }

    console.log('Finished mocking categories!');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
