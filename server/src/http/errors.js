/** An error with an HTTP status that is safe to show to the client. */
class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static validation(details) {
    return new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', details);
  }

  static unauthorized(message = 'Please sign in.') {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }

  static notFound(message = 'Not found.') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message) {
    return new ApiError(409, 'CONFLICT', message);
  }
}

/** Express error handler: every failure leaves the API in the same JSON shape. */
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    const { status, code, message, details } = err;
    return res.status(status).json({ error: { code, message, ...(details && { details }) } });
  }
  if (err.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' } });
  }
  if (err.type === 'entity.too.large') {
    return res
      .status(413)
      .json({ error: { code: 'BODY_TOO_LARGE', message: 'The request body is too large.' } });
  }

  console.error(err);
  return res
    .status(500)
    .json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' } });
}

module.exports = { ApiError, errorHandler };
