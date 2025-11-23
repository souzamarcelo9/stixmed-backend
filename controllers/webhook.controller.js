const Stripe = require('stripe');
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const axios = require('axios');

// Importe os models necessários
const Paciente = require('../models/paciente.model');
const Revendedor = require('../models/revendedor.model');
const User = require('../models/user.model');
//const Historico = require('../models/historico');

// --- FUNÇÃO HELPER PRINCIPAL ---
// Esta função é chamada quando um pagamento (Stripe ou BTG) é confirmado
async function processarPagamentoAprovado(idPaciente) {
  console.log(`Processando pagamento aprovado para Paciente ID: ${idPaciente}`);

  try {
    // 1. ATUALIZAR STATUS NO HISTÓRICO
    await Paciente.updateStatusByPacienteId(idPaciente, 'Aguardando Aprovação');

    // 2. BUSCAR DADOS DO PACIENTE PARA O CONTRATO
    
    const paciente = await Paciente.findById(idPaciente); 
    if (!paciente) {
      throw new Error(`Paciente com ID ${idPaciente} não encontrado.`);
    }

    // 3. PREPARAR DADOS PARA O CONTRATO ZAPSIGN
    const templateData = [
      { placeholder: "nome_paciente", value: paciente.nome },
      { placeholder: "cpf_paciente", value: paciente.cpf },
      { placeholder: "endereco_paciente", value: paciente.endereco },
      // ... (outros dados do template)
    ];

    const zapsignPayload = {
      template_id: process.env.ZAPSIGN_TEMPLATE_ADESAO_ID, // Use um ID de template diferente
      signer: [{
        name: paciente.nome,
        email: paciente.email,
        whatsapp: paciente.whatsapp,
        // Você pode adicionar validação de CPF ou SMS aqui
      }],
      data: templateData,
      // ✨ Webhook MUITO importante para o próximo passo
      url_webhook: `${process.env.API_BASE_URL}/api/webhooks/zapsign-adesao`,
    };
    
    // 4. CHAMAR A ZAPSIGN PARA ENVIAR O CONTRATO
    await axios.post(
      'https://api.zapsign.com.br/api/v2/docs/create-from-template/', // Use a API V2
      zapsignPayload,
      {
        headers: {
          'Authorization': `Bearer ${process.env.ZAPSIGN_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`Contrato de adesão enviado para ${paciente.email}`);

  } catch (error) {
    console.error(`Falha no processamento pós-pagamento para Paciente ${idPaciente}:`, error);
  }
}

// ==========================================================
// --- WEBHOOK HANDLERS ---
// ==========================================================

/**
 * Rota: POST /api/webhooks/stripe
 * Recebe eventos do Stripe
 */
exports.handleStripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    // 1. Verifica a assinatura do Stripe (Segurança)
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.log(`Webhook Stripe com assinatura inválida: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // 2. Processa o evento
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    
    // 3. Pega o ID do Paciente do metadata (que definimos na Etapa 1)
    const idPaciente = session.metadata.id_paciente; 
    
    if (idPaciente) {
      // 4. Chama a função principal de processamento
      await processarPagamentoAprovado(idPaciente);
    } else {
      console.warn('Webhook Stripe: checkout.session.completed sem id_paciente no metadata.');
    }
  }
  
  // 5. Retorna 200 para o Stripe
  res.json({ received: true });
};

/**
 * Rota: POST /api/webhooks/btg
 * Recebe eventos do BTG Pactual
 */
exports.handleBtgWebhook = async (req, res) => {
  const event = req.body;
  
  // 1. Processa o evento (ex: 'bankslip_paid' ou 'pix_paid')
  // (Ajuste o 'if' para o tipo de evento correto do BTG)
  if (event.tipo === 'bankslip_paid' || event.tipo === 'pix_paid') {
    
    // 2. Pega o ID do Paciente do correlationId (que definimos na Etapa 1)
    const correlationId = event.correlationId; // ex: 'paciente_123'
    const idPaciente = correlationId ? correlationId.split('_')[1] : null;

    if (idPaciente) {
      // 3. Chama a função principal de processamento
      await processarPagamentoAprovado(idPaciente);
    } else {
      console.warn('Webhook BTG: Pagamento recebido sem correlationId de paciente.');
    }
  }

  // 4. Retorna 200 para o BTG
  res.status(200).send('OK');
};


//==========================================================
// --- ✨ WEBHOOK DE ADESÃO DO PACIENTE ✨ ---
// ==========================================================
/**
 * Rota: POST /api/webhooks/zapsign-adesao
 * Recebe o evento quando o PACIENTE assina o contrato de adesão.
 */
exports.handleZapSignAdesaoWebhook = async (req, res) => {
  const event = req.body;
  
  // Verifica se é o evento de documento assinado e se há dados
  if (event.type === 'doc_signed' && event.data) {
    const signerEmail = event.data.signer[0].email; // Email do PACIENTE que assinou
    
    try {
      // 1. Encontre o paciente pelo email
      const paciente = await Paciente.findByEmail(signerEmail); 
      if (!paciente) {
        console.warn(`Webhook Adesão ZapSign: Paciente com email ${signerEmail} não encontrado.`);
        return res.status(200).send('OK');
      }

      // 2. Atualiza a flag de contrato assinado no paciente (tb_paciente)
      // Esta função deve ser criada no seu paciente.model.js
      await Paciente.setContratoAssinado(paciente.idPaciente);

      // 3. Atualiza o status no Histórico de Cadastro para Aprovado
      // O revendedor verá isso imediatamente na tela dele.
      await Paciente.updateStatusByPacienteId(paciente.idPaciente, 'Aguardando Aprovação');

      console.log(`Contrato de adesão do Paciente ID ${paciente.idPaciente} assinado e cadastro APROVADO.`);
      
    } catch (err) {
      console.error('Erro no webhook de adesão ZapSign:', err);
      return res.status(500).send('Erro interno');
    }
  }
  
  // Retorna 200 para a ZapSign parar de tentar enviar
  res.status(200).send('OK');
};

/**
 * POST /api/zapsign/webhook
 * Recebe o evento da ZapSign quando um documento é assinado.
 */
exports.handleWebhook = async (req, res) => {
  const event = req.body;

  // 1. Verifique o evento (ex: 'doc_signed')
  if (event.type === 'doc_signed' && event.data) {
    const signer = event.data.signer[0];
    const userEmail = signer.email;

    try {
      // 2. Encontre o usuário pelo email
      const user = await User.findByEmail(userEmail);
      if (!user) {
        console.warn(`Webhook ZapSign: Usuário com email ${userEmail} não encontrado.`);
        // Mesmo se não encontrar, retorne 200 para a ZapSign não tentar de novo
        return res.status(200).send('OK'); 
      }

      // 3. Inative o usuário (flgAtivo = 0)
      await User.inactivateUser(user.id);
      
      // 4. Marque a data de desligamento no revendedor
      await Revendedor.setTerminationDate(user.id, new Date());
      
      console.log(`Usuário ${userEmail} (ID: ${user.id}) foi inativado com sucesso via webhook.`);
      
    } catch (err) {
      console.error('Erro no webhook ZapSign:', err);
      return res.status(500).send('Erro interno');
    }
  }
  
  // 5. 200 para a ZapSign parar de enviar o evento.
  res.status(200).send('OK');
};
