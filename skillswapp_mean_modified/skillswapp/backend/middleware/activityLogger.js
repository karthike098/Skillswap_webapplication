const AuditLog = require('../models/AuditLog');

async function writeAudit({ eventType, req, userId, targetType, targetId, details, meta }) {
  try {
    const entry = new AuditLog({
      eventType,
      user: userId || (req && req.user && req.user._id) || null,
      targetType: targetType || null,
      targetId: targetId || null,
      details: details || null,
      ip: req ? (req.headers['x-forwarded-for'] || req.connection.remoteAddress) : null,
      userAgent: req ? req.headers['user-agent'] : null,
      meta: meta || null
    });
    await entry.save();
  } catch (err) {
    // Logging should not crash the app
    console.error('Audit write failed', err.message);
  }
}

// Express middleware to attach a helper on req
function middleware(req, res, next) {
  req.logActivity = async (opts) => writeAudit(Object.assign({}, opts, { req }));
  next();
}

module.exports = { middleware, writeAudit };
