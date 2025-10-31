// /scripts/background.js
// --- PASTE OVER THE ENTIRE FILE ---

// Import the AI logic from Developer 2
importScripts('ai_logic.js');

// Listen for messages from content.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Use an async function to handle the AI calls
  const handleRequest = async () => {
    try {
      // --- NEW ---
      // Get the rule *once* at the start, as multiple actions might need it.
      const rule = await LocalMindAI.getRule(); 
      // --- END NEW ---

      switch (request.type) {
        case 'ANALYZE_RULE':
          // We can just return the rule we already fetched
          return { success: true, rule: rule };

        case 'REPHRASE':
          // --- THIS IS THE FIX ---
          // Use the 'rule' as the tone, instead of hard-coding "formal"
          // Add a fallback in case no rule is set.
          const tone = (rule && rule !== "No rule has been set.") ? rule : "neutral";
          const rephrasedText = await LocalMindAI.rephraseText(request.text, tone);
          // --- END FIX ---
          return { success: true, data: rephrasedText };
        
        case 'PROOFREAD':
          const proofreadText = await LocalMindAI.proofreadText(request.text);
          return { success: true, data: proofreadText };

        case 'TRANSLATE':
          const translatedText = await LocalMindAI.translateText(request.text, 'Spanish');
          return { success: true, data: translatedText };

        case 'ANALYZE':
          // This function already uses getRule() internally, so it's fine.
          const analysis = await LocalMindAI.analyzeWithCustomRule(request.text);
          return { success: true, data: analysis };

        default:
          return { success: false, error: 'Unknown request type' };
      }
    } catch (error) {
      console.error('Error in background script:', error);
      return { success: false, error: error.message };
    }
  };

  // Call the async function and return true to indicate we will send a response
  handleRequest().then(sendResponse);
  return true;
});