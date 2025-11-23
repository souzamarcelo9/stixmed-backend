// ==== models/paciente.model.js ====
const db = require('../config/db');
const Contrato = require('../models/contrato.model');
const { gerarNumeroAte11Digitos } = require('../util/util'); 

exports.getAll = async () => {
  try {
    const [rows] = await db.query('SELECT * FROM stix_app_user.tb_paciente');
    return rows;
  } catch (error) {
   throw error; 
  }
  
};

exports.getPacienteById = async (idPaciente) => {

  try {
    const [rows] = await db.query('SELECT * FROM stix_app_user.tb_paciente where idPaciente = ?', [idPaciente]);
    return rows[0];

  } catch (error) {
    throw error;
  }
  
};

exports.findById = async (idPaciente) => {
  const [rows] = await db.query('SELECT * FROM tb_paciente WHERE idPaciente = ?', [idPaciente]);
  return rows[0];
};

exports.findByEmail = async (email) => {
  const [rows] = await db.query('SELECT * FROM tb_paciente WHERE email = ?', [email]);
  return rows[0];
};

exports.inserirPreCadastro = async ({ nome, email, whatsapp, protocolo, cpf,idPlano }) => {
  
  try {
     const [result] = await db.query(`
      INSERT INTO stix_app_user.tb_paciente (nome, email, wappNumber, numProntuario, cpf,nomePlano)
      VALUES (?, ?, ?, ?, ?,?)`,
      [nome, email, whatsapp, protocolo, cpf,idPlano]    
    );

    return result.insertId;
    
  } 
  catch (error) 
  {
    console.error('Erro ao inserir paciente:', error);
    throw error; //
  }
     
};

exports.inserirHistoricoCadastro = async (historicoPaciente) => {
  
  try {
     const [result] = await db.query(`
      INSERT INTO stix_app_user.tb_hist_cadastro (idPaciente,cpf,nomeTitular, status, dtCadastro, dtModificacao,nomePlano,whatsapp,endereco)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [historicoPaciente.idPaciente, 
      historicoPaciente.cpf, 
      historicoPaciente.nomePaciente,
      historicoPaciente.status, 
      historicoPaciente.dtCadastro, 
      historicoPaciente.dtModificacao,      
      historicoPaciente.nomePlano,
      historicoPaciente.whatsapp,
      historicoPaciente.endereco
    ]    
    );

    return result.insertId;
    
  } 
  catch (error) 
  {
    console.error('Erro ao inserir histórico:', error);
    throw error; //
  }
     
};

/* exports.updateEndereco = async ({ 
    idPaciente,
    cep,
    endereco,
    complemento,
    bairro,
    cidade,
    estado,
    metodoPagamento }) => {
  
  try {
        
    const [result] = await db.query(`
      UPDATE stix_app_user.tb_paciente
      SET
        cep = ?,
        endereco = ?,
        complemento = ?,
        bairro = ?,
        cidade = ?,
        estado = ?,
        frmPagto = ?
      WHERE idPaciente = ?
    `, [cep, endereco, complemento, bairro, cidade, estado, metodoPagamento,idPaciente]);
    
    console.log(result.affectedRows);
    return result.affectedRows
  } 
  catch (err) 
  {
    
    console.error('Erro ao atualizar paciente:', err);
    throw err;
  }
}; */

exports.updateEndereco = async ( idPaciente,enderecoData) => {
  
  try {
        
    const [result] = await db.query(`
      UPDATE stix_app_user.tb_paciente
      SET
        cep = ?,
        endereco = ?,
        complemento = ?,
        bairro = ?,
        cidade = ?,
        estado = ?,
        frmPagto = ?
      WHERE idPaciente = ?
    `, [enderecoData.cep, 
       enderecoData.endereco, 
       enderecoData.complemento, 
       enderecoData.bairro, 
       enderecoData.cidade, 
       enderecoData.estado, 
       enderecoData.metodoPagamento,idPaciente]);
    
    console.log(result.affectedRows);
    /**
     * ✨ ----> WORKFLOW 1  ✨
     *tudo dando o certo, o próximo passo do workflow é inserir uma linha na tabela de histórico de cadastro
     *regra - status aguardando pagamento do paciente 
     */        
    const pacienteBD = await exports.findById(idPaciente);

    const historico = {
      idPaciente,
      cpf: pacienteBD.cpf,
      nomePaciente: pacienteBD.nome,
      status:"Aguardando Pagamento", 
      dtCadastro: new Date(), 
      dtModificacao: new Date(),      
      nomePlano:pacienteBD.nomePlano,
      whatsapp:pacienteBD.wappNumber,
      endereco:pacienteBD.endereco
    };
    
    console.log("Inserindo Histórico...");
    exports.inserirHistoricoCadastro(historico);
    console.log("Histórico inserido");
    /**
     * ✨ ----> WORKFLOW 2  ✨
     *tudo dando o certo, o final do workflow é inserir uma linha na tabela de CONTRATOS
     *e gerar um número para o paciente 
     */ 
    
    const newContract = {      
      numContrato:gerarNumeroAte11Digitos(),
      descricao:`Contrato de adesão - Paciente: ${pacienteBD.nome}`,
      dtCriacao:new Date(),
      flgAssinado:0
    };

    console.log("Inserindo contrato...");

    Contrato.create(newContract);    

    return result.affectedRows
  } 
  catch (err) 
  {
    
    console.error('Erro ao atualizar paciente:', err);
    throw err;
  }
};

exports.getAllHistoricoCadastro = async () => {
  /* const [rows] = await db.query('SELECT * FROM stix_app_user.tb_hist_cadastro as hist,flgContratoAssinado,alergias,contatoEmergencia ' +
                                'INNER JOIN stix_app_user.tb_paciente as paciente ON paciente.idPaciente = hist.idPaciente ');
  return rows; */
 try {
    const [rows] = await db.query('SELECT '+
    'hist.idHistorico ,' +
    'hist.cpf, '+
    'hist.nomeTitular,'+
    'hist.status, '+
    'hist.dtCadastro, '+
    'hist.dtModificacao, '+
    'hist.idContrato, '+
    'hist.idPaciente, '+
    'hist.whatsapp, '+
    'hist.endereco, '+
    'hist.nomePlano, '+
    'paciente.flgContratoAssinado, '+
    'paciente.alergias, '+
    'paciente.contatoEmergencia '+
  'FROM stix_app_user.tb_hist_cadastro AS hist INNER JOIN stix_app_user.tb_paciente AS paciente ON paciente.idPaciente = hist.idPaciente');

  return rows;

 } catch (error) {
  
  throw error;
 }
 
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Atualiza os detalhes de um paciente no banco
 */
exports.updateDetalhesById = async (idPaciente, dados) => {
  const { alergias, contatoEmergencia, flgContratoAssinado } = dados;

  const sql = `
    UPDATE tb_paciente 
    SET 
      alergias = ?, 
      contatoEmergencia = ?, 
      flgContratoAssinado = ?,
      dtModificacao = NOW()
    WHERE idPaciente = ?
  `;
  
  // Converte o booleano do Flutter (true/false) para 1/0 do MariaDB
  const flgContrato = flgContratoAssinado ? 1 : 0;
 
  try{
  const [result] = await db.query(sql, [
    alergias,
    contatoEmergencia,
    flgContrato,
    idPaciente
  ]);
  
  
  console.log("detalhes atualizados com sucesso");
  return result.affectedRows > 0;
 
 }catch(e){
  console.log("erro ao atualizar detalhes");
  throw e;
 }
};

/**
 * Atualiza o status de um cadastro no histórico
 * @param {number} idPaciente 
 * @param {string} status (ex: 'Aguardando Aprovação', 'Aprovado')
 */
exports.updateStatusByPacienteId = async (idPaciente, status) => {
  try {
    const sql = `
    UPDATE tb_hist_cadastro 
    SET status = ? ,
        dtModificacao = NOW()
    WHERE idPaciente = ? 
    ORDER BY dtCadastro DESC 
    LIMIT 1
  `;  
  
  const [result] = await db.query(sql, [status, idPaciente]);
  return result.affectedRows > 0;
    
  } catch (error) {
    console.log("erro ao atualizar status");
  throw e;
  }
  
};
/**
 * ✨ NOVA FUNÇÃO ✨
 * Marca o campo flgContratoAssinado como TRUE (ou 1)
 */
exports.setContratoAssinado = async (idPaciente) => {
  const sql = `
    UPDATE tb_paciente 
    SET 
      flgContratoAssinado = 1,
      dtModificacao = NOW()
    WHERE idPaciente = ?
  `;
  
  try {

    const [result] = await db.query(sql, [idPaciente]);
    return result.affectedRows > 0;

  } catch (error) {
    console.log("Erro ao assinar contrato no banco de dados");
    throw error;
  }
  
};



