
// ==== routes/vendas.routes.js ====
const express = require('express');
const router = express.Router();
const controller = require('../controllers/vendas.controller');
const authMiddleware = require('../middleware/authMiddleware'); // Importa o middleware

// Rota antiga: router.get('/:idRevendedor', controller.getVendasByIdRevendedor);
// Rota antiga: router.get('/comissoes/:idRevendedor', controller.getComissoesByIdRevendedor);

// --- ✨ NOVAS ROTAS PROTEGIDAS ✨ ---

// GET /api/vendas/mensais (Vendas do mês do usuário logado)
router.get(
    '/mensais', 
    authMiddleware.verifyToken, 
    controller.getVendasByIdRevendedor
);

// GET /api/vendas/comissoes-mensais (Comissões do mês do usuário logado)
router.get(
    '/comissoes-mensais', 
    authMiddleware.verifyToken, 
    controller.getComissoesByIdRevendedor
);

module.exports = router;