const Planos = require('../models/tiposPlano.model');


exports.getAll = async (req, res) => {  

  try {
    const planos = await Planos.getAll();

     if (!planos)
      return res.status(404).json({ error: 'Nenhum plano foi encontrado' });
    
    res.status(200).json( planos);
  } catch (err) {
    console.error('Erro ao buscar planos:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

exports.getPlanosById = async (req, res) => {
  const { idPlano } = req.params;

  try {
    const planos = await Planos.getPlansById(idPlano);

     if (!planos)
      return res.status(404).json({ error: 'Nenhum plano foi encontrado' });
    
    res.status(200).json( planos);
  } catch (err) {
    console.error('Erro ao buscar planos:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

exports.getPlanByName = async (req, res) => {
  const { plano } = req.params;

  try {
    const plano = await Planos.getPlanByName(plano);

     if (!plano)
      return res.status(404).json({ error: 'Nenhum plano foi encontrado' });
    
    res.status(200).json( plano);
  } catch (err) {
    console.error('Erro ao buscar planos:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};
