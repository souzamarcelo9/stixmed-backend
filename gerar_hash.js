const bcrypt = require('bcrypt');
const saltRounds = 10;
const senhaPura = 'root'; // A senha que você quer

bcrypt.hash(senhaPura, saltRounds, (err, hash) => {
  if (err) throw err;
  console.log(`Senha Pura: ${senhaPura}`);
  console.log(`Hash Gerado: ${hash}`);
});