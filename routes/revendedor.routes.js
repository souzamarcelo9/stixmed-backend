
// ==== routes/revendedor.routes.js ====
const express = require('express');
const router = express.Router();
const controller = require('../controllers/revendedor.controller');
const authMiddleware = require('../middleware/authMiddleware');
const uploadMiddleware = require('../middleware/uploadMiddleware');

// Buscar dados rvendedor
router.get(
  '/me',
  authMiddleware.verifyToken, // Protege a rota
  controller.getMeuPerfil
);

// Rota para ATUALIZAR os dados do perfil (requer login)
router.put(
  '/me',
  authMiddleware.verifyToken, // Protege a rota
  controller.updateMeuPerfil
);
// --- ✨ NOVA ROTA DE UPLOAD ---
router.post(
  '/request-termination',
  authMiddleware.verifyToken, // 1. Verifica quem é o usuário (adiciona req.userId)  
  controller.requestTermination  
);

router.post(
  '/upload-photo',
  authMiddleware.verifyToken, // 1. Verifica quem é o usuário (adiciona req.userId)
  uploadMiddleware,            // 2. Salva o arquivo no disco (adiciona req.file)
  controller.uploadProfilePic  // 3. Salva o caminho no banco
);
// --- ✨ NOVA ROTA DE RANKING ---
router.get(
  '/ranking',
  authMiddleware.verifyToken, // Protegida, pois precisamos saber "Sua Posição"
  controller.getRanking
);

// --- ✨ NOVAS ROTAS PROTEGIDAS PELO TOKEN (Metas e Campanhas) ✨ ---
// O controller não precisa do ID do revendedor na URL; ele é obtido internamente.
router.get(
    '/metas', 
    authMiddleware.verifyToken, 
    controller.getMetasRevendedor
);

router.get(
    '/campanhas', 
    authMiddleware.verifyToken, 
    controller.getCampanhas
);
// Use esta rota para buscar dados de um revendedor específico (ex: em histórico)
router.get(
    '/:userId', 
    authMiddleware.verifyToken, // Ainda deve ser protegida
    controller.getRevendedorByUserId
);

// --- ✨ NOVA ROTA DE PREFERÊNCIAS ---
router.put(
  '/preferencias',
  authMiddleware.verifyToken,
  controller.updatePreferencias
);

module.exports = router;
