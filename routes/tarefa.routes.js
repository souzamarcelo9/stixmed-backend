const express = require('express');
const router = express.Router();
const controller = require('../controllers/tarefa.controller');
const authMiddleware = require('../middleware/authMiddleware');

// Rota principal: GET /api/tarefas
// Protegida para sabermos quem está logado
router.get(
  '/',
  authMiddleware.verifyToken,
  controller.getMinhasTarefas
);

module.exports = router;

