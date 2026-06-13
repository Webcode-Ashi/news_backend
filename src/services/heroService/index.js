const News = require('../../models/News');

class HeroService {
  /**
   * Selects the Hero story of the day.
   */
  async updateHeroStory() {
    try {
      // Clear current hero
      await News.updateMany({ heroStory: true }, { $set: { heroStory: false } });

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      // Hero story is chosen based on highest editorial score from the last 24 hours
      // It must also have an image
      const hero = await News.findOne({
        publishedAt: { $gte: yesterday },
        image: { $exists: true, $ne: null }
      })
      .sort({ editorialScore: -1, views: -1 });

      if (hero) {
        hero.heroStory = true;
        // Bump score massively to ensure it stays relevant for the day
        hero.editorialScore += 100; 
        await hero.save();
        console.log(`New Hero Story selected: ${hero.title}`);
      } else {
        console.log('No suitable Hero Story found today.');
      }
    } catch (error) {
      console.error(`Error updating hero story: ${error.message}`);
    }
  }
}

module.exports = new HeroService();
