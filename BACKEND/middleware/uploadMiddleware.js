const multer = require('multer');
const ApiError = require('../utils/ApiError');

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const memoryStorage = {
  _handleFile(_req, file, callback) {
    const maximumBytes = file.mimetype === 'application/pdf'
      ? 10 * 1024 * 1024
      : 5 * 1024 * 1024;
    const chunks = [];
    let size = 0;
    let exceededLimit = false;
    let callbackCalled = false;

    file.stream.on('data', (chunk) => {
      if (exceededLimit) return;
      size += chunk.length;
      if (size > maximumBytes) {
        exceededLimit = true;
        chunks.length = 0;
        callbackCalled = true;
        callback(new multer.MulterError('LIMIT_FILE_SIZE'));
        return;
      }
      chunks.push(chunk);
    });

    file.stream.on('error', (error) => {
      if (!callbackCalled) {
        callbackCalled = true;
        callback(error);
      }
    });

    file.stream.on('end', () => {
      if (!callbackCalled && !exceededLimit) {
        callbackCalled = true;
        callback(null, { buffer: Buffer.concat(chunks), size });
      }
    });
  },
  _removeFile(_req, file, callback) {
    delete file.buffer;
    callback(null);
  },
};

const uploadFile = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 1,
    parts: 2,
  },
  fileFilter(_req, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new ApiError(
        415,
        'UNSUPPORTED_FILE_TYPE',
        'Only JPEG, PNG, WebP, and PDF files are supported',
      ));
    }

    return callback(null, true);
  },
});

module.exports = uploadFile;
