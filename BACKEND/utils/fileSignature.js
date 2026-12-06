const signatures = [
  {
    mimeType: 'image/jpeg',
    format: 'jpg',
    matches(buffer) {
      return buffer.length >= 3
        && buffer[0] === 0xff
        && buffer[1] === 0xd8
        && buffer[2] === 0xff;
    },
  },
  {
    mimeType: 'image/png',
    format: 'png',
    matches(buffer) {
      return buffer.length >= 8
        && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    },
  },
  {
    mimeType: 'image/webp',
    format: 'webp',
    matches(buffer) {
      return buffer.length >= 12
        && buffer.toString('ascii', 0, 4) === 'RIFF'
        && buffer.toString('ascii', 8, 12) === 'WEBP';
    },
  },
  {
    mimeType: 'application/pdf',
    format: 'pdf',
    matches(buffer) {
      return buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-';
    },
  },
];

function identifyFileSignature(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;
  return signatures.find((signature) => signature.matches(buffer)) || null;
}

function validateFileSignature(buffer, mimeType) {
  const signature = identifyFileSignature(buffer);
  return signature && signature.mimeType === mimeType ? signature : null;
}

module.exports = { identifyFileSignature, validateFileSignature };
