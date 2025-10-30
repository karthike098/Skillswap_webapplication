const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const userController = require('../controllers/userController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

router.get('/audit', authenticate, requireAdmin, adminController.getAudit);
router.get('/audit/summary', authenticate, requireAdmin, adminController.getSummary);

// admin maintenance: sync skills collection into user.skills arrays
router.post('/sync-skills', authenticate, requireAdmin, adminController.syncSkillsToUsers);

// Admin-only: create users (admins can create other admins via this endpoint)
router.post('/users', authenticate, requireAdmin, userController.createUser);

module.exports = router;
