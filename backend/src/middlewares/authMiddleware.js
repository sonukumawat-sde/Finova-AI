import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, error: 'Not authorized, no token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.id).select('-password -__v');

    if (!user) {
      return res.status(401).json({ success: false, error: 'Not authorized, user no longer exists' });
    }

    if ((decoded.tv ?? 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({ success: false, error: 'Session revoked, please log in again' });
    }

    req.user = user;
    return next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError'
      ? 'Session expired, please log in again'
      : 'Not authorized, invalid token';
    return res.status(401).json({ success: false, error: message });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Forbidden: insufficient permissions' });
    }
    return next();
  };
};
