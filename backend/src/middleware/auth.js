'use strict';

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'troque_este_valor_em_producao';

/**
 * Middleware de autenticação por JWT (RF6/RF7, RNF3).
 * Espera o header: Authorization: Bearer <token>
 */
function autenticar(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token de autenticação ausente.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.usuario = {
      id: payload.id,
      nome: payload.nome,
      email: payload.email,
      perfil: payload.perfil,
    };
    return next();
  } catch (_e) {
    return res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

/**
 * Restringe rotas a determinados perfis (ex.: somente coordenador).
 */
function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      return res.status(403).json({ erro: 'Acesso restrito ao seu perfil.' });
    }
    return next();
  };
}

module.exports = { autenticar, exigirPerfil, JWT_SECRET };
