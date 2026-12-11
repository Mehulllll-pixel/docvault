const mongoose = require('mongoose');
const multer = require('multer');
const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Every error ends up here -> one consistent JSON shape
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let status = 500, message = 'Something went wrong on the server', details;

  if (err instanceof AppError) {
    status = err.statusCode; message = err.message; details = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400; message = 'Validation failed';
    details = Object.fromEntries(Object.entries(err.errors).map(([f, e]) => [f, e.message]));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400; message = `Invalid value for ${err.path}`;
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 10 MB)' : err.message;
  } else if (err.code === 11000) {
    status = 409; message = 'An account with this email already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'Request body is not valid JSON';
  }

  if (status === 500 && process.env.NODE_ENV !== 'test') console.error(err);
  res.status(status).json({ success: false, message, ...(details && { details }) });
}

module.exports = { notFound, errorHandler };