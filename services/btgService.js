const axios = require('axios');
const qs = require('qs'); // Necessário para formatar o corpo do POST no formato x-www-form-urlencoded
const Planos = require('../models/tiposPlano.model'); // Para buscar o valor do plano
const db = require('../config/db');

// VARIÁVEIS GLOBAIS DE ESTADO (gerenciamento de Token)
let accessToken = null;
let tokenExpiry = null;

// Endpoint da API BTG (Sandbox)
const BTG_API_BASE_URL = 'https://api.sandbox.empresas.btgpactual.com';
const BTG_AUTH_URL = 'https://id.sandbox.btgpactual.com/oauth2/token';

// ========================================================
// === 1. GESTÃO DE ACESSO (Obter Token e Salvar) ===
// ========================================================
async function obterTokenBTG() {
  
  try {
    const response = await axios.post(
      `${BTG_PIX_BASE_URL}/auth/oauth/v2/token`,
      new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    return response.data.access_token;
  } catch (error) {
    console.error('Erro ao obter token BTG:', error.response?.data || error.message);
    throw new Error('Falha ao autenticar com o BTG');
  }
}
/**
 * Salva o token BTG após o callback de autorização.
 * 
 */
/* exports.salvarTokenBTG = async(token, tokenType, expiresIn) => {
    accessToken = token;
    // Calcula quando o token vai expirar (em milisegundos)
    tokenExpiry = Date.now() + (expiresIn * 1000);
    console.log(`[BTG Service] Token BTG salvo. Expira em ${new Date(tokenExpiry).toISOString()}`);
}; */

// Salva o token ao receber no callback
exports.salvarTokenBTG =  async (access_token, token_type, expires_in) => {
  
  console.log('Salvando token no BD>...')

  try
  {
  
   const [result] =  await db.query(
      `INSERT INTO tb_tokens_btg (accessToken, tokenType, expiresIn, createdAt)
      VALUES (?,?,?,NOW())`,
      [access_token, token_type, expires_in]
    );
   
    console.log(result);
    return result.insertId;
    
  }
  catch(e){
    console.error('Erro ao salvar token:', e);
    throw e; //
  }
};

/**
 * Obtém o token de acesso válido, lançando um erro se estiver expirado.
 */
exports.obterAccessTokenValido = async () => {
    try{
      const [rows] = await db.query('SELECT * FROM tb_tokens_btg ORDER BY createdAt DESC LIMIT 1');
      
      const token = rows[0];
      if (!token) throw new Error('Token não encontrado');
    
      const expirado = Date.now() - new Date(token.created_at).getTime() > (token.expires_in * 1000);
      if (expirado) {
      throw new Error('Token expirado. É necessário obter um novo via /authorize.');
      }
    
      return token;
      }
      
      catch(error){
        throw new Error('Erro ao selecionar token no BD');
      }
    // 1. Verifica se o token existe e se está válido
   // if (accessToken && tokenExpiry && Date.now() < tokenExpiry) {
      //  return { accessToken }; // Retorna o token em formato de objeto para consistência
   // }
    
    // 2. Se não estiver válido, lança um erro (o fluxo BTG exige a reautenticação via Flutter)
   // throw new Error('Token de acesso BTG expirado ou não gerado. É necessário reautenticar via Flutter.');
};


// ========================================================
// === 2. LÓGICA DE PIX COBRANÇA (Substitui parte do server.js) ===
// ========================================================

/**
 * Gera um QR Code PIX e o código Copia e Cola.
 */
exports.gerarQrCodePix = async (chargeInfo) => {
    const { companyId, amount, debtor, description, plano } = chargeInfo;
    
    const token = await exports.obterAccessTokenValido();
    let valorPlano;
    
    try
    {

     if (plano) {
      const planoBD = await Planos.getPlanByName(plano);  
                  
      const valorDaChave = planoBD ? planoBD.valor : undefined;      

       if (!planoBD || valorDaChave === undefined) {
          // ... (O erro agora é mais claro: o plano não foi encontrado ou a chave está errada)
          throw new Error("Valor do plano não pôde ser lido (Chave 'valor' ausente ou consulta falhou).");
      }
           
      // 2. Limpeza Defensiva
      const rawValue = String(valorDaChave).trim().replace(',', '.'); 
      
      // 3. Converte a string limpa para um número float
      const numericValue = parseFloat(rawValue);

      // 4. Verifica se a conversão foi bem-sucedida
      if (isNaN(numericValue) || numericValue <= 0) {
          console.error(`Valor final inválido (<= 0 ou NaN). String lida: "${rawValue}"`);
          throw new Error("Valor do plano de saúde não é um número válido (Deve ser > 0).");
      }
      
      // 5. Formata para duas casas decimais, conforme o BTG exige (como string)
      valorParaBTG = numericValue.toFixed(2); 

    } else {
      // Se não tem plano, usa o valor do payload (amount) e formata
      valorParaBTG = Number(amount).toFixed(2);
    }
    
    // Log para ver o valor final antes de enviar para o BTG
    console.log('[BTG Service] Valor final para API (String):', valorParaBTG);

    const chargeData = { 
        "pixKey": process.env.BTG_PIX_KEY, //chave Pix deve estar no .env
        "expiresIn": 3600,
        "amount": {
          "original": valorParaBTG,
          "allowCustomerChangeValue": true
        },
        "displayText": description || 'Pagamento via Pix',
        "payer": {
          "name": debtor.name || "Cliente CTN Saúde",
          "taxId": debtor.document 
        }      
    };

    const response = await axios.post(`${BTG_API_BASE_URL}/v1/companies/${companyId}/pix-cash-in/instant-collections`,
        chargeData,
        {
            headers: {
                'Authorization': `Bearer ${token.accessToken}`,
                'Content-Type': 'application/json'
            }
        }
    );

    console.log('Cobrança Pix criada com sucesso:', response.data);

     // retorna os dados importantes pro frontend
   return{
      sucesso: true,
      dados: response.data,      
      qrcode: response.data.pixCopiaECola || response.data.emv, // codigo pra copiar e colar
      txid: response.data.txid, // id unico da transação - guarda isso pra consultar depois
      status: response.data.status,
      url: response.data.url,
      emv: response.data.emv
    }

  } catch (error) {
    console.log('Erro ao criar cobrança pix:', error.response?.data || error.message);
    return{
      erro: 'Falha ao criar cobrança Pix',
      detalhes: error.response?.data || error.message
    };
  }

};

// ========================================================
// === 3. LÓGICA DE BOLETO (Substitui parte do server.js) ===
// ========================================================

/**
 * Cria um novo boleto bancário (Bank Slip).
 */
exports.criarBoleto = async (boletoInfo) => {
    const { 
        companyId, amount, dueDate, overdueDate, name, email, cpf,phoneNumber,address, 
        description, documentNumber, accountNumber, branchNumber, idPaciente, plano 
    } = boletoInfo;

    const token = await exports.obterAccessTokenValido();
    let valorPlano;
    
    try
    {
    if (plano) {
      const planoBD = await Planos.getPlanByName(plano);
            
      // Garante que pega o objeto e não o array
      const planObject = Array.isArray(planoBD) ? planoBD[0] : planoBD;
      const valorDaChave = planObject ? planObject.valor : undefined;

      if (!planObject || valorDaChave === undefined) {
          console.error("Erro: Plano BD não encontrado ou campo 'valor' ausente.");
          throw new Error("Valor do plano não pôde ser lido (Chave 'valor' ausente ou consulta falhou).");
      }

      const rawValue = String(valorDaChave).trim().replace(',', '.');
      const numericValue = parseFloat(rawValue);

      if (isNaN(numericValue) || numericValue <= 0) {
          console.error(`Valor final inválido (<= 0 ou NaN). String lida: "${rawValue}"`);
          throw new Error("Valor do plano de saúde não é um número válido (Deve ser > 0).");
      }

      // O boleto espera o valor como Number (float)
      valorParaBTG = numericValue; 
    } else {
      valorParaBTG = Number(amount);
    }
    
    // ATENÇÃO: Precisa passar o `idPaciente` no `correlationId` para o Webhook funcionar!
    const correlationId = `paciente_${idPaciente}_${documentNumber}`; 

    const boletoData = {    
      "amount": valorParaBTG, 
      "type": "BANKSLIP",
      "batchId": documentNumber, // Usando documentNumber como batchId
      "dueDate": dueDate,
      "overDueDate": overdueDate,
      "deliveryMediums": ["Sms", "Email"],
      "description": description || "Pagamento plano StixMed",
      "agreement": documentNumber,
      "payer": {
          "name": name,
          "taxId": cpf,
          "personType": "F",
          "email": email,
          "phoneNumber": phoneNumber, 
          "address": address// { 
             // "city": "São Paulo",
             // "state": "SP",
            //  "street": "Av. Brig. Faria Lima",
            //  "zipCode": "04538133",
            //  "number": "3477"            
         // }
      },
      "tags": { "additionalProp": "Pagamento plano StixMed" },
      "account": {
          "number": accountNumber, 
          "branch": branchNumber
      },
      "detail": {
          "documentNumber": documentNumber,
          "correlationId": correlationId, // <-- CHAVE PARA O WEBHOOK!
          "ourNumber": documentNumber
          //"badCredit": {
            //  "type": "APPLICABLE",
            //  "issueDate": "2025-04-01"
         // }
      },
      "invoiceNumber": documentNumber
    };

    console.log('Criando boleto .... :', JSON.stringify(boletoData, null, 2));

    const response = await axios.post(`${BTG_API_BASE_URL}/${companyId}/banking/collections`,
        boletoData,
        {
            headers: {
                'accept': 'application/json',
                'Content-Type': 'application/json',
                'x-response':'success',
                'Authorization': `Bearer ${token.accessToken}`                    
            }        
        }
    );
        
    // Retorna os dados importantes para o controller
    return {
      sucesso: true,
      dados: response.data,
      // dados importantes pra mostrar pro usuario
      boletoId: response.data.bankSlipId || response.data.id,
      codigoBarras: response.data.detail.barCode,
      linhaDigitavel: response.data.digitableLine,
      urlBoleto: response.data.url, // link pro pdf do boleto
      vencimento: response.data.dueDate,
      pix:response.data.detail.emv,
      valor: response.data.nominalValue
    };

    }
    catch(error){    
        console.log(error);    
        console.error('Erro na API do BTG (BOLETO):', error);
        //console.error('Erro na API do BTG (DADOS):', boletoData);
    } 
    
};

// GET /api/pix/cobranca  Lista todas as cobranças Pix
// Voce pode filtrar por data e paginação
/* app.get('/api/pix/cobranca', async (req, res) => {
  try {
    const token = await getValidToken();
    const { companyId, inicio, fim } = req.query;

    if (!companyId) {
      return res.status(400).json({
        erro: 'companyId é obrigatorio como query param'
      });
    }

    // monta os parametros de query se tiver
    const params = new URLSearchParams();
    if (inicio) params.append('inicio', inicio); // data inicial formato ISO8601
    if (fim) params.append('fim', fim); // data final formato ISO8601

    const response = await axios.get(
      `https://api.sandbox.btgpactual.com/v1/companies/${companyId}/pix-cash-in/instant-collections?${params.toString()}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    res.json({
      sucesso: true,
      total: response.data.cobs?.length || 0,
      cobrancas: response.data.cobs || response.data
    });

  } catch (error) {
    console.error('Erro ao listar cobranças Pix:', error.response?.data || error.message);
    res.status(500).json({
      erro: 'Falha ao listar cobranças Pix',
      detalhes: error.response?.data || error.message
    });
  }
}); */

// GET /api/pix/cobranca/:txid - Consulta uma cobrança especifica pelo txid
// Use isso pra verificar se o cliente ja pagou
/* app.get('/api/pix/cobranca/:txid', async (req, res) => {
  try {
    const token = await getValidToken();
    const { txid } = req.params;
    const { companyId } = req.query;

    if (!companyId) {
      return res.status(400).json({
        erro: 'companyId é obrigatorio como query param'
      });
    }

    const response = await axios.get(
      `https://api.sandbox.btgpactual.com/v1/companies/${companyId}/pix-cash-in/instant-collections/${txid}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    // aqui voce consegue ver se foi pago ou nao
    const isPago = response.data.status === 'CONCLUIDA';

    res.json({
      sucesso: true,
      pago: isPago,
      status: response.data.status,
      dados: response.data
    });

  } catch (error) {
    console.error('Erro ao consultar cobrança Pix:', error.response?.data || error.message);
    res.status(500).json({
      erro: 'Falha ao consultar cobrança Pix',
      detalhes: error.response?.data || error.message
    });
  }
}); */

// GET /api/boleto - Lista todos os boletos criados
// Util pra ver historico de boletos emitidos
/* app.get('/api/boleto', async (req, res) => {
  try {
    const token = await getValidToken();
    const { companyId, status, startDate, endDate } = req.query;

    if (!companyId) {
      return res.status(400).json({
        erro: 'companyId é obrigatorio como query param'
      });
    }

    // monta filtros opcionais
    const params = new URLSearchParams();
    if (status) params.append('status', status); // ex: REGISTERED, SETTLED
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await axios.get(`https://api.sandbox.btgpactual.com/v1/companies/${companyId}/bank-slips?${params.toString()}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    res.json({
      sucesso: true,
      total: response.data.bankSlips?.length || 0,
      boletos: response.data.bankSlips || response.data
    });

  } catch (error) {
    console.error('Erro ao listar boletos:', error.response?.data || error.message);
    res.status(500).json({
      erro: 'Falha ao listar boletos',
      detalhes: error.response?.data || error.message
    });
  }
});

// GET /api/boleto/:id - Consulta um boleto especifico
// Use pra verificar se o boleto foi pago
app.get('/api/boleto/:id', async (req, res) => {
  try {
    const token = await getValidToken();
    const { id } = req.params;
    const { companyId } = req.query;

    if (!companyId) {
      return res.status(400).json({
        erro: 'companyId é obrigatorio como query param'
      });
    }

    const response = await axios.get(
      `https://api.sandbox.btgpactual.com/v1/companies/${companyId}/bank-slips/${id}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    // verifica se foi liquidado (pago)
    const isPago = response.data.status === 'SETTLED';

    res.json({
      sucesso: true,
      pago: isPago,
      status: response.data.status,
      dados: response.data
    });

  } catch (error) {
    console.error('Erro ao consultar boleto:', error.response?.data || error.message);
    res.status(500).json({
      erro: 'Falha ao consultar boleto',
      detalhes: error.response?.data || error.message
    });
  }
}); */