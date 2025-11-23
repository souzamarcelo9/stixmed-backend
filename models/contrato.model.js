const db = require('../config/db');

exports.getAll = async () => {
  const [rows] = await db.query('SELECT * FROM tb_contrato');
  return rows;
};

exports.getContratoById = async (id) => {
  const [rows] = await db.query('SELECT * FROM tb_contrato WHERE idContrato = ?', [id]);
  return rows;
};

exports.create = async (newContract) => {
                              
  try {
     const [result] = await db.query(`
        INSERT INTO stix_app_user.tb_contrato(numContrato,descricao,dtCriacao,flgAssinado)                
        VALUES (?, ?, ?, ?)`,
        [
        newContract.numContrato,         
        newContract.descricao, 
        newContract.dtCriacao, 
        newContract.flgAssinado       
      ]
    );
    
    return { id: result.insertId, ...newContract };
    console.log("Contrato criado com sucesso");
    
  } 
  catch (error) 
  {
    console.error('Erro ao inserir contrato:', error);
    throw error; //
  }
     
};


