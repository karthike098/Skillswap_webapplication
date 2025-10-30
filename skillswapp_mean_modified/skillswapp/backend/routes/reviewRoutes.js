const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { authenticate } = require('../middleware/authMiddleware');

// public read
router.get('/', reviewController.getReviews);
// authenticated users can post reviews
router.post('/', authenticate, reviewController.createReview);

module.exports = router;
