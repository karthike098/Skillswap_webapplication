const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authController = require('../controllers/authController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

router.post('/', userController.createUser);
router.get('/', userController.getUsers);
// profile for currently authenticated user (must be before the :id route)
router.get('/profile', authenticate, userController.getProfile);

router.get('/:id', userController.getUserById);

// auth
router.post('/register', authController.register);
router.post('/login', authController.login);

// admin-only: list all users with extended info
router.get('/admin/all', authenticate, requireAdmin, userController.getUsers);

module.exports = router;