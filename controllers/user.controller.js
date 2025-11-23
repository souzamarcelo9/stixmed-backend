const User = require('../models/user.model');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Rev = require('../models/revendedor.model');
const { gerarNumeroAte11Digitos } = require('../util/util'); 

exports.getUserByUsername = async (req, res) => {
  const { username } = req.params;

  try {
    const user = await User.getUserByUsername(username);

     if (!user)
      return res.status(404).json({ error: 'Usuário não encontrado' });
    
    res.json( {user: user});
  } catch (err) {
    console.error('Erro ao buscar usuário:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

exports.createUser = async (req, res) => {
  const { username, email, password } = req.body;

  // 1. Validação básica
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }

  try {
    // 2. Verifica se usuário ou email já existem
    const userExists = await User.findByUsername(username);
    if (userExists) {
      return res.status(400).json({ error: 'Nome de usuário já existe.' });
    }
   
    const emailExists = await User.findByEmail(email);
    if (emailExists) {
       return res.status(400).json({ error: 'Email já cadastrado.' });
    }

    // 3. HASH A SENHA - O Ponto Chave!
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 4. Cria o usuário no banco
    
    const newUser = {
      username: username,
      email: email,
      password: hashedPassword, // Salva o HASH, não a senha pura
      codPerfil: 2,
      dtCriacao:new Date(),
      usuarioModf:'dba',
      nome:username,
      dtModf:new Date()
    };

    const createdUser = await User.create(newUser);
    
     // 5. Cria o revendedor com dados básicos
    
    const newRevendedor = {
      nome:'Novo Revendedor',
      wappNumber:'00 00000-0000',
      email:newUser.email,
      dtAdesao:new Date(),
      cpf:'00000000000',
      dtCriacao:new Date(),
      nroMatricula:gerarNumeroAte11Digitos(), 
      idUsuario:createdUser.id,
      linkRevendedor:''          
    };
    
    await Rev.create(newRevendedor);

    // Não retorne a senha, mesmo hasheada
    res.status(201).json({ 
      message: 'Usuário criado com sucesso!', 
      userId: createdUser.id 
    });

  } catch (err) {
    console.error('Erro ao criar usuário:', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
};
