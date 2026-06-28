'use strict';

/**
 * Popula o banco com dados iniciais:
 * - usuario coordenador (login)
 * - usuario voluntario
 * - itens de exemplo nas categorias padrao
 * - alguns doadores e doacoes de demonstracao
 *
 * Uso: npm run seed
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, query } = require('../src/config/db');

async function upsertUsuario(nome, email, senha, perfil) {
  const hash = await bcrypt.hash(senha, 10);
  const e = email.toLowerCase();
  const existe = await query('SELECT id_usuario FROM usuario WHERE email = ?', [e]);
  if (existe.length) {
    await query(
      'UPDATE usuario SET nome = ?, senha_hash = ?, perfil = ?, ativo = TRUE WHERE email = ?',
      [nome, hash, perfil, e]
    );
  } else {
    await query(
      'INSERT INTO usuario (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)',
      [nome, e, hash, perfil]
    );
  }
}

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@conectadoa.org';
  const adminSenha = process.env.SEED_ADMIN_SENHA || 'admin123';
  const adminNome = process.env.SEED_ADMIN_NOME || 'Coordenador ConectaDoa';

  console.log('Criando usuarios...');
  await upsertUsuario(adminNome, adminEmail, adminSenha, 'coordenador');
  await upsertUsuario('Voluntario Demo', 'voluntario@conectadoa.org', 'voluntario123', 'voluntario');

  console.log('Garantindo categorias...');
  const categoriasPadrao = [
    ['Alimento', 'Itens alimenticios nao pereciveis'],
    ['Roupa', 'Roupas, calcados e acessorios'],
    ['Higiene', 'Itens de higiene pessoal e limpeza'],
    ['Outros', 'Demais itens recebidos pela ONG'],
  ];
  for (const [nome, desc] of categoriasPadrao) {
    const existe = await query('SELECT id_categoria FROM categoria WHERE nome = ?', [nome]);
    if (existe.length) {
      await query('UPDATE categoria SET descricao = ? WHERE nome = ?', [desc, nome]);
    } else {
      await query('INSERT INTO categoria (nome, descricao) VALUES (?, ?)', [nome, desc]);
    }
  }

  const cats = await query('SELECT id_categoria, nome FROM categoria');
  const catId = (n) => cats.find((c) => c.nome === n).id_categoria;

  console.log('Criando itens de exemplo...');
  const itens = [
    [catId('Alimento'), 'Cesta basica', 'alta'],
    [catId('Alimento'), 'Arroz 5kg', 'alta'],
    [catId('Alimento'), 'Feijao 1kg', 'media'],
    [catId('Roupa'), 'Agasalho infantil', 'media'],
    [catId('Roupa'), 'Cobertor', 'alta'],
    [catId('Higiene'), 'Kit higiene', 'media'],
    [catId('Higiene'), 'Fralda descartavel', 'alta'],
    [catId('Outros'), 'Brinquedo', 'baixa'],
  ];
  for (const [idc, nome, prio] of itens) {
    const existe = await query('SELECT id_item FROM item WHERE nome = ? AND id_categoria = ?', [nome, idc]);
    if (!existe.length) {
      await query('INSERT INTO item (id_categoria, nome, quantidade, prioridade) VALUES (?, ?, 0, ?)', [idc, nome, prio]);
    }
  }

  console.log('Criando doadores de exemplo...');
  const doadores = [
    ['Maria Silva', '52998224725', 'maria.silva@exemplo.com', '11999990001'],
    ['Joao Pereira', '11144477735', 'joao.pereira@exemplo.com', '11999990002'],
    ['Empresa Boa Vontade', '39053344705', 'contato@boavontade.com', '1133334444'],
  ];
  for (const [nome, cpf, email, tel] of doadores) {
    const existe = await query('SELECT id_doador FROM doador WHERE cpf = ?', [cpf]);
    if (!existe.length) {
      await query(
        'INSERT INTO doador (nome, cpf, email, telefone, data_cadastro) VALUES (?, ?, ?, ?, CURDATE())',
        [nome, cpf, email, tel]
      );
    }
  }

  console.log('Criando doacoes de exemplo...');
  const totalDoacoes = await query('SELECT COUNT(*) AS t FROM doacao');
  if (totalDoacoes[0].t === 0) {
    const ds = await query('SELECT id_doador FROM doador ORDER BY id_doador');
    const its = await query('SELECT id_item FROM item ORDER BY id_item');
    const hoje = new Date();
    const ym = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;

    const exemplos = [
      { doador: ds[0].id_doador, dia: '05', desc: 'Doacao de cestas basicas', status: 'entregue', itens: [[its[0].id_item, 10], [its[1].id_item, 20]] },
      { doador: ds[1].id_doador, dia: '12', desc: 'Roupas de inverno', status: 'pendente', itens: [[its[3].id_item, 15], [its[4].id_item, 8]] },
      { doador: ds[2].id_doador, dia: '18', desc: 'Kits de higiene e fraldas', status: 'pendente', itens: [[its[5].id_item, 30], [its[6].id_item, 40]] },
    ];

    for (const e of exemplos) {
      const r = await query(
        'INSERT INTO doacao (id_doador, data_doacao, descricao, status, data_entrega) VALUES (?, ?, ?, ?, ?)',
        [e.doador, `${ym}-${e.dia}`, e.desc, e.status, e.status === 'entregue' ? `${ym}-${e.dia}` : null]
      );
      for (const [idItem, q] of e.itens) {
        await query('INSERT INTO doacao_item (id_doacao, id_item, quantidade, data_adicao) VALUES (?, ?, ?, CURDATE())', [r.insertId, idItem, q]);
      }
    }
  }

  console.log('\nSeed concluido.');
  console.log(`  Coordenador: ${adminEmail} / ${adminSenha}`);
  console.log('  Voluntario : voluntario@conectadoa.org / voluntario123');
  await pool.end();
}

main().catch((e) => {
  console.error('Erro no seed:', e);
  process.exit(1);
});
