
// ==== routes/pacientes.routes.js ====
const express = require('express');
const router = express.Router();
const controller = require('../controllers/pacientes.controller');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', controller.listarPacientes);
router.get('/historico', controller.listarHistoricoCadastro);
router.post('/pre-cadastro', controller.preCadastrarPaciente);
router.get('/:idPaciente', controller.getPacienteById);
router.put('/:idPaciente', 
            authMiddleware.verifyToken,
            controller.updateEnderecoAndFinalizeSale);
router.put(
  '/detalhes/:id', 
  authMiddleware.verifyToken, 
  controller.updateDetalhes
);

module.exports = router;