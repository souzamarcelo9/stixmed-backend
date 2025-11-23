const jwt = require('jsonwebtoken');
const User = require('../models/user.model'); // Ajuste o caminho se necessário

// Middleware para verificar o Token
exports.verifyToken = (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Acesso negado. Nenhum token fornecido.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // --- DEBUG DETALHADO ---
    //console.log('--- DENTRO DO authMiddleware.verifyToken ---');
   // console.log('Token decodificado (payload):', decoded);
    // O payload DEVE ser algo como: { id: 1, username: 'algum-user', iat: ..., exp: ... }
    // --- FIM DO DEBUG ---

    // A LINHA MAIS IMPORTANTE:
    req.userId = decoded.id; // Isso está pegando 'id' do payload

    // Verificação extra
    if (req.userId) {
      console.log('SUCESSO no Middleware: req.userId definido como:', req.userId);
    } else {
      console.log('FALHA no Middleware: O token foi decodificado, mas "decoded.id" NÃO existe.');
    }
    // --------------------

    next();
  } catch (err) {
    console.log('ERRO no Middleware: Token inválido ou expirado.', err.message);
    res.status(401).json({ error: 'Token inválido.' });
  }
};

// Middleware para verificar se é Admin (DBA)
exports.isAdmin = async (req, res, next) => {
  try {
    //Este middleware DEPENDE que 'verifyToken' rode antes
    const user = await User.findById(req.userId); 
    
    if (user && user.role === 'dba') {
      next();
    } else {
      res.status(403).json({ error: 'Acesso negado. Requer privilégios de administrador.' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Erro ao verificar permissões de usuário.' });
  }
};
