const Revendedor = require('../models/revendedor.model');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
const axios = require('axios');
const User = require('../models/user.model');

// ========================================================
// === 1. BUSCAR REVENDEDOR PELO userId (Rota Antiga) ===
// Nota: Esta rota é usada por outras funções e deve ser mantida.
// O nome dela na rota era ':userId', mas aqui ela busca.
// ========================================================
exports.getRevendedorByUserId = async (req, res) => {
  // ATENÇÃO: Esta rota só deve ser usada internamente ou por admin,
  // pois expõe dados do revendedor pelo ID de usuário. 
  // No Flutter, use a rota '/me'.
  const { userId } = req.params;

  try {
    const revendedor = await Revendedor.getRevendedorByUserId(userId);

     if (!revendedor)
      {
      return res.status(404).json({ error: 'Usuário não encontrado' });
      }
    
    res.json( {revendedor: revendedor});
  } catch (err) {
    console.error('Erro ao buscar usuário:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// ========================================================
// === 2. METAS (PROTEGIDA E REFATORADA) ===
// ========================================================
exports.getMetasRevendedor = async (req, res) => {
  // Não precisa do ID do usuário, o model busca a meta global
  try {
    const metas = await Revendedor.getMetas();
    
    if (!metas || metas.length === 0) {
      // Retorna 200 com lista vazia se não for encontrado, para evitar erro de frontend
      return res.status(200).json({ metas: {} }); 
    }

    res.status(200).json({ metas });

  } catch (err) {
    console.error('Erro ao buscar metas:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// ========================================================
// === 3. CAMPANHAS (PROTEGIDA E REFATORADA) ===
// ========================================================
exports.getCampanhas = async (req, res) => {
  try {
    const campanhas = await Revendedor.getCampanhas();
    
    if (!campanhas || campanhas.length === 0) {
      return res.status(200).json({ campanhas: [] });
    }
    
    // ATENÇÃO: O seu modelo 'getCampanhas' retorna apenas o primeiro resultado (rows[0]).
    // Se o frontend espera uma lista, o modelo precisa ser ajustado.
    // Retornando a lista aqui, assumindo que o modelo será ajustado.
    res.status(200).json({ campanhas }); 

  } catch (err) {
    console.error('Erro ao buscar campanhas:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};


 /**  GET /api/revendedor/me
 * Pega os dados do revendedor para o usuário que está logado.
 */
exports.getMeuPerfil = async (req, res) => {
  // O 'req.userId' é adicionado pelo seu middleware de 'verifyToken'
  const idUsuarioLogado = req.userId;
  
  if (!idUsuarioLogado) {
    return res.status(401).json({ error: 'Usuário não autenticado.' });
  }

  try {
    // Estamos usando a função que você já tem no seu model
    const revendedor = await Revendedor.getRevendedorByUserId(idUsuarioLogado);
    
    if (!revendedor) {
      return res.status(404).json({ error: 'Perfil de revendedor não encontrado.' });
    }

    res.json(revendedor);
  } catch (err) {
    console.error('Erro ao buscar perfil:', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};

/**
 * 2. PUT /api/revendedor/me
 * Atualiza os dados do revendedor para o usuário que está logado.
 */
exports.updateMeuPerfil = async (req, res) => {
  const idUsuarioLogado = req.userId;
  const { nome, wappNumber, email, linkRevendedor } = req.body;

  if (!idUsuarioLogado) {
    return res.status(401).json({ error: 'Usuário não autenticado.' });
  }

  // Validação básica
  if (!nome || !wappNumber || !email) {
    return res.status(400).json({ error: 'Campos obrigatórios (nome, wappNumber, email) estão faltando.' });
  }

  try {
    const dadosParaAtualizar = {
      nome,
      wappNumber,
      email,
      linkRevendedor: linkRevendedor || null // Aceita nulo se não for enviado
    };

    // Você precisará criar esta função no seu model
    const sucesso = await Revendedor.updateRevendedorByUserId(idUsuarioLogado, dadosParaAtualizar);

    if (!sucesso) {
      return res.status(404).json({ error: 'Perfil de revendedor não encontrado para atualizar.' });
    }
    
    // Retorna os dados atualizados
    res.json(dadosParaAtualizar);

  } catch (err) {
    console.error('Erro ao atualizar perfil:', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};

// --- ✨ NOVA FUNÇÃO DE UPLOAD ---
exports.uploadProfilePic = async (req, res) => {
  const idUsuarioLogado = req.userId;

  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
  }

  // O 'req.file.path' pode conter '\' (Windows). Normalize para '/' (web)
  // E pegue apenas o caminho relativo (a partir de 'uploads')
  const relativePath = path.join('uploads', 'profile_pics', req.file.filename).replace(/\\/g, '/');

  try {
    // Salva o caminho no banco de dados
    const success = await Revendedor.updateProfileImage(idUsuarioLogado, relativePath);

    if (success) {
      res.status(200).json({ 
        message: 'Foto atualizada com sucesso!',
        filePath: relativePath // Envia o novo caminho de volta para o app
      });
    } else {
      res.status(404).json({ error: 'Revendedor não encontrado.' });
    }
  } catch (err) {
    console.error('Erro ao salvar caminho da imagem:', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * POST /api/revendedor/request-termination
 * Inicia o processo de desligamento e gera link da ZapSign
 */
exports.requestTermination = async (req, res) => {
  const idUsuarioLogado = req.userId;

  try {
    // 1. Buscar os dados do revendedor (Nome, Email, CPF)
    //    (Vou assumir que o 'cpf' e 'idUsuario' estão na tb_revendedor)
    const revendedor = await Revendedor.getRevendedorByUserId(idUsuarioLogado);
    if (!revendedor) {
      return res.status(404).json({ error: 'Revendedor não encontrado.' });
    }

    // 2. Montar o payload para a ZapSign
    //    (Consulte a documentação da ZapSign para detalhes do seu template)
    const zapsignPayload = {
      template_id: process.env.ZAPSIGN_TEMPLATE_ID,
      signer: [
        {
          name: revendedor.nome,
          email: revendedor.email,
          // auth_mode: 'cpf', // Se quiser validar por CPF
          // official_id_value: revendedor.cpf, // CPF sem pontos/traços
        }
      ],
      // URL que a ZapSign chamará quando o documento for assinado
      url_webhook: `${process.env.API_BASE_URL}/api/zapsign/webhook`,
      // Para onde o usuário é redirecionado após assinar
      url_redirect: "https://seusite.com/obrigado-por-assinar", 
    };

    const zapSignPayloadSandbox = {
	 "name":"Deligamento de Colaborador",
	// "url_pdf":"https://zapsign.s3.amazonaws.com/2022/1/pdf/63d19807-cbfa-4b51-8571-215ad0f4eb98/ca42e7be-c932-482c-b70b-92ad7aea04be.pdf",
	"url_pdf":"https://sandbox.app.zapsign.com.br/verificar/e7d2ec1c-582c-4e35-b959-0960e2d73913", 
  "external_id": null,
	 "signers":[
		{ 
			"name":"Marcelo Souza"
		},
		{ 
			"name":"Marcelo Souza",
			"email":"souza.marcelo9@gmail.com",
			"auth_mode":"assinaturaTela",
			"send_automatic_email": true,
			"send_automatic_whatsapp": true,
            "order_group": null,
            "custom_message": "",
            "phone_country":"55",
			"phone_number":"21979549810",
            "lock_email":false,
            "blank_email":false,
            "hide_email":false,
			"lock_phone":false,
            "blank_phone":false,
			"hide_phone":false,
            "lock_name":false,
            "require_cpf":false,
            "cpf": "",
            "require_selfie_photo": true,
            "require_document_photo": true,
            "selfie_validation_type": "liveness-document-match",
            "selfie_photo_url":"",
            "document_photo_url":"",
            "document_verse_photo_url":"",
            "qualification": "",
            "external_id": "",
            "redirect_link": ""
		}
    ],
      "lang": "pt-br",
      "disable_signer_emails": false,
      "brand_logo": "",
    "brand_primary_color":"",
      "brand_name": "",
      "folder_path":"/",
      "created_by":"",
      "date_limit_to_sign": null,
      "signature_order_active": false,
      "observers":["test@observer.com"],
      "reminder_every_n_days": 0,
      "allow_refuse_signature": false,
      "disable_signers_get_original_file": false
  }

    // 3. Chamar a API da ZapSign para criar o link
   // const zapsignResponse = await axios.post(
     // 'https://api.zapsign.com.br/api/v2/docs/create-from-template/',
     // zapsignPayload,
     // {
     //   headers: {
     //     'Authorization': `Bearer ${process.env.ZAPSIGN_API_TOKEN}`,
     //     'Content-Type': 'application/json',
     //   },
     // }
    //);

    const zapsignResponse = await axios.post(
      'https://sandbox.api.zapsign.com.br/api/v1/docs',
      zapSignPayloadSandbox,
      {
        headers: {
          'Authorization': `Bearer ${process.env.ZAPSIGN_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    //const signUrl = zapsignResponse.data?.sign_url;
    const  signUrl = zapsignResponse.data?.signers[1]?.sign_url;

    if (!signUrl) {
      console.log(zapsignResponse);
      throw new Error('Falha ao gerar link de assinatura da ZapSign.');
      
    }
    
    // 4. Retorna o link para o Flutter
    res.status(200).json({ signUrl: signUrl });

  } catch (error) {
    console.error('Erro no requestTermination:', error.response ? error.response.data : error.message);
    res.status(500).json({ error: 'Erro ao iniciar processo de desligamento.' });
  }
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * GET /api/revendedor/ranking
 * Busca o ranking do usuário logado E o Top 10 geral.
 */
exports.getRanking = async (req, res) => {
  const idUsuarioLogado = req.userId;

  try {
    // 1. Descobrir qual revendedor está logado
    const revendedor = await Revendedor.getRevendedorByUserId(idUsuarioLogado);
    if (!revendedor) {
      return res.status(404).json({ error: 'Revendedor não encontrado.' });
    }

    // 2. Buscar o ranking específico desse revendedor
    const myRank = await Revendedor.getMyRank(revendedor.idRevendedor);
    
    // 3. Buscar o Top 10 geral
    const top10 = await Revendedor.getTop10();

    res.status(200).json({ myRank, top10 });

  } catch (error) {
    console.error('Erro ao buscar ranking:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};

/**
 * ✨ NOVA FUNÇÃO ✨
 * Rota: PUT /api/revendedor/preferencias
 * Atualiza as preferências do usuário (ex: notificações)
 */
exports.updatePreferencias = async (req, res) => {
  const idUsuarioLogado = req.userId;
  const { notificacoesAtivadas } = req.body;

  if (notificacoesAtivadas === undefined) {
    return res.status(400).json({ error: 'Campo "notificacoesAtivadas" é obrigatório.' });
  }

  try {
    
    const success = await User.updateNotificacoes(idUsuarioLogado, notificacoesAtivadas);

    if (success) {
      res.status(200).json({ message: 'Preferências atualizadas.' });
    } else {
      res.status(404).json({ error: 'Usuário não encontrado.' });
    }
  } catch (error) {
    console.error('Erro ao atualizar preferências:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};



