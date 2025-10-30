const Review = require('../models/Review');

exports.createReview = async (req, res) => {
  try {
    const { text, rating } = req.body;
    const review = new Review({ text, rating, user: req.user ? req.user._id : undefined, name: req.user ? req.user.name : req.body.name });
    await review.save();
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getReviews = async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 }).limit(50).lean();
    const avg = reviews.length ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length) : 0;
    res.json({ reviews, average: avg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
