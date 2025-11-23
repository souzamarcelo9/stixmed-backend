const db = require('../config/db');

exports.getAll = async () => {
  const [rows] = await db.query('SELECT idPlano, nome, idTipoPlano,valor,tpCobranca,flgAtivo,dtCriacao FROM tb_planos ');
  return rows;
};

exports.getPlansById = async (id) => {
  const [rows] = await db.query('SELECT idPlano, nome, idTipoPlano FROM tb_planos WHERE idTipoPlano = ?', [id]);
  return rows;
};

exports.getPlanByName = async (name) => {
  try {
    const [rows] = await db.query('SELECT * FROM tb_planos WHERE nome = ?', [name]);
    
    //Se houver linhas, retorna APENAS a primeira linha (o objeto),
    // senão, retorna nulo.
    return rows.length > 0 ? rows[0] : null;

  } catch (error) {
    console.error('Erro no getPlanByName:', error);
    throw error;
  }
};