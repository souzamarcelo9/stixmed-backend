const db = require('../config/db');

exports.getRevendedorByUserId = async (idUser) => {
  try{
  const [rows] = await db.query('SELECT *, profileImagePath,dtDesligamento FROM tb_revendedor WHERE idUsuario = ?', [idUser]);
  return rows[0];
  }catch(exception){
    throw exception;
  }
};

exports.getMetas = async () => {
  try {
    const [rows] = await db.query('SELECT * FROM tb_metas');
    return rows[0]; // <-- retorna todos
  } catch (error) {
    console.error('Erro no getMetas:', error);
    throw error; // relança o erro para o controller tratar
  }
};

exports.getCampanhas = async () => {
  try {
    const [rows] = await db.query('SELECT * FROM tb_campanhas where ativa = true');
    return rows[0]; 
  } catch (error) {
    console.error('Erro ao obter campanhas:', error);
    throw error; // 
  }
};

exports.create = async (newRev) => {
                                  
  try {
     const [result] = await db.query(`
        INSERT INTO stix_app_user.tb_revendedor (nome, wappNumber, email, dtAdesao, cpf,dtCriacao,nroMatricula,idUsuario,linkRevendedor)
        VALUES (?, ?, ?, ?, ?, ?, ? ,?,?)`,
        [
        newUser.nome, 
        newUser.wappNumber, 
        newUser.email, 
        newUser.dtAdesao, 
        newUser.cpf,
        newUser.dtCriacao,
        newUser.nroMatricula,
        newUser.idUsuario,
        newUser.linkRevendedor
      ]    
    );

    return { id: result.insertId, ...newRev };
    
  } 
  catch (error) 
  {
    console.error('Erro ao inserir revendedor:', error);
    throw error; //
  }
     
};

/* Atualiza os dados do revendedor com base no idUsuario
 */
exports.updateRevendedorByUserId = async (idUsuario, dados) => {
  const { nome, wappNumber, email, linkRevendedor } = dados;

  const sql = `
    UPDATE tb_revendedor
    SET nome = ?, wappNumber = ?, email = ?, linkRevendedor = ?
    WHERE idUsuario = ?
  `;
  
  try {
    const [result] = await db.query(sql, [
    nome,
    wappNumber,
    email,
    linkRevendedor,
    idUsuario
  ]);

  // affectedRows será 1 se a atualização funcionou, 0 se não encontrou o idUsuario
  return result.affectedRows > 0;

  } catch (error) {
    throw error;
  }
  
};

// ==========================================================
// === ✨ NOVA FUNÇÃO ADICIONADA AQUI ===
// ==========================================================
/**
 * Busca todos os protocolos de um revendedor específico,
 * ordenados do mais novo para o mais antigo.
 */
exports.findByIdRevendedor = async (idRevendedor) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM stix_app_user.tb_protocolo 
       WHERE idRevendedor = ? 
       ORDER BY dtCriacao DESC`, // Ordena pelos mais recentes
      [idRevendedor]
    );
    return rows;
  } catch (error) {
    console.error('Erro ao buscar protocolos por revendedor:', error);
    throw error;
  }
};

// --- ✨ NOVA FUNÇÃO DE ATUALIZAÇÃO DA FOTO ---
exports.updateProfileImage = async (idUsuario, imagePath) => {

  try {
    const sql = `
    UPDATE tb_revendedor
    SET profileImagePath = ?
    WHERE idUsuario = ?
  `;

  const [result] = await db.query(sql, [imagePath, idUsuario]);
  
  return result.affectedRows > 0;

  } 
  catch (error) 
  {
    throw error;  
  }
  
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Define a data de desligamento na tabela do revendedor
 */
exports.setTerminationDate = async (idUsuario, dataDesligamento) => {

  try {
    const [result] = await db.query(
    'UPDATE tb_revendedor SET dtDesligamento = ? WHERE idUsuario = ?',
    [dataDesligamento, idUsuario]
  );
  return result.affectedRows > 0;
  } catch (error) {
    throw error;
  }
  
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Busca o ranking de um revendedor específico pelo idRevendedor
 */
exports.getMyRank = async (idRevendedor) => {

  try {
    const [rows] = await db.query('SELECT '+
      'rank.idRanking ,' +
      'rank.idRevendedor, '+
      'rank.nomeRevendedor,'+
      'rank.posicao, '+
      'rank.numVendas, '+
      'rev.profileImagePath '+
      
    'FROM stix_app_user.tb_ranking AS rank INNER JOIN stix_app_user.tb_revendedor AS rev ON rev.idRevendedor WHERE rev.idRevendedor = ?',
    [idRevendedor]        
  );
  // Retorna o primeiro resultado, ou null se ele não estiver no ranking
  return rows[0] || null; 
  } catch (error) {
    throw error;
  }
  
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Busca os 10 primeiros colocados, ordenados pela posição
 */
exports.getTop10 = async () => {
  
  try{
    const [rows] = await db.query('SELECT '+
      'rank.idRanking ,' +
      'rank.idRevendedor, '+
      'rank.nomeRevendedor,'+
      'rank.posicao, '+
      'rank.numVendas, '+
      'rev.profileImagePath '+
      
    'FROM stix_app_user.tb_ranking AS rank INNER JOIN stix_app_user.tb_revendedor AS rev ON rev.idRevendedor = rank.idRevendedor ORDER BY posicao ASC LIMIT 10');
    
    return rows;

  }catch(error){
    console.log("erro ao obter ranking top 10");
    throw error;
  }
};
