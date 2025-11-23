const express = require('express');
const router = express.Router();
const controller = require('../controllers/webhook.controller'); // Ajustei o nome do controller

// Rota de webhook PÚBLICA para Desligamento de Revendedor (antiga)
router.post('/webhook', controller.handleWebhook); 

// --- ✨ ROTA DE ADESÃO DO PACIENTE 
router.post('/webhook-adesao', controller.handleZapSignAdesaoWebhook);

module.exports = router;
