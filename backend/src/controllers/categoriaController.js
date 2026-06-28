'use strict';

const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { exigir } = require('../utils/validators');

/** RF10 - Gerenciar categorias de itens doados. */
const listar = asyncHandler(async (req, res) => {
  const dados = await query(
    'SELECT id_categoria, nome, descricao, ativa FROM categoria ORDER BY nome ASC'
  );
  res.json({ dados });
});

const criar = asyncHandler(async (req, res) => {
  const { nome, descricao } = req.body;
  exigir(req.body, ['nome']);
  const r = await query('INSERT INTO categoria (nome, descricao) VALUES (?, ?)', [
    nome.trim(),
    descricao ? descricao.trim() : null,
  ]);
  const rows = await query('SELECT * FROM categoria WHERE id_categoria = ?', [r.insertId]);
  res.status(201).json(rows[0]);
});

const atualizar = asyncHandler(async (req, res) => {
  const { nome, descricao, ativa } = req.body;
  exigir(req.body, ['nome']);
  const r = await query(
    'UPDATE categoria SET nome = ?, descricao = ?, ativa = ? WHERE id_categoria = ?',
    [nome.trim(), descricao ? descricao.trim() : null, ativa === false ? false : true, req.params.id]
  );
  if (!r.affectedRows) throw new AppError(404, 'Categoria não encontrada.');
  const rows = await query('SELECT * FROM categoria WHERE id_categoria = ?', [req.params.id]);
  res.json(rows[0]);
});

module.exports = { listar, criar, atualizar };
