const Skill = require('../models/Skill');
const User = require('../models/User');

// In-memory swap requests queue (simple implementation)
const swapRequests = [];

exports.createSkill = async (req, res) => {
  try {
    const { title, description, category, owner } = req.body;
    if (!title || !owner) return res.status(400).json({ error: 'Title and owner are required' });
    const skill = new Skill({ title, description, category, owner, available: true });
    await skill.save();
    // attach skill to owner's profile
    try {
      await User.findByIdAndUpdate(owner, { $push: { skills: skill._id } });
    } catch (e) {
      // non-fatal: continue
      console.error('Failed to attach skill to user:', e && e.message ? e.message : e);
    }
  if (req.logActivity) req.logActivity({ eventType: 'skill.create', userId: owner, targetType: 'Skill', targetId: skill._id, details: { title } });
    const populated = await Skill.findById(skill._id).populate('owner', 'name email');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getSkills = async (req, res) => {
  try {
    const q = req.query.q;
    const filter = {};
    if (q) {
      const re = new RegExp(q, 'i');
      filter.$or = [ { title: re }, { category: re }, { description: re } ];
    }
    const skills = await Skill.find(filter).populate('owner', 'name email').sort({ createdAt: -1 });
    res.json(skills);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.swapSkill = async (req, res) => {
  // delegate to swapController.createSwap if available
  try {
    const swapController = require('./swapController');
    return swapController.createSwap(req, res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSwapRequests = async (req, res) => {
  try {
    const swapController = require('./swapController');
    return swapController.getSwaps(req, res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};