const db = require('../config/db');

exports.getAll = async () => {
  const [rows] = await db.query('SELECT * FROM tb_protocolo ');
  return rows;
};

exports.getProtocolByRev = async (id) => {
  const [rows] = await db.query('SELECT * FROM tb_protocolo WHERE idRevendedor = ?', [id]);
  return rows;
};

exports.create = async (newProtocol) => {
                                  
  try {
     const [result] = await db.query(`
        INSERT INTO stix_app_user.tb_protocolo(numeroProtocolo,dscAssunto,dtCriacao,status,idRevendedor)                
        VALUES (?, ?, ?, ?, ?)`,
        [
        newProtocol.numeroProtocolo, 
        newProtocol.dscAssunto, 
        newProtocol.dtCriacao, 
        newProtocol.status, 
        newProtocol.idRevendedor       
      ]    
    );

    return { id: result.insertId, ...newProtocol };
    
  } 
  catch (error) 
  {
    console.error('Erro ao inserir protocolo:', error);
    throw error; //
  }
     
};

/**
 * ✨ NOVA FUNÇÃO PAGINADA ✨
 * Busca protocolos por revendedor com limite e offset
 */
exports.findPaginatedByIdRevendedor = async (idRevendedor, page, limit) => {
  // Calcula o offset (pulo)
  const offset = (page - 1) * limit;

  // 1. Query para buscar os itens da página
  // IMPORTANTE: Alias 'idProtocolo' as 'id' para bater com o factory do Flutter
  const [rows] = await db.query(
    `SELECT 
       id, 
       numeroProtocolo, 
       dscAssunto, 
       dtCriacao, 
       status 
     FROM tb_protocolo 
     WHERE idRevendedor = ?
     ORDER BY dtCriacao DESC
     LIMIT ?
     OFFSET ?`,
    [idRevendedor, limit, offset]
  );

  // 2. Query para contar o total de itens
  const [[total]] = await db.query(
    'SELECT COUNT(*) as totalItems FROM tb_protocolo WHERE idRevendedor = ?',
    [idRevendedor]
  );

  return {
    protocolos: rows,
    totalItems: total.totalItems,
  };
};
