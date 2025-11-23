const Tarefa = require('../models/tarefa.model');
const Revendedor = require('../models/revendedor.model'); // Precisamos dele para achar o revendedor

/**
 * GET /api/tarefas
 * Busca e separa as tarefas do revendedor logado
 */
exports.getMinhasTarefas = async (req, res) => {
  const idUsuarioLogado = req.userId; // Vem do authMiddleware.verifyToken
 
  try {
    // 1. Achar o revendedor
    const revendedor = await Revendedor.getRevendedorByUserId(idUsuarioLogado);
    if (!revendedor) {
      return res.status(404).json({ error: 'Revendedor não encontrado.' });
    }

    // 2. Buscar todas as tarefas dele
    const todas = await Tarefa.findByRevendedor(revendedor.idRevendedor);

    // 3. Separar as listas
    // status: 0 = pendente, 1 = concluída
    const pendentes = todas.filter(tarefa => tarefa.status === 0);
    const concluidas = todas.filter(tarefa => tarefa.status === 1);
    
    // 4. Enviar o objeto completo para o Flutter
    res.status(200).json({
      pendentes: pendentes,
      concluidas: concluidas,
      todas: todas,
    });
    
  } catch (error) {
    console.error('Erro ao buscar tarefas:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};