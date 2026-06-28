'use strict';

const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { exigir, emailValido, cpfValido, soDigitos } = require('../utils/validators');

/** RF1/RF3 - Listar doadores com busca em tempo real e paginação (WF02). */
const listar = asyncHandler(async (req, res) => {
  const busca = (req.query.busca || '').trim();
  const pagina = Math.max(1, Number(req.query.pagina) || 1);
  const limite = Math.min(100, Math.max(1, Number(req.query.limite) || 10));
  const offset = (pagina - 1) * limite;

  let where = 'WHERE ativo = TRUE';
  const params = [];
  if (busca) {
    where += ' AND (nome LIKE ? OR email LIKE ? OR cpf LIKE ?)';
    const like = `%${busca}%`;
    params.push(like, like, like);
  }

  const totalRows = await query(`SELECT COUNT(*) AS total FROM doador ${where}`, params);
  const total = totalRows[0].total;

  const dados = await query(
    `SELECT id_doador, nome, cpf, email, telefone, data_cadastro, ativo
       FROM doador ${where}
       ORDER BY nome ASC
       LIMIT ${limite} OFFSET ${offset}`,
    params
  );

  res.json({ dados, total, pagina, limite, paginas: Math.ceil(total / limite) || 1 });
});

const obter = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM doador WHERE id_doador = ?', [req.params.id]);
  if (!rows.length) throw new AppError(404, 'Doador não encontrado.');
  res.json(rows[0]);
});

/** RF1 - Cadastrar doador (Must Have). */
const criar = asyncHandler(async (req, res) => {
  const { nome, cpf, email, telefone } = req.body;
  exigir(req.body, ['nome', 'cpf', 'email']);

  if (!emailValido(email)) throw new AppError(400, 'E-mail inválido.');
  if (!cpfValido(cpf)) throw new AppError(400, 'CPF inválido.');

  const cpfFmt = soDigitos(cpf);
  const result = await query(
    `INSERT INTO doador (nome, cpf, email, telefone, data_cadastro, ativo)
     VALUES (?, ?, ?, ?, CURDATE(), TRUE)`,
    [nome.trim(), cpfFmt, String(email).trim().toLowerCase(), telefone ? soDigitos(telefone) : null]
  );

  const rows = await query('SELECT * FROM doador WHERE id_doador = ?', [result.insertId]);
  res.status(201).json(rows[0]);
});

/** RF1 - Editar doador (WF02, UC04). */
const atualizar = asyncHandler(async (req, res) => {
  const { nome, cpf, email, telefone } = req.body;
  exigir(req.body, ['nome', 'cpf', 'email']);
  if (!emailValido(email)) throw new AppError(400, 'E-mail inválido.');
  if (!cpfValido(cpf)) throw new AppError(400, 'CPF inválido.');

  const existe = await query('SELECT id_doador FROM doador WHERE id_doador = ?', [req.params.id]);
  if (!existe.length) throw new AppError(404, 'Doador não encontrado.');

  await query(
    `UPDATE doador SET nome = ?, cpf = ?, email = ?, telefone = ? WHERE id_doador = ?`,
    [nome.trim(), soDigitos(cpf), String(email).trim().toLowerCase(),
     telefone ? soDigitos(telefone) : null, req.params.id]
  );

  const rows = await query('SELECT * FROM doador WHERE id_doador = ?', [req.params.id]);
  res.json(rows[0]);
});

/** Inativa o doador (exclusão lógica para preservar histórico de doações). */
const inativar = asyncHandler(async (req, res) => {
  const r = await query('UPDATE doador SET ativo = FALSE WHERE id_doador = ?', [req.params.id]);
  if (!r.affectedRows) throw new AppError(404, 'Doador não encontrado.');
  res.json({ mensagem: 'Doador inativado.' });
});

module.exports = { listar, obter, criar, atualizar, inativar };
