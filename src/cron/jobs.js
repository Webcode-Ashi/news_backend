const cron = require('node-cron');
const newsAggregator = require('../services/newsAggregator');
const trendingService = require('../services/trendingService');
const heroService = require('../services/heroService');
const aiService = require('../services/aiService');
const News = require('../models/News');

const initCronJobs = () => {
  // Every 10 Minutes: Fetch breaking news
  cron.schedule('*/10 * * * *', async () => {
    console.log('Cron [10m]: Fetching breaking news...');
    await newsAggregator.fetchNewsData('top');
  });

  // Every 15 Minutes: Fetch all categories
  cron.schedule('*/15 * * * *', async () => {
    console.log('Cron [15m]: Fetching all categories...');
    await newsAggregator.fetchAllSources();
  });

  // Every 30 Minutes: Update trending and process AI
  cron.schedule('*/30 * * * *', async () => {
    console.log('Cron [30m]: Updating trending and processing AI...');
    await trendingService.updateTrendingArticles();
    
    // Background AI processing for new articles
    const unprocessedArticles = await News.find({ aiProcessed: false }).limit(20);
    for (const article of unprocessedArticles) {
      const aiData = await aiService.processArticle(article.content);
      if (aiData) {
        article.aiSummary = aiData.aiSummary;
        article.shortSummary = aiData.shortSummary;
        article.keyTakeaways = aiData.keyTakeaways;
        article.whyItMatters = aiData.whyItMatters;
        article.tags = aiData.tags;
        article.aiProcessed = true;
        await article.save();
      }
    }
  });

  // Daily at Midnight: Cleanup old data & recalculate hero stories
  cron.schedule('0 0 * * *', async () => {
    console.log('Cron [Daily]: Cleanup & recalculate hero stories...');
    
    // Delete articles older than 30 days to save space
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    await News.deleteMany({ publishedAt: { $lt: thirtyDaysAgo } });

    // Recalculate hero story
    await heroService.updateHeroStory();
  });

  console.log('Cron jobs initialized successfully.');
};

module.exports = initCronJobs;
