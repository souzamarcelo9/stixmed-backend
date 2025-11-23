// Estrutura do projeto Node.js (Express + MySQL)
// Diretório raiz: stixmed-backend

// 1. Instale as dependências:
// npm init -y
// npm install express cors dotenv mysql2 helmet express-validator

// 2. Estrutura de pastas:
// stixmed-backend/


// ==== server.js ====
const path = require('path');
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const helmet = require('helmet');
const pacientesRoutes = require('./routes/pacientes.routes');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const vendasRoutes = require('./routes/vendas.routes');
const revendedorRoutes = require('./routes/revendedor.routes');
const pagamentoRoutes = require('./routes/pagamento.routes');
const btgPixService = require('./services/btgService');
const qs = require('qs'); // para form-urlencoded
const tiposPlanoRoutes = require('./routes/planos.routes');
const { randomUUID } = require('crypto');
const protocoloRoutes = require('./routes/protocolo.routes');
const zapsignRoutes = require('./routes/zapsignRoutes');
const campanhaRoutes = require('./routes/campanha.routes');
const Planos = require('./models/tiposPlano.model');
const tarefaRoutes = require('./routes/tarefa.routes');
const webhookRoutes = require('./routes/webhookRoutes');

require('dotenv').config();

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

// Serve arquivos estáticos da pasta 'uploads'
// Isso permite que o app acesse http://localhost:3000/uploads/profile_pics/foto.jpg
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/pacientes', pacientesRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/vendas', vendasRoutes);
app.use('/api/revendedor', revendedorRoutes);
app.use('/api/pagamento', pagamentoRoutes);
app.use('/api/planos',tiposPlanoRoutes);
app.use('/api/protocolo',protocoloRoutes);
app.use('/api/zapsign',zapsignRoutes);
app.use('/api/campanha',campanhaRoutes);
app.use('/api/tarefas', tarefaRoutes);
app.use('/api/webhooks', webhookRoutes);

// Variavel global pra guardar o token - depois que conseguir o token no callback ele fica salvo aqui
let accessToken = null;
let tokenExpiry = null;

// funcao auxiliar pra pegar token valido - se tiver expirado vai dar erro
async function getValidToken() {
  if (accessToken && tokenExpiry && Date.now() < tokenExpiry) {
    return accessToken;
  }
  throw new Error('Token expirado ou ainda nao foi gerado. Acesse o /callback primeiro pra gerar o token.');
}

// ============================================
// FIM DOS EXEMPLOS
// ============================================
// ============================================
// 🔒 ENDPOINT DE CALLBACK DE AUTORIZAÇÃO (BTG)
// ============================================
app.get('/callback', async (req, res) => {
  const code = req.query.code;

  if (!code) {
    return res.status(400).json({ erro: 'Código de autorização ausente.' });
  }

  console.log("chegou no callback -> code válido recuperado");
  try {
    const redirectUri = 'https://backend-stixmed-service-324030259977.us-central1.run.app/callback';
    const tokenEndpoint = 'https://id.sandbox.btgpactual.com/oauth2/token';
    const basicAuth = Buffer.from(`${process.env.BTG_CLIENT_ID}:${process.env.BTG_CLIENT_SECRET}`).toString('base64');
    console.log(`Autenticação Basic : ${basicAuth}`);
    console.log(`CLIENT_ID: ${process.env.BTG_CLIENT_ID}`);
    console.log(`CLIENT_SECRET: ${process.env.BTG_CLIENT_SECRET}`);

    const response = await axios.post(tokenEndpoint,
      qs.stringify({
        code: code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${basicAuth}`
        }
      }
    );

    const tokenData = response.data;
    console.log('Token obtido com sucesso:', tokenData);

    // salva o token na variavel global pra usar nos outros endpoints
    accessToken = tokenData.access_token;
    // calcula quando o token vai expirar (em milisegundos)
    tokenExpiry = Date.now() + (tokenData.expires_in * 1000);

    console.log(`Token salvo! Expira em ${tokenData.expires_in} segundos`);

    await btgPixService.salvarTokenBTG(accessToken,tokenData.token_type,300);
   
   // ✅ redireciona para o app Flutter com deep link
   res.redirect(`/btg-sucesso?status=ok`);
    //res.redirect(`ctnsaude://auth/callback?status=ok`);
    /* res.json({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      mensagem: 'Token obtido e salvo com sucesso! Agora voce pode usar os endpoints de Pix e Boleto.'
    }); */
  }
  catch (error)
  {
    if (error.response) 
    {
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
      console.error('Data:', error.response.data);
    } 
    else 
    {
     console.error('Erro:', error.message);
    }
    res.redirect(`ctnsaude://auth/callback?status=erro`);
    //console.log('Erro ao trocar código por token_NOVO_DEPLOY:', error.response?.data || error.message);
    //res.status(500).json({
    //  erro: 'Falha ao trocar código por token.Resposta do backend https://backend-stixmed-service-324030259977.us-central1.run.app',
    //  detalhes: error.response?.data || error.message
    //});
  }
});

app.get('/btg-sucesso', (req, res) => {
  const status = req.query.status;

  res.send(`
    <html>
      <head>
        <title>Redirecionando...</title>
        <script>
          setTimeout(function() {
            window.location.href = "ctnsaude://auth/callback?status=${status}";
            history.go(-3);
          }, 1000); // delay para garantir execução
        </script>
      </head>
      <body>
        <p style="font-family: sans-serif">Redirecionando de volta para o aplicativo...</p>
        <p style="text-align:center">Caso nada aconteça, <a href="ctnsaude://auth/callback?status=ok">clique aqui</a>.</p>
      </body>
    </html>
  `);
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
