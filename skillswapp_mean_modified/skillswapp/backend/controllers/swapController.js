const SwapRequest = require('../models/SwapRequest');
const Skill = require('../models/Skill');

exports.createSwap = async (req, res) => {
  try {
    const { skillId } = req.body;
    // derive requester from authenticated user if available
    const requesterId = req.user ? String(req.user._id) : req.body.requesterId;
    const skill = await Skill.findById(skillId).populate('owner', 'name email');
    if (!skill) return res.status(404).json({ error: 'Skill not found' });
    if (!skill.available) return res.status(400).json({ error: 'Skill not available' });

    const swap = new SwapRequest({ skill: skill._id, skillTitle: skill.title, owner: skill.owner._id, requester: requesterId });
    await swap.save();

    // Add this skill title to the requester's wantedSkills list (so it appears in their dashboard)
    try {
      const User = require('../models/User');
      if (requesterId) {
        await User.findByIdAndUpdate(requesterId, { $addToSet: { wantedSkills: skill.title } });
      }
    } catch (e) {
      console.error('Failed to add wanted skill to user:', e && e.message ? e.message : e);
    }

    // emit socket notification to owner (if io available)
    const io = req.app.get('io');
    if (io) {
      io.to('user_' + String(skill.owner._id)).emit('swap_request', { swap });
      io.to('admins').emit('swap_request', { swap });
    }

    if (req.logActivity) req.logActivity({ eventType: 'swap.request', userId: requesterId, targetType: 'SwapRequest', targetId: swap._id, details: { skill: skill.title } });

    res.json({ message: 'Swap request created', swap });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSwaps = async (req, res) => {
  try {
    const swaps = await SwapRequest.find().sort({ createdAt: -1 }).populate('skill owner requester', 'title name email');
    res.json(swaps);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateSwap = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'accept' or 'decline'
    const swap = await SwapRequest.findById(id).populate('skill owner requester');
    if (!swap) return res.status(404).json({ error: 'Swap not found' });

    if (action === 'accept') {
      swap.status = 'accepted';
      // mark skill unavailable
      await Skill.findByIdAndUpdate(swap.skill, { available: false });
    } else if (action === 'decline') {
      swap.status = 'declined';
    } else {
      return res.status(400).json({ error: 'Invalid action' });
    }
    swap.updatedAt = new Date();
    await swap.save();

    const io = req.app.get('io');
    if (io) {
      io.to('user_' + String(swap.requester._id)).emit('swap_update', { swap });
      io.to('user_' + String(swap.owner._id)).emit('swap_update', { swap });
      io.to('admins').emit('swap_update', { swap });
    }

    if (req.logActivity) req.logActivity({ eventType: 'swap.update', userId: req.user ? req.user._id : null, targetType: 'SwapRequest', targetId: swap._id, details: { action } });

    res.json({ message: 'Swap updated', swap });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
