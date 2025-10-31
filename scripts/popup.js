// /scripts/popup.js
// This script powers the popup.html page

document.addEventListener('DOMContentLoaded', () => {
    const ruleInput = document.getElementById('ruleInput');
    const saveRuleBtn = document.getElementById('saveRuleBtn');
    const statusMessage = document.getElementById('statusMessage');

    // Load the currently saved rule when the popup opens
    LocalMindAI.getRule().then(rule => {
        if (rule && rule !== "No rule has been set.") {
            ruleInput.value = rule;
        }
    });

    // Save the rule when the button is clicked
    saveRuleBtn.addEventListener('click', async () => {
        try {
            await LocalMindAI.saveRule(ruleInput.value);
            statusMessage.textContent = 'Rule saved successfully!';
            statusMessage.className = 'lm-status-message lm-success';
            setTimeout(() => {
                statusMessage.textContent = '';
                statusMessage.className = 'lm-status-message';
            }, 2000);
        } catch (error) {
            statusMessage.textContent = 'Error saving rule.';
            statusMessage.className = 'lm-status-message lm-error';
        }
    });
});