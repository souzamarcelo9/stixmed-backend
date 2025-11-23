
// ==== routes/user.routes.js ====
const express = require('express');
const router = express.Router();
const controller = require('../controllers/user.controller');
const authMiddleware = require('../middleware/authMiddleware');

// Buscar usuário por username
router.get('/:username', controller.getUserByUsername);
// Rota para criar um novo usuário
// Ela é protegida por DUAS camadas de middleware:
// 1. verifyToken: Garante que o usuário está logado
// 2. isAdmin: Garante que o usuário logado é um 'dba'
router.post(
  '/create', 
  authMiddleware.verifyToken, 
  authMiddleware.isAdmin, 
  controller.createUser
);

module.exports = router;