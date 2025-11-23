// ==== controllers/pacientes.controller.js ====
const Paciente = require('../models/paciente.model');

exports.listarPacientes = async (req, res) => {
  try {
    const pacientes = await Paciente.getAll();
    res.json(pacientes);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pacientes.' });
  }
};