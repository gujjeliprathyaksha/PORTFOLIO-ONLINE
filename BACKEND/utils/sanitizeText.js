const xss = require('xss');

function truncatePlainText(value, maximumLength) {
  let text = Array.from(value).slice(0, maximumLength).join('');
  const lastAmpersand = text.lastIndexOf('&');
  if (lastAmpersand > text.lastIndexOf(';')) {
    text = text.slice(0, lastAmpersand);
  }
  return text;
}

function sanitizeText(value, maximumLength = Infinity) {
  if (typeof value !== 'string') return value;
  const sanitized = xss(value, {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  }).replace(/&(?!#(?:\d+|x[a-f\d]+);|[a-z\d]+;)/gi, '&amp;');
  return Number.isFinite(maximumLength) && Array.from(sanitized).length > maximumLength
    ? truncatePlainText(sanitized, maximumLength)
    : sanitized;
}

function sanitizeLocalizedText(value, maximumLength = 5000) {
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([language, text]) => [
      language,
      sanitizeText(text, maximumLength),
    ]),
  );
}

module.exports = { sanitizeLocalizedText, sanitizeText };
