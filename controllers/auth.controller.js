// auth.controller.js

const User = require('../models/user.model');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer'); // <--- ADICIONE ISSO

/**
 * 📧 CONFIGURAÇÃO DO NODEMAILER
 * Configure com seu provedor de email (Gmail, SendGrid, Brevo, etc.)
 * Recomendo usar variáveis de ambiente (.env) para EMAIL_USER e EMAIL_PASS
 */
const transporter = nodemailer.createTransport({
  service: 'gmail', // Ex: 'gmail', ou configure seu SMTP
  auth: {
    user: process.env.EMAIL_USER, 
    pass: process.env.EMAIL_PASS, 
  },
});

/**
 * ==========================================================
 * 🔒 LOGIN (COM CORREÇÃO DE SEGURANÇA)
 * ==========================================================
 */
exports.login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findByUsername(username);
    if (!user) return res.status(401).json({ error: 'Usuário ou senha inválidos' });

     // --- ✨ VERIFICAÇÃO DE USUÁRIO ATIVO ✨ ---
    if (user.flgAtivo === 0) {
      return res.status(403).json({ error: 'Usuário inativo. Contate o suporte.' }); // 403 Forbidden
    }
    
    // --- SEGURANÇA ---
    // Valida a senha
    const isMatch = await bcrypt.compare(password, user.password);    
    
    if (!isMatch) {
      // resposta genérica para não informar se foi o usuário ou a senha que errou
      return res.status(401).json({ error: 'Usuário ou senha inválidos' });
    }    

    const token = jwt.sign({ id: user.id, username: user.idUsuario }, process.env.JWT_SECRET, {
      expiresIn: '1d'
    });

    res.json({ token, user: { id: user.id, username: user.idUsuario } });
  } catch (err) {
    console.error('Erro no login:', err);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
};


/**
 * ==========================================================
 * 1. ESQUECI A SENHA (Solicitar Código)
 * ==========================================================
 */
exports.forgotPassword = async (req, res) => {
  const { email } = req.body; // Você precisará pedir o email na tela de login

  try {
    // 1. Encontre o usuário pelo email
    
    const user = await User.findByEmail(email); 
    if (!user) {
      // ATENÇÃO: Por segurança, não informe que o email "não existe".
      // Apenas retorne OK, para evitar que descubram emails cadastrados.
      return res.status(200).json({ message: 'Se o email estiver cadastrado, um código foi enviado.' });
    }

    // 2. Gere um código de 6 dígitos
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // 3. Hash o código antes de salvar no banco
    const hashedCode = await bcrypt.hash(resetCode, 10);
    
    // 4. Defina um tempo de expiração (ex: 10 minutos)
    const expiryDate = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos a partir de agora

    // 5. Salve o HASH e a data de expiração no usuário
    // (Você precisará criar este método no seu user.model.js)
    await User.saveResetCode(user.id, hashedCode, expiryDate);
    console.log("enviando email...");
    
    // 6. Envie o email com o código (NÃO o hash)
    await transporter.sendMail({
      from: `"Seu App" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: 'Código de Redefinição de Senha',
      html: `
        <p>Olá ${user.nome},</p>
        <p>Você solicitou a redefinição de senha. Use o código abaixo para continuar:</p>
        <h2 style="font-size: 32px; letter-spacing: 4px; text-align: center;">
          <b>${resetCode}</b>
        </h2>
        <p>Este código expira em 10 minutos.</p>
        <p>Se você não solicitou isso, por favor, ignore este email.</p>
      `,
    });

    res.status(200).json({ message: 'Se o email estiver cadastrado, um código foi enviado.' });

  } catch (err) {
    console.error('Erro no forgotPassword:', err);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
};


/**
 * ==========================================================
 * 2. REDEFINIR SENHA (Validar Código e Mudar Senha)
 * ==========================================================
 */
exports.resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;

  try {
    // 1. Encontre o usuário pelo email
    const user = await User.findByEmail(email);
    if (!user) {
      console.log('Email não encontrado.' );
      return res.status(400).json({ error: 'Email não encontrado.' });
    }

    // 2. Verifica se o código não expirou
    if (!user.expiryDate || new Date() > new Date(user.expiryDate)) {
      console.log('Código expirado' );
      return res.status(400).json({ error: 'Código expirado.' });
    }

    // 3. Verificando se o código bate com o hash salvo no banco
    const isMatch = await bcrypt.compare(code, user.hashedCode);
    if (!isMatch) {
      console.log('Código não coincide com o digitado.' );
      return res.status(400).json({ error: 'Código inválido ou expirado.' });
    }

    // 4 - Hash na nova senha
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // 5. Atualiza a senha no banco e limpe os campos de reset
    
    await User.updatePasswordAndClearResetToken(user.id, hashedNewPassword);

    res.status(200).json({ message: 'Senha redefinida com sucesso!' });

  } catch (err) {
    console.error('Erro no resetPassword:', err);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
};