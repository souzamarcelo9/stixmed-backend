const axios = require('axios');
const btgService = require('../services/btgService'); // Renomeado o import
const stripeService = require('../services/stripeService');
const Planos = require('../models/tiposPlano.model');
const { randomUUID } = require('crypto'); // Para IDs unicos

// ========================================================
// === 1. GERAR PIX (BTG) ===
// ========================================================
exports.gerarPix = async (req, res) => {
  const { companyId, amount, description, debtor, plano } = req.body;
  
  if (!companyId || !amount || !debtor || !plano) {
      return res.status(400).json({ erro: 'Dados incompletos para o Pix.' });
  }

  try {
    const qrCodeInfo = await btgService.gerarQrCodePix({
      companyId,
      amount,
      description,
      plano,
      debtor: {
        document: debtor.cpf, // Assumindo que o body manda cpf
        name: debtor.name
      }
    });

    res.status(200).json({
      sucesso: true,
      qrcode: qrCodeInfo.emv,
      emv: qrCodeInfo.emv,
      txid: qrCodeInfo.txid,
      dados: qrCodeInfo.dados
    });

  } catch (error) {
    console.error("Erro ao gerar PIX:", error.response?.data || error.message);
    res.status(500).json({ 
        erro: 'Falha ao criar cobrança Pix',
        detalhes: error.message
    });
  }
};

// ========================================================
// === 2. GERAR BOLETO (BTG) ===
// ========================================================
exports.gerarBoleto = async (req, res) => {
    // Note: Use 'cpf' em vez de 'taxId' e 'name' em vez de 'payerName'
    const { 
        companyId, amount, dueDate, overdueDate, address,
        cpf, name, email, description, idPaciente, plano,phoneNumber 
    } = req.body;

    if (!companyId || !amount || !dueDate || !cpf || !name || !idPaciente) {
        return res.status(400).json({ erro: 'Dados obrigatórios ausentes para o boleto.' });
    }

    try {
        const documentNumber = randomUUID(); // ID Único para a requisição
        
        // Exemplo de conta/agência (AJUSTE CONFORME O CONTRATO BTG)
        const accountNumber = process.env.BTG_ACCOUNT;
        const branchNumber = process.env.BTG_BRANCH;

        const boletoInfo = await btgService.criarBoleto({
            companyId,
            amount,
            dueDate,
            overdueDate,
            cpf,
            name,
            email,
            description,
            idPaciente, // Essencial para o webhook
            plano,
            documentNumber,
            accountNumber,
            branchNumber,
            phoneNumber,
            address
        });

        res.json({
            sucesso: true,
            boletoId: boletoInfo.boletoId,
            codigoBarras: boletoInfo.codigoBarras,
            linhaDigitavel: boletoInfo.linhaDigitavel,
            urlBoleto: boletoInfo.urlBoleto,
            pix: boletoInfo.pix,
            valor: boletoInfo.valor,
            dados: boletoInfo.dados
        });

    } catch (error) {
        console.error("Erro ao criar boleto:", error.response?.data || error.message);
        res.status(500).json({ 
            erro: 'Falha ao criar boleto',
            detalhes: error.message 
        });
    }
};

// ========================================================
// === 3. GERAR PAGTO CARTÃO (Stripe) ===
// (Mantido, mas ajustado para melhor legibilidade)
// ========================================================
exports.gerarPagtoStripe = async (req, res) => {
  
  const { nome, email, valor, idPaciente, plano } = req.body;
  
  const planoBD = await Planos.getPlanByName(plano);
  const valorPlano = planoBD.valor;

  try {
      let sessionUrl = await stripeService.gerarPagtoStripe({
        nome, 
        email, 
        valorPlano, 
        idPaciente
      })
     
    console.log(sessionUrl.url);
    res.status(200).json({ checkoutUrl: sessionUrl.url });
  } 
  catch (err) 
  {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao criar sessão do Stripe' + err.message });
  }

};

/* const axios = require('axios');
const btgPixService = require('../services/btgPixService');
const stripeService = require('../services/stripeService');
const Planos = require('../models/tiposPlano.model');

exports.gerarPix = async (req, res) => {
  const { valor, cpf, nome, referencia } = req.body;
  console.log("chegou no controller");
  
  try {
    const qrCode = await btgPixService.gerarQrCodePix({
      amount: valor,
      document: cpf,
      name: nome,
      reference: referencia
    });

    res.status(200).json(qrCode);
  } catch (error) {
    res.status(500).json({ erro: error.message });
  }
};

exports.gerarPagtoStripe = async (req, res) => {
  
  const { nome, email, valor, idPaciente,plano } = req.body;
  
  const planoBD = await Planos.getPlanByName(plano);
  const valorPlano = planoBD.valor;

  try {
      let sessionUrl = await stripeService.gerarPagtoStripe({
        nome, 
        email, 
        valorPlano, 
        idPaciente
      })
     
    console.log(sessionUrl.url);
    res.status(200).json({ checkoutUrl: sessionUrl.url });
  } 
  catch (err) 
  {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao criar sessão do Stripe' + err.message });
  }

}; */


/* async function getTokenBTG() {

  // Obter Token de Acesso
 try{
  const response = await axios.post("https://api.sandbox.btg.com.br/auth/token",{

  }
    
  )
  }
  catch(error){

  } */
  //POST https://api.sandbox.btg.com.br/auth/token
  //Content-Type: application/x-www-form-urlencoded

  /* grant_type=client_credentials&
  client_id=SEU_CLIENT_ID&
  client_secret=SEU_CLIENT_SECRET

  🔁 Resposta:
  {
    "access_token": "eyJhbGciOiJSUzI1NiIsInR5...",
    "token_type": "Bearer",
    "expires_in": 3600
  } */
//}

/* exports.gerarQrCodePix = async (req, res) => {
  const { idPaciente, valorPix } = req.body;

  try {
    //produção https://api.btg.com.br/pix/qrcode
    const resposta = await axios.post("https://api.sandbox.btg.com.br/pix/qrcode", {
      amount: valorPix.toFixed(2),
      payer: {
        document: "00000000000", // CPF (sem pontos ou traços)
        name: "Cliente CTN Saúde" // Nome do pagador
      },
      reference: `pagto_${idPaciente}`,
      expiration: 300
    }, {
      headers: {
        Authorization: "Bearer SEU_TOKEN_AQUI",
        "Content-Type": "application/json"
      }
    });

    // opcional: salvar esse status no banco

    res.json({
      qr_code_base64: resposta.data.qr_code_base64,
      qr_code_text: resposta.data.qr_code_text,
    });

  } catch (error) {
    console.error("Erro ao gerar QR Code PIX:", error.response?.data || error.message);
    res.status(500).json({ error: "Erro ao gerar QR Code PIX" });
  }
}; */