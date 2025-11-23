const Campanha = require('../models/campanha.model');

exports.getAll = async (req, res) => {  

  try {
    const campanhas = await Campanha.getAll();

     if (!campanhas)
      return res.status(404).json({ error: 'Nenhuma campanha encontrada' });
    
    res.status(200).json( {campanhas: campanhas});

  } catch (err) {
    console.error('Erro ao buscar campanhas:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

