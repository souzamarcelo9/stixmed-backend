const Vendas = require('../models/vendas.model');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Revendedor = require('../models/revendedor.model'); // Necessário para buscar o ID do Revendedor

/**
 * Helper para buscar o idRevendedor a partir do idUsuario
 */
async function getRevendedorId(idUsuario) {
    const revendedor = await Revendedor.getRevendedorByUserId(idUsuario);
    if (!revendedor) {
        throw new Error('Revendedor não encontrado para o usuário logado.');
    }
    return revendedor.idRevendedor;
}

exports.getVendasByIdRevendedor = async (req, res) => {
  // A rota foi alterada para ser chamada sem o ID na URL. 
  // Usamos req.userId do token (verificar a nova rota)
  const idUsuarioLogado = req.userId;

  try {
    const idRevendedor = await getRevendedorId(idUsuarioLogado);
    
    const vendas = await Vendas.getVendasByIdRevendedor(idRevendedor);

     if (vendas.length === 0)
      return res.status(200).json({ vendas: [] });
    
    res.status(200).json( {vendas: vendas});

  } catch (err) {
    console.error('Erro ao buscar vendas:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

exports.getComissoesByIdRevendedor = async (req, res) => {
  // A rota foi alterada para ser chamada sem o ID na URL. 
  // Usamos req.userId do token (verificar a nova rota)
  const idUsuarioLogado = req.userId;

  try {
    const idRevendedor = await getRevendedorId(idUsuarioLogado);
    
    const comissoes = await Vendas.getComissoesByIdRevendedor(idRevendedor);

     if (comissoes.length === 0)
      return res.status(200).json({ comissoes: [] });
    
    res.status(200).json( {comissoes: comissoes});

  } catch (err) {
    console.error('Erro ao buscar comissões:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

