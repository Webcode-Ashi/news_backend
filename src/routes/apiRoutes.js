const express = require('express');
const router = express.Router();
const newsController = require('../controllers/newsController');
const newsletterController = require('../controllers/newsletterController');
const authRoutes = require('./authRoutes');

// Auth
router.use('/auth', authRoutes);

// Homepage & specific sections
router.get('/home', newsController.getHomepage);
router.get('/latest-top10', newsController.getLatestTop10);
router.get('/hero', newsController.getHero);
router.get('/breaking', newsController.getBreaking);
router.get('/world-at-glance', newsController.getWorldAtAGlance);

// Search
router.get('/search', newsController.search);

// Category pages
router.get('/category/:category', newsController.getCategory);

// Single Article
router.get('/news/:slug', newsController.getArticleBySlug);
router.get('/news/:slug/perspectives', newsController.getPerspectives);

// Newsletter
router.post('/newsletter/subscribe', newsletterController.subscribe);

module.exports = router;
