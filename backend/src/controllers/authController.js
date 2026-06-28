'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { exigir } = require('../utils/validators');
const { JWT_SECRET } = require('../middleware/auth');

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

/** RF6/RF7 - Autenticar usuário por e-mail e senha. */
const login = asyncHandler(async (req, res) => {
  const { email, senha } = req.body;
  exigir(req.body, ['email', 'senha']);

  const rows = await query(
    'SELECT id_usuario, nome, email, senha_hash, perfil, ativo FROM usuario WHERE email = ? LIMIT 1',
    [String(email).trim().toLowerCase()]
  );
  const usuario = rows[0];

  if (!usuario || !usuario.ativo) {
    throw new AppError(401, 'Credenciais inválidas.');
  }

  const ok = await bcrypt.compare(String(senha), usuario.senha_hash);
  if (!ok) {
    throw new AppError(401, 'Credenciais inválidas.');
  }

  const payload = {
    id: usuario.id_usuario,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
  };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  res.json({ token, usuario: payload });
});

/** Retorna o usuário do token atual. */
const eu = asyncHandler(async (req, res) => {
  res.json({ usuario: req.usuario });
});

module.exports = { login, eu };
