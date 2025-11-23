// ==== models/vendas.model.js ====
const db = require('../config/db');

exports.getVendasByIdRevendedor = async (idRevendedor) => {
  
  try{
  const [rows] = await db.query('SELECT * FROM tb_vendas WHERE ' +
                                        'mes = MONTH(CURRENT_DATE()) ' +
                                        'and ano = YEAR(CURRENT_DATE()) ' +
                                        'and idRevendedor = ?', [idRevendedor]);
  return rows;
  }catch(exception){
    throw(exception);
  }
};

exports.getComissoesByIdRevendedor = async (idRevendedor) => {

  try {
    const [rows] = await db.query('SELECT * FROM tb_vendas WHERE teveComissao = true ' +
                                                         'and mes = MONTH(CURRENT_DATE()) ' +
                                                         'and ano = YEAR(CURRENT_DATE()) ' +
                                                         'and idRevendedor = ?', [idRevendedor]);
  return rows;
  } catch (error) {
    throw error;
  }
  
};

exports.getAll = async () => {
  try {
    const [rows] = await db.query('SELECT * FROM tb_vendas');
  return rows;
  } catch (error) {
    throw error;
  }
  
};

/**
 * Cria um novo registro de venda na tb_vendas
 * @param {object} vendaData - { idRevendedor, nomeVendedor, idPaciente }
 */
exports.create = async (vendaData) => {
  const { idRevendedor, nomeVendedor, idPaciente } = vendaData;
  const now = new Date();
  
  const sql = `
    INSERT INTO tb_vendas 
      (idRevendedor, dtVenda, nomeVendedor, mes, ano, idPaciente, teveComissao)
    VALUES 
      (?, ?, ?, ?, ?, ?, ?)
  `;
    
  // 'teveComissao' como 1 (sim) por padrão.
  
  try{
  
      const [result] = await db.query(sql, [
        idRevendedor,
        now,
        nomeVendedor,
        now.getMonth() + 1, // Mês (1-12)
        now.getFullYear(),   // Ano (ex: 2025)
        idPaciente,
        1 // Assumindo 1 = sim
      ]);
      
      return { id: result.insertId };
  
    }catch(exception){
      console.log("erro ao inserir venda");
      throw error;
    }
};