const AuditLog = require('../models/AuditLog');

exports.getAudit = async (req, res) => {
  try {
    const { page = 1, limit = 25, eventType, userId, from, to } = req.query;
    const q = {};
    if (eventType) q.eventType = eventType;
    if (userId) q.user = userId;
    if (from || to) q.timestamp = {};
    if (from) q.timestamp.$gte = new Date(from);
    if (to) q.timestamp.$lte = new Date(to);

    const skip = (Math.max(1, page) - 1) * limit;
    const items = await AuditLog.find(q).sort({ timestamp: -1 }).skip(skip).limit(parseInt(limit)).populate('user', 'name email');
    const total = await AuditLog.countDocuments(q);
    res.json({ total, page: parseInt(page), limit: parseInt(limit), items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSummary = async (req, res) => {
  try {
    // simple summary: counts by eventType in last 7 days
    const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7);
    const agg = await AuditLog.aggregate([
      { $match: { timestamp: { $gte: since } } },
      { $group: { _id: '$eventType', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    res.json({ summary: agg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.syncSkillsToUsers = async (req, res) => {
  try {
    const Skill = require('../models/Skill');
    const User = require('../models/User');
    const skills = await Skill.find().lean();
    let synced = 0;
    for (const s of skills) {
      if (!s.owner) continue;
      const r = await User.updateOne({ _id: s.owner }, { $addToSet: { skills: s._id } });
      if (r.modifiedCount || r.upsertedCount) synced++;
    }
    res.json({ message: 'Sync complete', totalSkills: skills.length, synced });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
