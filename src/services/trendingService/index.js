const News = require('../../models/News');

class TrendingService {
  /**
   * Recalculates the trending status for articles.
   * Based on views and freshness.
   */
  async updateTrendingArticles() {
    try {
      // Reset all current trending
      await News.updateMany({ trending: true }, { $set: { trending: false } });

      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

      // Find top 15 most viewed articles in the last 48 hours
      const trendingArticles = await News.find({
        publishedAt: { $gte: twoDaysAgo }
      })
      .sort({ views: -1, editorialScore: -1 })
      .limit(15);

      if (trendingArticles.length > 0) {
        const ids = trendingArticles.map(a => a._id);
        await News.updateMany(
          { _id: { $in: ids } },
          { $set: { trending: true }, $inc: { editorialScore: 50 } } // Boost editorial score for trending
        );
      }
      
      console.log(`Updated ${trendingArticles.length} trending articles.`);
    } catch (error) {
      console.error(`Error updating trending articles: ${error.message}`);
    }
  }
}

module.exports = new TrendingService();
