'use strict';

const { pool, query } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { exigir } = require('../utils/validators');

const STATUS_VALIDOS = ['pendente', 'entregue', 'cancelada'];

/** RF3/RF4 - Listar e filtrar doações por período, status e categoria (WF04). */
const listar = asyncHandler(async (req, res) => {
  const { de, ate, status, categoria } = req.query;
  const pagina = Math.max(1, Number(req.query.pagina) || 1);
  const limite = Math.min(100, Math.max(1, Number(req.query.limite) || 10));
  const offset = (pagina - 1) * limite;

  const cond = [];
  const params = [];
  if (de) { cond.push('d.data_doacao >= ?'); params.push(de); }
  if (ate) { cond.push('d.data_doacao <= ?'); params.push(ate); }
  if (status) {
    if (!STATUS_VALIDOS.includes(status)) throw new AppError(400, 'Status inválido.');
    cond.push('d.status = ?'); params.push(status);
  }
  if (categoria) {
    cond.push(`EXISTS (
      SELECT 1 FROM doacao_item di
      JOIN item i ON i.id_item = di.id_item
      WHERE di.id_doacao = d.id_doacao AND i.id_categoria = ?)`);
    params.push(categoria);
  }
  const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';

  const totalRows = await query(`SELECT COUNT(*) AS total FROM doacao d ${where}`, params);
  const total = totalRows[0].total;

  const dados = await query(
    `SELECT d.id_doacao, d.id_doador, dr.nome AS doador_nome,
            d.data_doacao, d.descricao, d.status, d.data_entrega, d.data_criacao,
            (SELECT COUNT(*) FROM doacao_item di WHERE di.id_doacao = d.id_doacao) AS qtd_itens
       FROM doacao d
       JOIN doador dr ON dr.id_doador = d.id_doador
       ${where}
       ORDER BY d.data_doacao DESC, d.id_doacao DESC
       LIMIT ${limite} OFFSET ${offset}`,
    params
  );

  // Resumo do período filtrado (WF04 - "resumo do período").
  const resumoRows = await query(
    `SELECT d.status, COUNT(*) AS qtd FROM doacao d ${where} GROUP BY d.status`,
    params
  );
  const resumo = { pendente: 0, entregue: 0, cancelada: 0, total };
  resumoRows.forEach((r) => { resumo[r.status] = r.qtd; });

  res.json({ dados, total, pagina, limite, paginas: Math.ceil(total / limite) || 1, resumo });
});

/** Detalha uma doação com seus itens. */
const obter = asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT d.*, dr.nome AS doador_nome FROM doacao d
       JOIN doador dr ON dr.id_doador = d.id_doador
      WHERE d.id_doacao = ?`,
    [req.params.id]
  );
  if (!rows.length) throw new AppError(404, 'Doação não encontrada.');

  const itens = await query(
    `SELECT di.id_item, i.nome AS item_nome, c.nome AS categoria_nome,
            di.quantidade, di.data_adicao
       FROM doacao_item di
       JOIN item i ON i.id_item = di.id_item
       JOIN categoria c ON c.id_categoria = i.id_categoria
      WHERE di.id_doacao = ?`,
    [req.params.id]
  );

  res.json({ ...rows[0], itens });
});

/** RF2 - Registrar doação com data, descrição e itens (Must Have, WF03). */
const criar = asyncHandler(async (req, res) => {
  const { id_doador, data_doacao, descricao, itens } = req.body;
  exigir(req.body, ['id_doador', 'data_doacao', 'descricao']);

  if (!Array.isArray(itens) || itens.length === 0) {
    throw new AppError(400, 'Informe ao menos um item na doação.');
  }

  const doador = await query('SELECT id_doador FROM doador WHERE id_doador = ? AND ativo = TRUE', [id_doador]);
  if (!doador.length) throw new AppError(400, 'Doador inválido ou inativo.');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [doacao] = await conn.execute(
      `INSERT INTO doacao (id_doador, data_doacao, descricao, status)
       VALUES (?, ?, ?, 'pendente')`,
      [id_doador, data_doacao, descricao.trim()]
    );
    const idDoacao = doacao.insertId;

    for (const it of itens) {
      if (!it.id_item || !it.quantidade || Number(it.quantidade) <= 0) {
        throw new AppError(400, 'Cada item precisa de id_item e quantidade positiva.');
      }
      await conn.execute(
        `INSERT INTO doacao_item (id_doacao, id_item, quantidade, data_adicao)
         VALUES (?, ?, ?, CURDATE())`,
        [idDoacao, it.id_item, it.quantidade]
      );
    }

    await conn.commit();
    conn.release();

    const rows = await query('SELECT * FROM doacao WHERE id_doacao = ?', [idDoacao]);
    res.status(201).json(rows[0]);
  } catch (e) {
    await conn.rollback();
    conn.release();
    throw e;
  }
});

/** RF9 - Atualizar status da doação (pendente/entregue/cancelada). */
const atualizarStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!STATUS_VALIDOS.includes(status)) throw new AppError(400, 'Status inválido.');

  const dataEntrega = status === 'entregue' ? 'CURDATE()' : 'NULL';
  const r = await query(
    `UPDATE doacao SET status = ?, data_entrega = ${dataEntrega} WHERE id_doacao = ?`,
    [status, req.params.id]
  );
  if (!r.affectedRows) throw new AppError(404, 'Doação não encontrada.');

  const rows = await query('SELECT * FROM doacao WHERE id_doacao = ?', [req.params.id]);
  res.json(rows[0]);
});

module.exports = { listar, obter, criar, atualizarStatus };
