const express = require('express');
const router = express.Router();
const skillController = require('../controllers/skillController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

router.post('/', skillController.createSkill);
router.get('/', skillController.getSkills);
// Require authentication for proposing swaps so requester is known
router.post('/swap', authenticate, skillController.swapSkill);
router.get('/swap-requests', authenticate, requireAdmin, skillController.getSwapRequests);

module.exports = router;