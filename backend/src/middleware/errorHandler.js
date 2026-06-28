'use strict';

/** Erro de aplicacao com status HTTP. */
class AppError extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

/** Captura erros lancados em controllers async. */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

/** Handler global de erros. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ erro: err.message });
  }

  // Violacao de UNIQUE (MySQL: ER_DUP_ENTRY; SQLite: UNIQUE constraint failed).
  const dupMysql = err && err.code === 'ER_DUP_ENTRY';
  const dupSqlite = err && err.code === 'ERR_SQLITE_ERROR' && /UNIQUE/i.test(err.message || '');
  if (dupMysql || dupSqlite) {
    return res.status(409).json({ erro: 'Registro ja existe (valor duplicado).' });
  }

  console.error('[erro]', err);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { AppError, asyncHandler, errorHandler };
