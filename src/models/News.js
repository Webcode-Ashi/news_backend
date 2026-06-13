const mongoose = require('mongoose');

const newsSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true },
  description: String,
  content: String,
  image: String,
  source: String,
  sourceType: String, // Guardian, Currents, GNews, NewsData
  author: String,
  category: { type: String, index: true },
  subCategory: String,
  country: String,
  countryRegion: String, // India, US, China, Europe, Middle East, Global
  url: { type: String, required: true, unique: true, index: true },
  publishedAt: { type: Date, index: true },
  
  // Semafor features
  heroStory: { type: Boolean, default: false },
  breakingNews: { type: Boolean, default: false },
  trending: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  
  // Metrics & Processing
  views: { type: Number, default: 0 },
  aiProcessed: { type: Boolean, default: false },
  editorialScore: { type: Number, default: 0 }, // freshness + source reputation + trending score
  
  // AI Generated fields (Single model used)
  aiSummary: String,       // 50-word summary
  shortSummary: String,    // 20-word summary
  keyTakeaways: [String],  // 5 bullet points
  whyItMatters: String,    // 2-3 paragraphs
  tags: [{ type: String, index: true }], // Auto-generated tags
  
  readingTime: Number,
}, {
  timestamps: true
});

// Index for search queries
newsSchema.index({ title: 'text', description: 'text', content: 'text' });

const News = mongoose.model('News', newsSchema);
module.exports = News;
