'use strict';

/**
 * Cria o banco de dados e todas as tabelas automaticamente no MySQL/MariaDB,
 * sem precisar rodar o comando `mysql -u root -p < schema.sql`.
 *
 * Uso: npm run db:init
 *
 * Pré-requisitos: ter o servidor MySQL/MariaDB instalado e em execução, e o
 * arquivo backend/.env configurado com DB_HOST, DB_PORT, DB_USER, DB_PASSWORD.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';

  const schemaPath = path.resolve(__dirname, '..', '..', 'database', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log(`Conectando em ${user}@${host}:${port} ...`);
  let conn;
  try {
    // Conecta SEM selecionar database (ela ainda pode não existir) e
    // habilita múltiplos comandos para rodar o schema inteiro de uma vez.
    conn = await mysql.createConnection({
      host, port, user, password,
      multipleStatements: true,
    });
  } catch (e) {
    console.error('\nNão foi possível conectar ao MySQL/MariaDB.');
    console.error('Verifique se o servidor está rodando e se as credenciais no .env estão corretas.');
    console.error('Detalhe:', e.message);
    process.exit(1);
  }

  try {
    console.log('Executando schema.sql (cria o banco "conectadoa" e as tabelas)...');
    await conn.query(sql);
    console.log('\nBanco e tabelas criados com sucesso.');
    console.log('Agora rode:  npm run seed   (dados iniciais)  e depois  npm start');
  } catch (e) {
    console.error('Erro ao executar o schema:', e.message);
    process.exit(1);
  } finally {
    await conn.end();
  }
}

main();
