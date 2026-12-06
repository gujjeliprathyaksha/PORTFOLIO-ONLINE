const mongoose = require('mongoose');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

function errorHandler(err, _req, res, _next) {
  let error = err;

  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    error = new ApiError(413, 'FILE_TOO_LARGE', 'Uploaded file exceeds the maximum allowed size');
  } else if (error instanceof multer.MulterError) {
    error = new ApiError(400, 'INVALID_MULTIPART_REQUEST', 'Multipart upload request is invalid');
  } else if (error.type === 'entity.too.large') {
    error = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body exceeds the maximum allowed size');
  } else if (error.type === 'entity.parse.failed') {
    error = new ApiError(400, 'VALIDATION_ERROR', 'Request body must be valid JSON');
  } else if (error.message === 'Origin is not allowed by CORS') {
    error = new ApiError(403, 'CORS_ORIGIN_DENIED', 'Origin is not allowed');
  } else if (error.isJoi || error.name === 'ValidationError' && error.isJoi) {
    error = new ApiError(
      400,
      'VALIDATION_ERROR',
      'Request validation failed',
      error.details.map((detail) => ({
        message: detail.type,
        path: detail.path,
      })),
    );
  } else if (error instanceof mongoose.Error.ValidationError) {
    error = new ApiError(
      400,
      'VALIDATION_ERROR',
      'Data validation failed',
      Object.values(error.errors).map((fieldError) => ({
        path: fieldError.path,
        message: fieldError.message,
      })),
    );
  } else if (error.code === 11000) {
    error = new ApiError(409, 'CONFLICT', 'A record with that value already exists');
  } else if (error instanceof mongoose.Error.CastError && error.kind === 'ObjectId') {
    error = new ApiError(400, 'INVALID_OBJECT_ID', 'The supplied ID is invalid');
  } else if (!(error instanceof ApiError)) {
    const errorName = error.name;
    error = new ApiError(500, 'INTERNAL_SERVER_ERROR', 'An unexpected error occurred');
    console.error('Unhandled API error:', errorName);
  }

  const body = {
    success: false,
    error: {
      code: error.code,
      message: error.message,
    },
  };

  if (error.details !== undefined) {
    body.error.details = error.details;
  }

  return res.status(error.statusCode).json(body);
}

module.exports = errorHandler;
