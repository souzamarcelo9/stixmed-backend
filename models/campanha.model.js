// ==== models/campanha.model.js ====
const db = require('../config/db');

exports.getAll = async () => {
  const [rows] = await db.query('SELECT * FROM tb_avisos where flgAtivo = 1');
  return rows;
};