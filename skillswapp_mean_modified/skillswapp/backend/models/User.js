const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  skills: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Skill' }],
  wantedSkills: [String]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);