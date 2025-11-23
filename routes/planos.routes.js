
// ==== routes/planos.routes.js ====
const express = require('express');
const router = express.Router();
const controller = require('../controllers/tiposPlano.controller');

router.get('/', controller.getAll);
router.get('/:idPlano', controller.getPlanosById);
router.get('/texts/:plan', controller.getPlanByName);

module.exports = router;