'use strict';

const { query } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * Resolve o intervalo do mês de referência (formato YYYY-MM).
 * Padrão: mês atual.
 */
function intervaloMes(mesRef) {
  let ano;
  let mes;
  if (/^\d{4}-\d{2}$/.test(mesRef || '')) {
    [ano, mes] = mesRef.split('-').map(Number);
  } else {
    const hoje = new Date();
    ano = hoje.getFullYear();
    mes = hoje.getMonth() + 1;
  }
  const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
  const ultimoDia = new Date(ano, mes, 0).getDate();
  const fim = `${ano}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
  return { inicio, fim, rotulo: `${String(mes).padStart(2, '0')}/${ano}` };
}

/** Calcula os números do relatório mensal (RF5). */
async function calcular(mesRef) {
  const { inicio, fim, rotulo } = intervaloMes(mesRef);

  const kpiRows = await query(
    `SELECT
        COUNT(*) AS total_doacoes,
        SUM(status = 'entregue') AS entregues,
        SUM(status = 'pendente') AS pendentes,
        SUM(status = 'cancelada') AS canceladas,
        COUNT(DISTINCT id_doador) AS doadores_ativos
       FROM doacao
      WHERE data_doacao BETWEEN ? AND ?`,
    [inicio, fim]
  );
  const kpis = kpiRows[0];

  const porCategoria = await query(
    `SELECT c.id_categoria, c.nome AS categoria,
            COUNT(DISTINCT d.id_doacao) AS doacoes,
            COALESCE(SUM(di.quantidade), 0) AS itens
       FROM categoria c
       LEFT JOIN item i ON i.id_categoria = c.id_categoria
       LEFT JOIN doacao_item di ON di.id_item = i.id_item
       LEFT JOIN doacao d ON d.id_doacao = di.id_doacao
             AND d.data_doacao BETWEEN ? AND ?
      GROUP BY c.id_categoria, c.nome
      ORDER BY itens DESC, c.nome`,
    [inicio, fim]
  );

  return {
    mes: rotulo,
    periodo: { inicio, fim },
    kpis: {
      total_doacoes: Number(kpis.total_doacoes) || 0,
      entregues: Number(kpis.entregues) || 0,
      pendentes: Number(kpis.pendentes) || 0,
      canceladas: Number(kpis.canceladas) || 0,
      doadores_ativos: Number(kpis.doadores_ativos) || 0,
    },
    por_categoria: porCategoria.map((r) => ({
      categoria: r.categoria,
      doacoes: Number(r.doacoes),
      itens: Number(r.itens),
    })),
  };
}

/** RF5 - Gerar relatório mensal (JSON para WF05). */
const mensal = asyncHandler(async (req, res) => {
  const dados = await calcular(req.query.mes);
  res.json(dados);
});

/** RF8 - Exportar relatório em CSV (Could Have). */
const exportarCsv = asyncHandler(async (req, res) => {
  const dados = await calcular(req.query.mes);

  const linhas = [];
  linhas.push('Relatorio Mensal ConectaDoa');
  linhas.push(`Mes de referencia;${dados.mes}`);
  linhas.push('');
  linhas.push('Indicador;Valor');
  linhas.push(`Total de doacoes;${dados.kpis.total_doacoes}`);
  linhas.push(`Entregues;${dados.kpis.entregues}`);
  linhas.push(`Pendentes;${dados.kpis.pendentes}`);
  linhas.push(`Canceladas;${dados.kpis.canceladas}`);
  linhas.push(`Doadores ativos;${dados.kpis.doadores_ativos}`);
  linhas.push('');
  linhas.push('Categoria;Doacoes;Itens');
  dados.por_categoria.forEach((c) => {
    linhas.push(`${c.categoria};${c.doacoes};${c.itens}`);
  });

  const csv = '﻿' + linhas.join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="relatorio_${dados.mes.replace('/', '-')}.csv"`);
  res.send(csv);
});

module.exports = { mensal, exportarCsv };
