const Protocolo = require('../models/protocolo.model');
const utils = require('../util/util');
const Revendedor = require('../models/revendedor.model');
const { randomUUID } = require('crypto');

exports.getAll = async (req, res) => {  

  try {
    const protocols = await Protocolo.getAll();

     if (!protocols)
      return res.status(404).json({ error: 'Nenhum protocolo encontrado' });
    
    res.status(200).json( protocols);
  } catch (err) {
    console.error('Erro ao buscar protocolos:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// Rota: GET /:idRevendedor
exports.getProtocolsByRevendedor = async (req, res) => {
  try {
    // Pega o ID da URL
    const { idRevendedor } = req.params;

    // Pega o ID do usuário logado (do token) para segurança
    const idUsuarioLogado = req.userId;

    // Medida de segurança: Verifica se o revendedor que está sendo pedido
    // pertence ao usuário que está logado.
    const revendedorDoUsuario = await Revendedor.getRevendedorByUserId(idUsuarioLogado);
    
    // Compara o ID do revendedor do usuário logado com o ID pedido na URL
    if (!revendedorDoUsuario || revendedorDoUsuario.idRevendedor.toString() !== idRevendedor) {
      return res.status(403).json({ error: 'Acesso não autorizado a este revendedor.' });
    }

    // Se passou na verificação, busca os protocolos
    const protocolos = await Protocolo.getProtocolByRev(idRevendedor);
    
    res.status(200).json(protocolos);

  } catch (error) {
    console.error('Erro ao buscar protocolos por revendedor:', error);
    res.status(500).json({ error: 'Erro interno ao buscar protocolos.' });
  }
};
// ==========================================================

/**
 * Rota: POST /create
 * Cria um novo protocolo
 */
exports.create = async (req, res) => {
  // 1. Pega os dados do corpo da requisição (Flutter)
  const { dscAssunto } = req.body;
  
  // 2. Pega o ID do usuário logado (do middleware 'verifyToken')
  const idUsuarioLogado = req.userId;

  if (!dscAssunto) {
    return res.status(400).json({ error: 'O campo dscAssunto é obrigatório.' });
  }

  try {
    // 3. Busca o ID do revendedor usando o ID do usuário
    const revendedor = await Revendedor.getRevendedorByUserId(idUsuarioLogado);
    if (!revendedor) {
      return res.status(404).json({ error: 'Revendedor não encontrado.' });
    }

    // 4. Prepara os dados (Bugs 5 e 6)
    const newProtocol = {
      // Gera um número de protocolo único (ex: '20251109-A4B8')
      numeroProtocolo: `${new Date().toISOString().split('T')[0]}-${randomUUID().substring(0, 4).toUpperCase()}`,
      dscAssunto: dscAssunto,
      dtCriacao: new Date(), // O driver Node.js formata isso para o MariaDB
      status: "Aberto",
      idRevendedor: revendedor.idRevendedor
    };
    
    // 5. Salva no banco (chama seu model)
    const protocoloCriado = await Protocolo.create(newProtocol);

    res.status(201).json(protocoloCriado); // 201 = Created

  } catch (error) {
    console.error('Erro ao criar protocolo:', error);
    res.status(500).json({ error: 'Erro interno ao criar protocolo.' });
  }
};

/**
 * ✨ ROTA ATUALIZADA (GET /:idRevendedor) ✨
 * Agora suporta query params ?page= e ?limit=
 */
exports.getProtocolsByRevendedor = async (req, res) => {
  try {
    const { idRevendedor } = req.params;
    
    // Pega os parâmetros da query string (ex: ?page=1&limit=5)
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 5; // Padrão de 5 por página

    const result = await Protocolo.findPaginatedByIdRevendedor(idRevendedor, page, limit);

    res.status(200).json({
      protocolos: result.protocolos,
      totalItems: result.totalItems,
      totalPages: Math.ceil(result.totalItems / limit),
      currentPage: page,
    });
  } catch (error) {
    console.error('Erro ao buscar protocolos:', error);
    res.status(500).json({ error: 'Erro interno ao buscar protocolos.' });
  }
};
