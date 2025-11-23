const db = require('../config/db'); 

/**  * Busca todas as tarefas de um revendedor específico  *
 * @param {number} idRevendedor  * 
 * @returns {Promise<Array>} 
 * Lista de tarefas  */ 
exports.findByRevendedor = async (idRevendedor) => {   
    
    const [rows] = await db.query('SELECT * FROM tb_tarefas WHERE idRevendedor = ? ORDER BY dtTarefa DESC', [idRevendedor]);   
    return rows; 
};