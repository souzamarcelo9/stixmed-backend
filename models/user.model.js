const db = require('../config/db');

exports.findById = async (idUser) => {
  const [rows] = await db.query('SELECT * FROM tb_usuario WHERE id = ?', [idUser]);
  return rows[0];
};

exports.findByUsername = async (username) => {
  const [rows] = await db.query('SELECT * FROM tb_usuario WHERE username = ?', [username]);
  return rows[0];
};

exports.getUserByUsername = async (username) => {
  const [rows] = await db.query('SELECT id, username,password,dtCriacao,codPerfil,hashedCode,expiryDate email FROM tb_usuario WHERE username = ?', [username]);
  return rows[0];
};

exports.findByEmail = async (email) => {
  const [rows] = await db.query('SELECT * FROM tb_usuario WHERE email = ?', [email]);
  return rows[0];
};

exports.saveResetCode = async (idUsuario,hashedCode,expiryDate) => {
  
  try {
        
    const [result] = await db.query(`
      UPDATE stix_app_user.tb_usuario
      SET
        hashedCode = ?,
        expiryDate = ?        
        
      WHERE id = ?
    `, [hashedCode, expiryDate,idUsuario]);
    
    console.log(result.affectedRows);
    return result.affectedRows
  } 
  catch (err) 
  {
    
    console.error('Erro ao atualizar usuário:', err);
    throw err;
  }
};

exports.updatePasswordAndClearResetToken = async (idUsuario,hashedNewPassword) => {
  
  try {
        
    const [result] = await db.query(`
      UPDATE stix_app_user.tb_usuario
      SET
        password = ?,
        dtModf = NOW(),
        usuarioModf = ?            
        
      WHERE id = ?
    `, [hashedNewPassword, idUsuario,idUsuario]);
    
    console.log(result.affectedRows);
    return result.affectedRows
  } 
  catch (err) 
  {
    
    console.error('Erro ao atualizar senha do usuário:', err);
    throw err;
  }
};

exports.create = async (newUser) => {
                                  
  try {
     const [result] = await db.query(`
      INSERT INTO stix_app_user.tb_usuario (username, email, password, codPerfil, dtCriacao,usuarioModf,nome,dtModf)
      VALUES (?, ?, ?, ?, ?, ?, ? ,?)`,
      [
      newUser.username, 
      newUser.email, 
      newUser.password, 
      newUser.codPerfil, 
      newUser.dtCriacao,
      newUser.usuarioModf,
      newUser.nome,
      newUser.dtModf
    ]    
    );

    return { id: result.insertId, ...newUser };
    
  } 
  catch (error) 
  {
    console.error('Erro ao inserir usuário:', error);
    throw error; //
  }
     
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Busca um usuário pelo email
 */
exports.findByEmail = async (email) => {
  const [rows] = await db.query('SELECT * FROM tb_usuario WHERE email = ?', [email]);
  return rows[0];
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Inativa um usuário (flgAtivo = 0)
 */
exports.inactivateUser = async (idUsuario) => {
  const [result] = await db.query(
    'UPDATE tb_usuario SET flgAtivo = 0 WHERE id = ?',
    [idUsuario]
  );
  return result.affectedRows > 0;
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Atualiza o status de notificação do usuário
 */
exports.updateNotificacoes = async (idUsuario, notificacoesAtivadas) => {
  const sql = `
    UPDATE tb_usuario 
    SET notificacoesAtivadas = ? 
    WHERE id = ?
  `;
  
  const [result] = await db.query(sql, [notificacoesAtivadas ? 1 : 0, idUsuario]);
  return result.affectedRows > 0;
};