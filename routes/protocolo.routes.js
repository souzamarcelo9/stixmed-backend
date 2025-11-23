
// ==== routes/vendas.routes.js ====
const express = require('express');
const router = express.Router();
const controller = require('../controllers/protocolo.controller');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', controller.getAll);
router.get('/:idRevendedor', 
              authMiddleware.verifyToken,
              controller.getProtocolsByRevendedor
            );

// --- ROTA ATUALIZADA ---
// Adicione o 'verifyToken' para proteger a rota e pegar o req.userId
router.post(
  '/create',
  authMiddleware.verifyToken,
  controller.create
);

module.exports = router;