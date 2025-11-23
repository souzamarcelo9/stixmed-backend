/**
 * Constante de uso geral para hashing de senhas.
 */
const saltRounds = 10;

/**
 * Gera um número aleatório inteiro de até 11 dígitos (0 a 99.999.999.999).
 * @returns {number} Número aleatório.
 */
function gerarNumeroAte11Digitos() {
  const max = 100_000_000_000; 
  const numeroAleatorio = Math.floor(Math.random() * max);
  return numeroAleatorio;
}

// 1. Exporta as funções e constantes que você quer tornar públicas.
module.exports = {
    saltRounds,
    gerarNumeroAte11Digitos
};