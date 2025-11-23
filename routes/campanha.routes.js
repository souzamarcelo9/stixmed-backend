// ==== routes/campanha.routes.js ====
const express = require('express');
const router = express.Router();
const controller = require('../controllers/campanha.controller');


router.get('/', controller.getAll);

module.exports = router;