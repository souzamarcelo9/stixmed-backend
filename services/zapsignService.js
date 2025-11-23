const axios = require('axios');
const FormData = require('form-data');

// ** VARIÁVEIS DE CONFIGURAÇÃO DO SANDBOX **
const ZAPSIGN_API_TOKEN = 'SEU_TOKEN_DE_API_AQUI'; // Use o token obtido na sua conta ZapSign
const ZAPSIGN_BASE_URL = 'https://sandbox.api.zapsign.com.br/api/v1'; // URL do ambiente de testes


/**
 * Cria um documento na ZapSign (Ambiente Sandbox), anexa o PDF e define os signatários.
 */
async function criarDocumentoZapSignSandbox(localFilePath, documentName, signatarios) {
    
    // 1. ANEXAR O ARQUIVO PDF E CRIAR O DOCUMENTO
    console.log(`1. Enviando arquivo para o Sandbox: ${documentName}`);
    
    const form = new FormData();
    form.append('file', fs.createReadStream(localFilePath));
    form.append('name', documentName);
    form.append('detect_fields', 'false'); // Opcional, mantemos 'false'

    let documentId;
    
    try {
        // Usa o endpoint de upload do Sandbox: ${ZAPSIGN_BASE_URL}/docs/upload/
        const uploadResponse = await axios.post(`${ZAPSIGN_BASE_URL}/docs/upload/`, form, {
            headers: {
                ...form.getHeaders(),
                'Authorization': `Token ${ZAPSIGN_API_TOKEN}`
            }
        });

        documentId = uploadResponse.data.id; 
        console.log(`Documento criado no Sandbox com ID: ${documentId}`);

    } catch (error) {
        // Lidar com erros de API
        console.error("Erro ao enviar o documento para ZapSign Sandbox:", error.response ? error.response.data : error.message);
        throw new Error("Falha ao criar o documento na ZapSign Sandbox.");
    }

    // 2. ADICIONAR OS SIGNATÁRIOS (PARTES) AO DOCUMENTO
    console.log(`2. Adicionando signatários ao documento ID: ${documentId}`);
    
    const partesData = signatarios.map(signer => ({
        name: signer.nome,
        email: signer.email,
        type: 'sign', 
        auth_methods: ['email'] // Métodos de autenticação simples
    }));

    try {
        // Usa o endpoint de partes do Sandbox: ${ZAPSIGN_BASE_URL}/docs/{documentId}/parts/
        const partesResponse = await axios.post(`${ZAPSIGN_BASE_URL}/docs/${documentId}/parts/`, {
            parts: partesData
        }, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Token ${ZAPSIGN_API_TOKEN}`
            }
        });

        // 3. RECUPERAR OS LINKS DE ASSINATURA (Que também serão do Sandbox)
        const linksDeAssinatura = partesResponse.data.parts.map(part => ({
            nome: part.name,
            email: part.email,
            // A 'sign_url' retornada também apontará para o domínio 'sandbox.app.zapsign.com.br'
            url_assinatura: part.sign_url 
        }));

        console.log("Links de assinatura do Sandbox gerados com sucesso.");
        return {
            document_id: documentId,
            links: linksDeAssinatura
        };

    } catch (error) {
        console.error("Erro ao adicionar signatários no Sandbox:", error.response ? error.response.data : error.message);
        throw new Error("Falha ao adicionar signatários no Sandbox.");
    }
}
