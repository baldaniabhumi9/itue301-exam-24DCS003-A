export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors ?? {})
      .map((item) => `${item.path}: ${item.message}`);
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors,
    });
  }

  if (error.code === 11000) {
    const message = error.keyPattern?.email
      ? 'An account with this email already exists.'
      : error.keyPattern?.appointmentNo
        ? 'An appointment with this reference already exists.'
        : 'A record with these values already exists.';
    return res.status(409).json({ success: false, message });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${error.path || 'a field'}.`,
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body contains invalid JSON.' });
  }

  let status = Number(error.statusCode ?? error.status);
  if (!Number.isInteger(status) || status < 400 || status > 599) status = 500;

  const message = status >= 500
    ? 'Internal server error.'
    : error.message || 'Request could not be completed.';

  return res.status(status).json({ success: false, message });
}
