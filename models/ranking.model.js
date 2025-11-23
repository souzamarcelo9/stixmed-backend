// ==== models/ranking.model.js ====
const db = require('../config/db');

/**
 * Recalcula a tabela de ranking inteira.
 * Esta é uma operação pesada e deve ser chamada dentro de uma transação.
 */
exports.recalculateAll = async () => {
  const conn = await db.getConnection(); // Pega uma conexão para fazer a transação
  
  try {
    await conn.beginTransaction();

    // 1. Limpa a tabela de ranking antiga
    await conn.query('TRUNCATE TABLE tb_ranking');

    // 2. Insere os novos dados calculados
    const sqlInsert = `
      INSERT INTO tb_ranking (idRevendedor, nomeRevendedor, numVendas, posicao)
      SELECT
        v.idRevendedor,
        r.nome,
        COUNT(v.idVenda) AS numVendas,
        ROW_NUMBER() OVER (ORDER BY COUNT(v.idVenda) DESC) AS posicao
      FROM
        tb_vendas v
      JOIN
        tb_revendedor r ON v.idRevendedor = r.idRevendedor
      GROUP BY
        v.idRevendedor, r.nome;
    `;
    
    await conn.query(sqlInsert);

    // 3. Confirma a transação
    await conn.commit();
    
    console.log('Ranking recalculado com sucesso.');
    
  } catch (error) {
    // Se algo der errado, desfaz tudo
    await conn.rollback();
    console.error('Erro ao recalcular ranking:', error);
    throw error;
  } finally {
    conn.release(); // Libera a conexão de volta para a pool
  }
};