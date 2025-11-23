const express = require('express');
const router = express.Router();
const controller = require('../controllers/webhook.controller');

// Rota para o Stripe (precisa de 'raw body' para verificar assinatura)
// Nota: O 'express.raw' deve ser configurado no seu server.js
router.post(
  '/stripe', 
  express.raw({type: 'application/json'}), 
  controller.handleStripeWebhook
);

// Rota para o BTG Pactual
router.post(
  '/btg', 
  controller.handleBtgWebhook
);

// Rota para o ZapSign (Contrato de ADESÃO do Paciente)
router.post(
  '/zapsign-adesao',
  controller.handleZapSignAdesaoWebhook
);

module.exports = router;
