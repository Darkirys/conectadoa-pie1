'use strict';

const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { exigir } = require('../utils/validators');

const PRIORIDADES = ['baixa', 'media', 'alta'];

/** Lista itens (usado no cadastro de doação - WF03). */
const listar = asyncHandler(async (req, res) => {
  const dados = await query(
    `SELECT i.id_item, i.nome, i.quantidade, i.prioridade, i.ativo,
            i.id_categoria, c.nome AS categoria_nome
       FROM item i
       JOIN categoria c ON c.id_categoria = i.id_categoria
      WHERE i.ativo = TRUE
      ORDER BY c.nome, i.nome`
  );
  res.json({ dados });
});

const criar = asyncHandler(async (req, res) => {
  const { id_categoria, nome, quantidade, prioridade } = req.body;
  exigir(req.body, ['id_categoria', 'nome']);
  const prio = PRIORIDADES.includes(prioridade) ? prioridade : 'media';

  const cat = await query('SELECT id_categoria FROM categoria WHERE id_categoria = ?', [id_categoria]);
  if (!cat.length) throw new AppError(400, 'Categoria inválida.');

  const r = await query(
    'INSERT INTO item (id_categoria, nome, quantidade, prioridade) VALUES (?, ?, ?, ?)',
    [id_categoria, nome.trim(), Number(quantidade) || 0, prio]
  );
  const rows = await query('SELECT * FROM item WHERE id_item = ?', [r.insertId]);
  res.status(201).json(rows[0]);
});

module.exports = { listar, criar };
