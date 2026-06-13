const axios = require('axios');

class AIService {
  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY;
    this.modelUrl = 'https://openrouter.ai/api/v1/chat/completions';
    // Using a single free/cheap model as per updated requirements
    this.defaultModel = 'openai/gpt-4o-mini'; 
  }

  /**
   * Process a news article to generate summaries, takeaways, etc.
   * @param {string} content - The article content or description
   * @returns {Promise<Object>} - The generated AI data
   */
  async processArticle(content) {
    if (!content || content.length < 50) {
      return null;
    }

    const prompt = `
      You are an expert news editor. Analyze the following news article and provide a JSON response with exactly the following structure:
      {
        "aiSummary": "A 50-word summary of the article.",
        "shortSummary": "A 20-word very short summary.",
        "keyTakeaways": ["point 1", "point 2", "point 3", "point 4", "point 5"],
        "whyItMatters": "2-3 paragraphs explaining the significance of this news.",
        "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"]
      }
      
      Article content:
      ${content.substring(0, 4000)}
    `;

    try {
      const response = await axios.post(
        this.modelUrl,
        {
          model: this.defaultModel,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: "json_object" }
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'HTTP-Referer': 'http://localhost:3000', 
            'Content-Type': 'application/json'
          }
        }
      );

      const aiResponse = response.data.choices[0].message.content;
      return JSON.parse(aiResponse);
    } catch (error) {
      console.error(`Error in AI processing: ${error.message}`);
      return null;
    }
  }
}

module.exports = new AIService();
