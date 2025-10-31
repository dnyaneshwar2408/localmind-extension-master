// /scripts/ai_logic.js
// --- PASTE OVER THE ENTIRE FILE ---

const LocalMindAI = {

  /**
   * Helper function to create a session and check if the AI is ready.
   * This now accepts an output language code (e.g., "en", "es").
   */
  async createSession(outputLanguage = "en") {
    try {
      const options = {
        expectedOutputs: [
          { type: "text", languages: [outputLanguage] } 
        ]
      };
      const availability = await LanguageModel.availability(options); 

      if (availability === "available" || availability === "downloadable") { 
        return await LanguageModel.create(options); 
      } else {
        console.error(`AI for language ${outputLanguage} is not available. Status:`, availability);
        return null;
      }
    } catch (error) {
      console.error("Error creating AI session:", error);
      return null;
    }
  },

  /**
   * Rephrases text using a specified tone.
   */
  async rephraseText(text, tone = "neutral") { // Changed default to neutral
    const session = await this.createSession(); 
    if (!session) return "Error: Could not create AI session.";

    try {
      // --- THIS PROMPT IS NEW AND MUCH STRICTER ---
      const prompt = `You are a rephrasing tool. Your task is to rewrite the given text in the specified tone.
Provide 3 alternative options.
IMPORTANT: Return ONLY a numbered list of the 3 options and nothing else. Do not add any conversational text, introduction, or conclusion.

TONE: "${tone}"
ORIGINAL TEXT: "${text}"`;
      
      const result = await session.prompt(prompt);
      return result; 
    } catch (error) {
      console.error("Error in rephraseText:", error);
      return "Error: Could not rephrase text.";
    }
  },

  /**
   * Proofreads text using the Proofreader API.
   */
  async proofreadText(text) {
    const session = await this.createSession(); 
    if (!session) return "Error: Could not create AI session.";

    try {
      // --- THIS PROMPT IS NEW AND STRICTER ---
      const prompt = `Proofread the following text. Return ONLY the corrected text and nothing else.
Original Text: "${text}"`;
      const result = await session.prompt(prompt);
      return result;
    } catch (error) {
      console.error("Error in proofreadText:", error);
      return "Error: Could not proofread text.";
    }
  },

  /**
   * Translates text into a specified language.
   */
  async translateText(text, language = "Spanish") {
    const langCode = language.toLowerCase() === "spanish" ? "es" : "en";
    const session = await this.createSession(langCode);
    if (!session) return "Error: Could not create AI session.";
    
    try {
      // --- THIS PROMPT IS NEW AND STRICTER ---
      const prompt = `Translate the following text to ${language}. Return ONLY the translation and nothing else.
Original Text: "${text}"`;
      const result = await session.prompt(prompt);
      return result;
    } catch (error) {
      console.error("Error in translateText:", error);
      return `Error: Could not translate to ${language}.`;
    }
  },

  /**
   * Saves a custom rule to local storage.
   */
  async saveRule(ruleText) {
    await chrome.storage.local.set({ companyRule: ruleText });
    console.log("Rule saved:", ruleText);
  },

  /**
   * Retrieves the custom rule from local storage.
   */
  async getRule() {
    const data = await chrome.storage.local.get("companyRule");
    return data.companyRule || "No rule has been set.";
  },

  /**
   * Analyzes text against the custom rule using the Prompt API.
   */
  async analyzeWithCustomRule(text) {
    const session = await this.createSession();
    if (!session) return "Error: Could not create AI session.";

    try {
      const rule = await this.getRule();
      if (rule === "No rule has been set.") {
        return "Cannot analyze: Please set a company rule first.";
      }
      
      const fullPrompt = `Based on the following rule: "${rule}". Please analyze this text: "${text}". Provide concise, actionable feedback for improvement. Do not add an introduction.`;
      
      const result = await session.prompt(fullPrompt);
      return result;
    } catch (error) {
      console.error("Error in analyzeWithCustomRule:", error);
      return "Error: Could not analyze the text.";
    }
  }
};