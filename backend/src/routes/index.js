'use strict';

const express = require('express');
const { autenticar, exigirPerfil } = require('../middleware/auth');

const auth = require('../controllers/authController');
const doador = require('../controllers/doadorController');
const doacao = require('../controllers/doacaoController');
const categoria = require('../controllers/categoriaController');
const item = require('../controllers/itemController');
const relatorio = require('../controllers/relatorioController');

const router = express.Router();

// Saúde da API
router.get('/health', (req, res) => res.json({ ok: true, servico: 'ConectaDoa API' }));

// Autenticação (público)
router.post('/auth/login', auth.login);
router.get('/auth/eu', autenticar, auth.eu);

// A partir daqui, tudo exige token (RNF3)
router.use(autenticar);

// Doadores (RF1, RF3) - cadastro/edição restritos a coordenador (RF1)
router.get('/doadores', doador.listar);
router.get('/doadores/:id', doador.obter);
router.post('/doadores', exigirPerfil('coordenador'), doador.criar);
router.put('/doadores/:id', exigirPerfil('coordenador'), doador.atualizar);
router.delete('/doadores/:id', exigirPerfil('coordenador'), doador.inativar);

// Doações (RF2, RF3, RF4, RF9)
router.get('/doacoes', doacao.listar);
router.get('/doacoes/:id', doacao.obter);
router.post('/doacoes', doacao.criar);
router.patch('/doacoes/:id/status', doacao.atualizarStatus);

// Categorias (RF10) e itens
router.get('/categorias', categoria.listar);
router.post('/categorias', exigirPerfil('coordenador'), categoria.criar);
router.put('/categorias/:id', exigirPerfil('coordenador'), categoria.atualizar);
router.get('/itens', item.listar);
router.post('/itens', exigirPerfil('coordenador'), item.criar);

// Relatório mensal (RF5) e exportação (RF8) - coordenador
router.get('/relatorios/mensal', exigirPerfil('coordenador'), relatorio.mensal);
router.get('/relatorios/mensal/csv', exigirPerfil('coordenador'), relatorio.exportarCsv);

module.exports = router;
