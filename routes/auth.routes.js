const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

router.post('/login', authController.login);
// Rota para solicitar o código de redefinição
router.post('/forgot-password', authController.forgotPassword);
// Rota para redefinir a senha com o código
router.post('/reset-password', authController.resetPassword);
// --------------------

module.exports = router;