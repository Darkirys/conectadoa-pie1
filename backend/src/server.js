'use strict';

require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');

const apiRoutes = require('./routes');
const { errorHandler } = require('./middleware/errorHandler');
const { testConnection } = require('./config/db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// CORS: se FRONTEND_URL definido, restringe; senão libera (frontend é servido aqui).
app.use(cors(process.env.FRONTEND_URL ? { origin: process.env.FRONTEND_URL } : {}));
app.use(express.json());

// API
app.use('/api', apiRoutes);

// Frontend estático (HTML/CSS/JS) - servido pelo mesmo Express (RNF1)
const frontendDir = path.resolve(__dirname, '..', '..', 'frontend');
app.use(express.static(frontendDir));

// SPA fallback simples: rotas não-API caem no index.html
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Tratamento de erros
app.use(errorHandler);

async function iniciar() {
  try {
    await testConnection();
    console.log('[db] Conexão com o banco estabelecida.');
  } catch (e) {
    console.error('[db] Falha ao conectar no banco. Verifique o .env e o MySQL.', e.message);
  }
  app.listen(PORT, () => {
    console.log(`[server] ConectaDoa rodando em http://localhost:${PORT}`);
  });
}

iniciar();

module.exports = app;
