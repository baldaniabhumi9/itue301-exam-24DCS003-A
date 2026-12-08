import jwt from 'jsonwebtoken';

function unauthorized(res) {
  return res.status(401).json({ success: false, message: 'Authentication required.' });
}

export function authGuard(req, res, next) {
  const authorization = req.get('authorization') ?? '';
  const [scheme, token, ...extra] = authorization.split(/\s+/);

  if (scheme !== 'Bearer' || !token || extra.length > 0) {
    return unauthorized(res);
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (
      typeof payload !== 'object'
      || typeof payload.id !== 'string'
      || !['patient', 'doctor'].includes(payload.role)
    ) {
      return unauthorized(res);
    }

    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch {
    return unauthorized(res);
  }
}
