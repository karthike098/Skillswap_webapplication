const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema({
  eventType: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  targetType: String,
  targetId: mongoose.Schema.Types.ObjectId,
  details: mongoose.Schema.Types.Mixed,
  ip: String,
  userAgent: String,
  timestamp: { type: Date, default: Date.now },
  meta: mongoose.Schema.Types.Mixed
});

// TTL index can be added later for retention: auditSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60*60*24*90 });

module.exports = mongoose.model('AuditLog', auditSchema);
