// routes/pagamento.js
const express = require('express');
const router = express.Router();
const pagamentoController = require('../controllers/pagamento.controller');

// Rota para gerar Pix (agora mais clara)
router.post('/pix/gerar', pagamentoController.gerarPix);

// Rota para gerar Boleto
router.post('/boleto/criar', pagamentoController.gerarBoleto);

// Rota para gerar Cartão (Stripe)
router.post('/pagamento_cartao', pagamentoController.gerarPagtoStripe);

module.exports = router;