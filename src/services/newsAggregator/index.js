const axios = require('axios');
const News = require('../../models/News');
const deduplicationService = require('../deduplication');

class NewsAggregator {
  constructor() {
    this.guardianKey = process.env.GUARDIAN_API_KEY;
    this.currentsKey = process.env.CURRENTS_API_KEY;
    this.newsDataKey = process.env.NEWSDATA_API_KEY;
    this.gNewsKey = process.env.GNEWS_API_KEY;
  }

  // Calculate an initial editorial score based on source reputation and freshness
  calculateEditorialScore(sourceType, publishedAt) {
    let score = 0;
    
    // Source reputation weight
    const sourceWeights = {
      'Guardian': 30,
      'Currents': 20,
      'GNews': 15,
      'NewsData': 10
    };
    score += (sourceWeights[sourceType] || 5);

    // Freshness weight (max 20 points for very recent)
    const hoursOld = (new Date() - new Date(publishedAt)) / (1000 * 60 * 60);
    if (hoursOld < 1) score += 20;
    else if (hoursOld < 4) score += 15;
    else if (hoursOld < 12) score += 10;
    else if (hoursOld < 24) score += 5;

    return score;
  }

  async fetchAndSave(articles, sourceType) {
    let savedCount = 0;
    for (const article of articles) {
      const isDup = await deduplicationService.isDuplicate(article);
      if (!isDup) {
        article.sourceType = sourceType;
        article.editorialScore = this.calculateEditorialScore(sourceType, article.publishedAt);
        try {
          const newArticle = new News(article);
          await newArticle.save();
          savedCount++;
        } catch (error) {
          console.error(`Error saving article ${article.slug}: ${error.message}`);
        }
      }
    }
    return savedCount;
  }

  // Example implementation for The Guardian
  async fetchGuardian(section = 'world') {
    if (!this.guardianKey) return 0;
    try {
      const response = await axios.get(`https://content.guardianapis.com/search`, {
        params: {
          'api-key': this.guardianKey,
          'section': section,
          'show-fields': 'headline,thumbnail,bodyText,byline',
          'page-size': 10
        }
      });
      
      const results = response.data.response.results;
      const formatted = results.map(item => ({
        title: item.webTitle,
        slug: item.id.replace(/\//g, '-'),
        description: item.fields?.bodyText?.substring(0, 200),
        content: item.fields?.bodyText,
        image: item.fields?.thumbnail,
        source: 'The Guardian',
        author: item.fields?.byline,
        category: section === 'environment' ? 'energy' : section,
        url: item.webUrl,
        publishedAt: new Date(item.webPublicationDate),
        countryRegion: 'Global' // Guardian is mostly global/UK, can be mapped better
      }));

      return await this.fetchAndSave(formatted, 'Guardian');
    } catch (error) {
      console.error(`Guardian fetch error: ${error.message}`);
      return 0;
    }
  }

  // Example implementation for NewsData.io
  async fetchNewsData(category = 'top') {
    if (!this.newsDataKey) return 0;
    try {
      const response = await axios.get(`https://newsdata.io/api/1/news`, {
        params: {
          apikey: this.newsDataKey,
          category: category,
          language: 'en'
        }
      });
      
      const results = response.data.results || [];
      const formatted = results.map(item => ({
        title: item.title,
        slug: item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').substring(0, 100) + '-' + Date.now(),
        description: item.description,
        content: item.content || item.description,
        image: item.image_url,
        source: item.source_id,
        author: item.creator ? item.creator[0] : 'Unknown',
        category: category === 'top' ? 'breaking' : category,
        url: item.link,
        publishedAt: new Date(item.pubDate),
        countryRegion: item.country ? item.country[0] : 'Global'
      }));

      return await this.fetchAndSave(formatted, 'NewsData');
    } catch (error) {
      console.error(`NewsData fetch error: ${error.message}`);
      return 0;
    }
  }

  // Fetch all sources orchestrator
  async fetchAllSources() {
    console.log('Starting fetch from all sources...');
    
    // Fetch Guardian categories
    const guardianWorld = await this.fetchGuardian('world');
    const guardianPolitics = await this.fetchGuardian('politics');
    const guardianBusiness = await this.fetchGuardian('business');
    const guardianTech = await this.fetchGuardian('technology');
    const guardianEnergy = await this.fetchGuardian('environment'); // Map to energy

    // Fetch NewsData categories
    const newsDataTop = await this.fetchNewsData('top');
    const newsDataBusiness = await this.fetchNewsData('business');
    const newsDataPolitics = await this.fetchNewsData('politics');
    
    const totalGuardian = guardianWorld + guardianPolitics + guardianBusiness + guardianTech + guardianEnergy;
    const totalNewsData = newsDataTop + newsDataBusiness + newsDataPolitics;

    console.log(`Saved: Guardian(${totalGuardian}), NewsData(${totalNewsData})`);
  }
}

module.exports = new NewsAggregator();
