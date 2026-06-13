const stringSimilarity = require('string-similarity');
const News = require('../../models/News');

class DeduplicationService {
  constructor() {
    this.threshold = 0.85;
  }

  /**
   * Check if an article is a duplicate based on URL, exact title, or fuzzy title.
   * @param {Object} articleData - The parsed article data
   * @returns {Promise<boolean>} - True if duplicate, false otherwise
   */
  async isDuplicate(articleData) {
    try {
      // 1. URL Match (Exact)
      if (articleData.url) {
        const urlExists = await News.exists({ url: articleData.url });
        if (urlExists) return true;
      }

      // 2. Title Match (Exact)
      if (articleData.title) {
        const titleExists = await News.exists({ title: articleData.title });
        if (titleExists) return true;
      }

      // 3. Fuzzy Title Match
      // Only compare against recent articles (e.g., last 2 days) to improve performance and avoid false positives across years
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

      const recentArticles = await News.find({ 
        publishedAt: { $gte: twoDaysAgo } 
      }).select('title').lean();

      if (recentArticles.length > 0) {
        const titles = recentArticles.map(a => a.title);
        if (articleData.title && titles.length > 0) {
          const match = stringSimilarity.findBestMatch(articleData.title, titles);
          if (match.bestMatch.rating >= this.threshold) {
            return true;
          }
        }
      }

      return false;
    } catch (error) {
      console.error(`Error in deduplication service: ${error.message}`);
      // If error occurs, assume not duplicate to avoid dropping data
      return false; 
    }
  }
}

module.exports = new DeduplicationService();
