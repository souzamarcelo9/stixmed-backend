// services/btgPixService.js
const axios = require('axios');
const db = require('../config/db');

const BTG_PIX_BASE_URL = 'https://api.sandbox.empresas.btgpactual.com';//'https://api.sandbox.btg.com.br';
const CLIENT_ID = process.env.BTG_CLIENT_ID;
const CLIENT_SECRET = process.env.BTG_CLIENT_SECRET;

/**
 * Obtém token de acesso OAuth2.0 do BTG Pactual
 */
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

async function obterAccessTokenValido() {
 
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
}

/**
 * Gera QR Code para pagamento PIX
 * @param {Object} dados - Dados do pagamento
 * @param {number} dados.amount - Valor a ser pago (ex: 129.90)
 * @param {string} dados.document - CPF ou CNPJ do pagador (somente números)
 * @param {string} dados.name - Nome do pagador
 * @param {string} dados.reference - Referência única (ex: id do pedido)
 * @param {number} [dados.expiration=300] - Tempo de expiração do QR em segundos (opcional)
 */
async function gerarQrCodePix({ amount, document, name, reference, expiration = 300 }) {
  
  
  const token = await obterTokenBTG();

   try {
    const payload = {
        amount: amount.toFixed(2),
        payer: {
        document,
        name
    },
    reference,
    expiration: 300
  };


const resposta = await axios.post(
  'https://api.sandbox.btg.com.br/pix/qrcode',
  payload,
    {
      headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
      }
    }
  );

  return {
    qr_code_base64: resposta.data.qr_code_base64,
    qr_code_text: resposta.data.qr_code_text,
  };
   
  } 
  catch (error) {
    console.error('Erro ao gerar QR Code PIX:', error.response?.data || error.message);
    throw new Error('Falha ao gerar QR Code PIX');
  }
}

// Salva o token ao receber no callback
async function salvarTokenBTG (access_token, token_type, expires_in) {
  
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


module.exports = {
  obterTokenBTG,
  gerarQrCodePix,
  salvarTokenBTG,
  obterAccessTokenValido
};
