// ...existing code...
const User = require('../models/User');

exports.authenticate = async (req, res, next) => {
  const header = req.headers.authorization || req.headers.Authorization;
  if (!header) return res.status(401).json({ error: 'Missing authorization header' });

  try {
    const token = header.startsWith('Bearer ') ? header.slice(7) : header;
    if (!token) return res.status(401).json({ error: 'Missing token' });

    // decode "userId:role" encoded in base64 (legacy method)
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [userId, role] = decoded.split(':');
    if (!userId) return res.status(401).json({ error: 'Invalid token format' });

    const user = await User.findById(userId);
    if (!user) return res.status(401).json({ error: 'Invalid token - user not found' });

    // optionally attach role from token if needed
    user._tokenRole = role;
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

exports.requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  // prefer real role on user document, fallback to token role
  const role = req.user.role || req.user._tokenRole;
  if (role !== 'admin') return res.status(403).json({ error: 'Admin role required' });
  next();
};
// ...existing code...