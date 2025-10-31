// /scripts/content.js
// --- PASTE OVER THE ENTIRE FILE ---

let currentFocusedElement = null;
let mainPanel = null;
// We can keep the default here, it will be overwritten.
let companyRule = "No rule set. Please set one in the extension popup.";

// 1. Listen for focus on text fields
document.addEventListener('focusin', (event) => {
  const target = event.target;
  // Make sure we're not focusing on an element *inside* our own panel
  if (!mainPanel || !mainPanel.contains(target)) {
    if (target.tagName === 'TEXTAREA' || target.isContentEditable) {
      currentFocusedElement = target;
      showMainPanel(target); // This is correct
    }
  }
});

// 2. Create and show the main UI panel
function showMainPanel(target) {
  if (!mainPanel) {
    mainPanel = document.createElement('div');
    mainPanel.className = 'lm-main-panel';
    // HTML will use the default 'companyRule' the first time.
    mainPanel.innerHTML = ` 
      <div class="lm-header">
        <img src="${chrome.runtime.getURL('icons/icon48.svg')}" class="lm-icon">
        <span class="lm-title">LocalMind AI</span>
        <button class="lm-close-btn">&times;</button>
      </div>
      <div class="lm-selected-text" style="display: none;"></div>
      <div class="lm-button-group">
        <button class="lm-action-btn" data-action="rephrase">Rephrase</button>
        <button class="lm-action-btn" data-action="proofread">Proofread</button>
        <button class="lm-action-btn" data-action="translate">Translate</button>
        <button class="lm-action-btn lm-analyze-btn" data-action="analyze">Analyze</button>
      </div>
      <div class="lm-rule-tooltip">
        <strong>Rule:</strong> ${companyRule.substring(0, 100)}...
      </div>
      <div class="lm-results-panel" style="display: none;"></div>
    `;
    document.body.appendChild(mainPanel);

    // Add event listeners (this only runs once, which is good)
    mainPanel.querySelector('.lm-close-btn').addEventListener('click', () => {
      mainPanel.style.display = 'none';
      mainPanel.querySelector('.lm-results-panel').style.display = 'none';
      mainPanel.querySelector('.lm-selected-text').style.display = 'none';
    });

    mainPanel.querySelector('.lm-button-group').addEventListener('click', handleActionClick);
  }
  
  // --- THIS IS THE NEW LOGIC ---
  // Hide old results
  mainPanel.querySelector('.lm-results-panel').style.display = 'none';
  mainPanel.querySelector('.lm-selected-text').style.display = 'none';

  // ALWAYS fetch the fresh rule before showing
  chrome.runtime.sendMessage({ type: "ANALYZE_RULE" }, (response) => {
    if (response.success && response.rule) {
      companyRule = response.rule; // Update the variable
    } else {
      companyRule = "No rule has been set."; // Fallback
    }
    
    // Find the rule tooltip in the panel and update its text *every time*
    const ruleTooltip = mainPanel.querySelector('.lm-rule-tooltip');
    if (ruleTooltip) {
      ruleTooltip.innerHTML = `<strong>Rule:</strong> ${companyRule.substring(0, 100)}...`;
    }

    // Now, show the panel *after* we've updated the rule
    mainPanel.style.display = 'block';
  });
  // --- END NEW LOGIC ---
}

// 3. Handle button clicks
async function handleActionClick(event) {
  if (!event.target.classList.contains('lm-action-btn')) return;
  if (!currentFocusedElement) return;

  const action = event.target.dataset.action;
  const text = currentFocusedElement.isContentEditable 
               ? currentFocusedElement.innerText 
               : currentFocusedElement.value;

  const selectedTextDiv = mainPanel.querySelector('.lm-selected-text');

  if (!text.trim()) {
    selectedTextDiv.innerText = 'Please select or type some text first.';
    selectedTextDiv.style.display = 'block';
    selectedTextDiv.classList.add('lm-error-text-italic');
    return;
  } else {
    selectedTextDiv.innerText = `"${text.substring(0, 200)}${text.length > 200 ? '...' : ''}"`;
    selectedTextDiv.style.display = 'block';
    selectedTextDiv.classList.remove('lm-error-text-italic');
  }

  showResult("Loading...", false, action); 

  // 4. Send message to the background script
  try {
    let messageType = '';
    switch (action) {
      case 'rephrase': messageType = 'REPHRASE'; break;
      case 'proofread': messageType = 'PROOFREAD'; break;
      case 'translate': messageType = 'TRANSLATE'; break;
      case 'analyze': messageType = 'ANALYZE'; break;
    }

    const response = await chrome.runtime.sendMessage({ type: messageType, text: text });

    if (response.success) {
      showResult(response.data, false, action);
    } else {
      showResult(`Error: ${response.error}`, true, action);
    }
  } catch (error) {
    showResult(`Error: ${error.message}`, true, action);
  }
}

// 5. Show the result from the AI
function showResult(content, isError, action) {
  const resultsPanel = mainPanel.querySelector('.lm-results-panel');
  resultsPanel.style.display = 'block';
  resultsPanel.innerHTML = ''; // Clear previous results

  if (isError) {
    resultsPanel.innerHTML = `<div class="lm-error-text">${content}</div>`;
    return;
  }
  
  if (content === "Loading...") {
     resultsPanel.innerHTML = `<div class="lm-loading-text">${content}</div>`;
     return;
  }

  // Check if content looks like a numbered list (from Rephrase)
  const isList = content.trim().startsWith('1.');

  if (isList && action === 'rephrase') {
    // --- MULTIPLE OPTION UI ---
    const options = content.split('\n').filter(line => line.trim().length > 0);
    
    options.forEach(optionText => {
      const item = document.createElement('div');
      item.className = 'lm-option-item';

      const textSpan = document.createElement('span');
      textSpan.className = 'lm-option-text';
      textSpan.innerText = optionText;
      
      const replaceBtn = document.createElement('button');
      replaceBtn.className = 'lm-replace-btn lm-replace-option-btn';
      replaceBtn.innerText = 'Use this';
      
      replaceBtn.onclick = () => {
        const cleanText = optionText.replace(/^\d+\.\s*/, ''); 
        if (currentFocusedElement.isContentEditable) {
          currentFocusedElement.innerText = cleanText;
        } else {
          currentFocusedElement.value = cleanText;
        }
        mainPanel.style.display = 'none';
      };

      item.appendChild(textSpan);
      item.appendChild(replaceBtn);
      resultsPanel.appendChild(item);
    });
  } else {
    // --- SINGLE OPTION UI (Proofread, Translate, Analyze) ---
    const p = document.createElement('p');
    p.innerText = content; // Use innerText to preserve line breaks
    resultsPanel.appendChild(p);

    // Only show "Replace Text" for Proofread and Translate
    if (currentFocusedElement && (action === 'proofread' || action === 'translate')) {
      const replaceBtn = document.createElement('button');
      replaceBtn.className = 'lm-replace-btn';
      replaceBtn.innerText = 'Replace Text';
      replaceBtn.onclick = () => {
        if (currentFocusedElement.isContentEditable) {
          currentFocusedElement.innerText = content;
        } else {
          currentFocusedElement.value = content;
        }
        mainPanel.style.display = 'none'; 
      };
      resultsPanel.appendChild(replaceBtn);
    }
  }
}