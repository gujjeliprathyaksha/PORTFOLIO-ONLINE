const geminiProvider = require('./geminiProvider');

function generate({ systemInstruction, messages, json, maxTokens }) {
  return geminiProvider.generate({
    systemInstruction,
    messages,
    json,
    maxTokens,
  });
}

module.exports = { generate };
