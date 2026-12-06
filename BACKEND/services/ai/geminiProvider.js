const env = require('../../config/env');

const REFUSAL_TEXT = "I'm sorry, but I can't help with that request.";

async function generate({
  systemInstruction,
  messages,
  json = false,
  maxTokens = 1024,
}) {
  if (!env.geminiApiKey || !env.geminiModel) {
    throw new Error('Gemini API configuration is missing');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  const generationConfig = {
    temperature: 0.3,
    maxOutputTokens: maxTokens,
  };
  if (json) {
    generationConfig.responseMimeType = 'application/json';
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: messages.map(({ role, text }) => ({
            role,
            parts: [{ text }],
          })),
          generationConfig,
        }),
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      throw new Error(`Gemini request failed with status ${response.status}`);
    }

    const result = await response.json();
    const candidate = result && result.candidates && result.candidates[0];
    if (!result || result.promptFeedback?.blockReason || !candidate) {
      return REFUSAL_TEXT;
    }

    const answer = candidate.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim();
    return answer || REFUSAL_TEXT;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Gemini request timed out');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { generate };
