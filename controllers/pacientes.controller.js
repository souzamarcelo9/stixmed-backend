// ==== controllers/pacientes.controller.js ====
const Paciente = require('../models/paciente.model');
const Venda = require('../models/vendas.model');         // <-- 1. Importar Venda
const Ranking = require('../models/ranking.model');   // <-- 2. Importar Ranking
const Revendedor = require('../models/revendedor.model');

async function salvarHistoricoPaciente(idPaciente){

 try {
      
  const pacienteBD = Paciente.getPacienteById(idPaciente);

  const newHistorico = {    
    cpf:pacienteBD.cpf,
    nomeTitular:pacienteBD.nome,
    status:'Aguardando Pagamento',
    dtCadastro:new Date(),
    dtModificacao:new Date(),
    idContrato:null,
    idPaciente:idPaciente,
    nomePlano:pacienteBD.nomePlano,
    whatsapp:pacienteBD.wappNumber,
    endereco:pacienteBD.endereco
  };
    const rows = await Paciente.inserirHistoricoCadastro(newHistorico);

    if(rows > 0){
       return rows;
    }
 }
 catch(exception){
   throw exception; 
  }
 }

exports.listarPacientes = async (req, res) => {
  
  try {
    const pacientes = await Paciente.getAll();
    res.status(200).json(pacientes);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pacientes.' });
  }
};

exports.getPacienteById = async (req, res) => {
  
  const{ idPaciente } = req.params;

  try {
    const paciente = await Paciente.getPacienteById(idPaciente);
    res.status(200).json(paciente);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pacientes.' });
  }
};

function gerarProtocolo() {
  return Math.floor(100000000 + Math.random() * 900000000); // 9 dígitos
}

exports.preCadastrarPaciente = async (req, res) => {
  const { nome, email, whatsapp,protocolo, cpf,idPlano } = req.body;

  if (!nome || !email || !whatsapp) {
    return res.status(400).json({ error: 'Campos obrigatórios ausentes' });
  }
  
  //const protocolo = gerarProtocolo();

  try {
    const id = await Paciente.inserirPreCadastro({ nome, email, whatsapp, protocolo, cpf,idPlano });
    res.status(201).json({ idPaciente: id, protocolo });
  } 
  catch (err) 
  {
    console.error('Erro ao inserir pré-cadastro:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

exports.atualizarPaciente = async (req, res) => {
  const { idPaciente } = req.params;
  const {
    cep,
    endereco,
    complemento,
    bairro,
    cidade,
    estado,
    metodoPagamento
  } = req.body;

  try {
    
    const rows = await Paciente.updateEndereco({
    idPaciente:idPaciente,
    cep:cep,
    endereco:endereco,
    complemento:complemento,
    bairro:bairro,
    cidade:cidade,
    estado:estado,
    metodoPagamento:metodoPagamento 
  });

    if(rows > 0){

    salvarHistoricoPaciente(idPaciente);  
    res.status(200).json({ message: 'Paciente atualizado com sucesso' });
    }else{
      res.status(500).json({ error: 'Erro ao atualizar o paciente' });
    }
  } 
  catch (err) 
  {
    console.error(err);
    res.status(500).json({ error: 'Erro ao atualizar o paciente' });
  }
};

exports.listarHistoricoCadastro = async (req, res) => {
  
  try {
    const historico = await Paciente.getAllHistoricoCadastro();
    res.status(200).json(historico);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar histórico.' });
  }
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Rota: PUT /api/pacientes/detalhes/:id
 * Atualiza os detalhes do paciente (alergias, contato, flag)
 */
exports.updateDetalhes = async (req, res) => {
  const { id } = req.params; // ID do paciente
  const { alergias, contatoEmergencia, flgContratoAssinado } = req.body;

  // Validação básica
  if (alergias === undefined || contatoEmergencia === undefined || flgContratoAssinado === undefined) {
    return res.status(400).json({ error: 'Campos obrigatórios ausentes.' });
  }

  try {
    const success = await Paciente.updateDetalhesById(id, {
      alergias,
      contatoEmergencia,
      flgContratoAssinado
    });

    if (success) {
      res.status(200).json({ message: 'Paciente atualizado com sucesso.' });
    } else {
      res.status(404).json({ error: 'Paciente não encontrado.' });
    }
  } catch (error) {
    console.error('Erro ao atualizar detalhes do paciente:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};

/**
 * ✨ FUNÇÃO ATUALIZADA✨
 * Rota: PUT /api/pacientes/:idPaciente
 * Atualiza o endereço E finaliza a venda, recalculando o ranking.
 */
exports.updateEnderecoAndFinalizeSale = async (req, res) => {
  const { idPaciente } = req.params;
  const idUsuarioLogado = req.userId; // Pego do authMiddleware.verifyToken
  const enderecoData = req.body; // { cep, endereco, ... }

  try {
    // 1. Achar o revendedor que está fazendo a venda
    const revendedor = await Revendedor.getRevendedorByUserId(idUsuarioLogado);
    if (!revendedor) {
      return res.status(404).json({ error: 'Revendedor não encontrado.' });
    }

    // 2. Atualizar o endereço do paciente 
    await Paciente.updateEndereco(idPaciente, enderecoData); 
    
    // 3. Registrar a nova venda
    await Venda.create({
      idRevendedor: revendedor.idRevendedor,
      nomeVendedor: revendedor.nome,
      idPaciente: idPaciente,
    });

    // 4. Disparar o recálculo do ranking
    // Esta função é 'async', mas NÃO precisamos esperar (await) ela terminar.
    // Deixe ela rodando em segundo plano para o usuário não ter que esperar.
    Ranking.recalculateAll().catch(err => {
      // Se o recálculo falhar em segundo plano, apenas logamos.
      console.error("Falha no recálculo do ranking em segundo plano:", err);
    });

    // 5. Retorna sucesso imediato para o Flutter
    res.status(200).json({ message: 'Paciente atualizado e venda registrada!' });

  } catch (error) {
    console.error('Erro ao finalizar venda:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};