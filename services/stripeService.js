// services/btgPixService.js
const axios = require('axios');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);


async function gerarPagtoStripe({ nome, email, valor, idPaciente }) {
  
  try {
    const response = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer_email: email,
      line_items: [{
        price_data: {
          currency: 'brl',
          product_data: {
            name: `Pagamento do paciente ${nome}`,
          },
          unit_amount: valor * 100, // em centavos
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: 'https://auth.stixmed.med.br/pagamento-sucesso',
      cancel_url: 'https://auth.stixmed.med.br/pagamento-cancelado',
      metadata: {
        idPaciente
      }
    });
    console.log("Sessão stripe gerada com sucesso");
    //console.log(response);

    return response; // Contém qrCode, image (base64), txid etc.
  } 
  catch (error) 
  {
    console.error('Erro ao gerar serviço stripe:', error.response?.data || error.message);
    throw new Error('Falha ao gerar serviço stripe');
  }
}

module.exports = {  
  gerarPagtoStripe
};
