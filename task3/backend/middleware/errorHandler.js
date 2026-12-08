export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = Number(error.statusCode ?? error.status);
  if (error.code === 11000) status = 409;
  if (error.name === 'ValidationError' || error.name === 'CastError' || error.type === 'entity.parse.failed') {
    status = 400;
  }
  if (!Number.isInteger(status) || status < 400 || status > 599) status = 500;

  const message = status >= 500
    ? 'Internal server error.'
    : error.message || 'Request could not be completed.';

  return res.status(status).json({ success: false, message });
}
