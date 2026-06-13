const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Request magic link
router.post('/login', authController.login);

// Verify magic link
router.post('/verify', authController.verify);

module.exports = router;
