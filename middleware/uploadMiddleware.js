const multer = require('multer');
const path = require('path'); 
const fs = require('fs');


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '..', 'uploads', 'profile_pics');
    fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `user_${req.userId}_${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// ==========================================================
// === FILTRO DE ARQUIVO ATUALIZADO (A CORREÇÃO) ===
// ==========================================================
const fileFilter = (req, file, cb) => {
  // --- DEBUG ---
 // console.log('--- UPLOAD RECEBIDO ---');
 // console.log('Nome Original:', file.originalname);
 // console.log('MIME Type Recebido:', file.mimetype); 
  // --- FIM DEBUG ---

  // Checa a extensão do arquivo (mais confiável)
  const ext = path.extname(file.originalname).toLowerCase();
  
  // Lista de extensões de imagem permitidas
  const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

  // Lógica:
  // Aceita se a EXTENSÃO for de imagem
  // OU se o MIMETYPE começar com 'image/'
  if (allowedExts.includes(ext) || file.mimetype.startsWith('image/')) {
    // Se a extensão for válida OU o mimetype for de imagem, aceita.
    cb(null, true);
  } else {
    // Se ambos falharem, rejeita.
    console.log(`Upload Rejeitado: Extensão (${ext}) e MimeType (${file.mimetype}) não são de imagem.`);
    cb(new Error('Tipo de arquivo não suportado! Apenas imagens são permitidas.'), false);
  }
};
// ==========================================================

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter, // <-- Usa o novo filtro
  limits: { fileSize: 5 * 1024 * 1024 } // Limite de 5MB
});

// O nome 'profilePic' deve ser o mesmo usado no Flutter
module.exports = upload.single('profilePic');

