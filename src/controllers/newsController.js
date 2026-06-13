const News = require('../models/News');
const cacheService = require('../services/cacheService');
const aiService = require('../services/aiService');

exports.getHomepage = async (req, res) => {
  try {
    const cachedData = cacheService.get('homepage');
    if (cachedData) return res.json(cachedData);

    const [
      top10Latest,
      heroStory,
      breakingNews,
      trending,
      world,
      business,
      technology,
      politics,
      energy,
      gulf,
      china,
      africa,
      security,
      media,
      sports,
      entertainment
    ] = await Promise.all([
      News.find().sort({ publishedAt: -1 }).limit(10).lean(),
      News.findOne({ heroStory: true }).lean(),
      News.find({ category: 'breaking' }).sort({ publishedAt: -1 }).limit(5).lean(),
      News.find({ trending: true }).sort({ editorialScore: -1 }).limit(5).lean(),
      News.find({ category: 'world' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'business' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'technology' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'politics' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'energy' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'gulf' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'china' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'africa' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'security' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'media' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'sports' }).sort({ publishedAt: -1 }).limit(11).lean(),
      News.find({ category: 'entertainment' }).sort({ publishedAt: -1 }).limit(11).lean()
    ]);

    const data = {
      top10Latest, heroStory, breakingNews, trending,
      world, business, technology, politics, energy, gulf, china, africa, security, media, sports, entertainment
    };

    cacheService.set('homepage', data, 300); // 5 min cache
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLatestTop10 = async (req, res) => {
  try {
    const latest = await News.find().sort({ publishedAt: -1 }).limit(10).lean();
    res.json(latest);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getHero = async (req, res) => {
  try {
    const hero = await News.findOne({ heroStory: true }).lean();
    res.json(hero);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getBreaking = async (req, res) => {
  try {
    const breaking = await News.find({ category: 'breaking' }).sort({ publishedAt: -1 }).limit(10).lean();
    res.json(breaking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getWorldAtAGlance = async (req, res) => {
  try {
    const regions = ['India', 'US', 'China', 'Europe', 'Middle East'];
    const worldAtAGlance = {};

    await Promise.all(regions.map(async (region) => {
      const story = await News.findOne({ countryRegion: region }).sort({ publishedAt: -1 }).lean();
      worldAtAGlance[region.toLowerCase().replace(' ', '')] = story || null;
    }));

    res.json(worldAtAGlance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = { category: new RegExp(`^${category}$`, 'i') };

    const articles = await News.find(query)
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await News.countDocuments(query);

    res.json({
      articles,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getArticleBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const article = await News.findOneAndUpdate(
      { slug },
      { $inc: { views: 1 } },
      { new: true }
    ).lean();

    if (!article) return res.status(404).json({ error: 'Article not found' });

    // Fetch related articles based on tags or category
    let relatedArticles = [];
    if (article.tags && article.tags.length > 0) {
      relatedArticles = await News.find({
        _id: { $ne: article._id },
        tags: { $in: article.tags }
      }).limit(3).lean();
    }
    
    if (relatedArticles.length === 0) {
      relatedArticles = await News.find({
        _id: { $ne: article._id },
        category: article.category
      }).sort({ publishedAt: -1 }).limit(3).lean();
    }

    res.json({
      article,
      relatedArticles
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPerspectives = async (req, res) => {
  try {
    const { slug } = req.params;
    const article = await News.findOne({ slug });
    
    if (!article) return res.status(404).json({ error: 'Article not found' });
    
    // In our simplified plan, we just generate an AI summary live if it doesn't exist, 
    // or return what's in the DB.
    if (!article.aiProcessed) {
      const aiData = await aiService.processArticle(article.content);
      if (aiData) {
        Object.assign(article, aiData, { aiProcessed: true });
        await article.save();
      }
    }

    res.json({
      aiSummary: article.aiSummary,
      shortSummary: article.shortSummary,
      keyTakeaways: article.keyTakeaways,
      whyItMatters: article.whyItMatters,
      tags: article.tags
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.search = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);

    const results = await News.find(
      { $text: { $search: q } },
      { score: { $meta: "textScore" } }
    ).sort({ score: { $meta: "textScore" } }).limit(20).lean();

    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
