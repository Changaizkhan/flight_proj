class AppError extends Error {
  statusCode;
  isOperational;
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid field: ${err.path} with value ${err.value}`;
  }
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Authentication token signature is invalid. Please log in again.";
  }
  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication session has expired. Please log in again.";
  }
  if (err.code === 11e3) {
    statusCode = 400;
    const duplicatedField = Object.keys(err.keyValue || {})[0] || "field";
    message = `Duplicate entry error: The ${duplicatedField} already exists in our database.`;
  }
  console.error("[Error Handler Log]:", {
    message: err.message,
    stack: err.stack,
    name: err.name,
    code: err.code
  });
  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === "development" ? err.stack : void 0
  });
};
export {
  AppError,
  errorHandler
};
