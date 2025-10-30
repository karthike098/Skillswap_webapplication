const User = require('../models/User');
const bcrypt = require('bcrypt');

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    // Force role to 'user' on public registration to prevent admin self-registration
    const hashed = password ? await bcrypt.hash(password, 10) : undefined;
    const user = new User({ name, email, password: hashed, role: 'user', wantedSkills: req.body.wantedSkills || [] });
    await user.save();
    if (req.logActivity) req.logActivity({ eventType: 'user.register', targetType: 'User', targetId: user._id, details: { email } });
    res.status(201).json({ message: 'User registered', user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Very small token scheme: not JWT to keep dependencies small. Returns a simple token string containing user id.
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (!user.password) return res.status(401).json({ error: 'No password set for user' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });
    // Return a basic token: base64 of userId:role:timestamp
    const token = Buffer.from(`${user._id}:${user.role}:${Date.now()}`).toString('base64');
    if (req.logActivity) req.logActivity({ eventType: 'user.login', userId: user._id, details: { email } });
    res.json({ message: 'Login successful', token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
