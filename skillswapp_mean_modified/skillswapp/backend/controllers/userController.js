const User = require('../models/User');
const bcrypt = require('bcrypt');

exports.createUser = async (req, res) => {
  try {
    // Build payload from request but enforce role restrictions
    const payload = Object.assign({}, req.body);
    if (!req.user || req.user.role !== 'admin') {
      payload.role = 'user';
    }
    // Hash password if provided
    if (req.body.password) {
      payload.password = await bcrypt.hash(req.body.password, 10);
    }

    const user = new User({
      name: payload.name,
      email: payload.email,
      password: payload.password,
      role: payload.role || 'user',
      wantedSkills: payload.wantedSkills || []
    });
    await user.save();
    if (req.logActivity) req.logActivity({ eventType: 'user.create', targetType: 'User', targetId: user._id, details: { email: user.email } });
    res.status(201).json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().populate('skills');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('skills');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const user = await User.findById(req.user._id).populate('skills');
    if (!user) return res.status(404).json({ error: 'User not found' });
    // hide sensitive fields
    const safe = {
      id: user._id,
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      skills: user.skills || [],
      wantedSkills: user.wantedSkills || []
    };
    res.json(safe);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};