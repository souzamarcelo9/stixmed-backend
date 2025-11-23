const Revendedor = require('../models/revendedor.model');
const User = require('../models/user.model');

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
  
  // 5. Sempre retorne 200 para a ZapSign parar de enviar o evento.
  res.status(200).send('OK');
};
