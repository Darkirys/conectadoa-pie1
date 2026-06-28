'use strict';

/**
 * Camada de acesso ao banco com suporte a dois modos:
 *   - DB_CLIENT=mysql (padrao): MySQL/MariaDB (stack oficial do documento).
 *   - DB_CLIENT=sqlite: banco embutido via node:sqlite, sem instalar servidor.
 *
 * Ambos expoem a mesma interface: query(), pool.getConnection() e testConnection().
 */

const DB_CLIENT = (process.env.DB_CLIENT || 'mysql').toLowerCase();

let impl;
if (DB_CLIENT === 'sqlite') {
  impl = criarSqlite();
} else {
  impl = criarMysql();
}

module.exports = impl;

/* ============================================================
   MySQL / MariaDB
   ============================================================ */
function criarMysql() {
  const mysql = require('mysql2/promise');

  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'conectadoa',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true,
    charset: 'utf8mb4_unicode_ci',
  });

  async function query(sql, params = []) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  async function testConnection() {
    const conn = await pool.getConnection();
    try { await conn.ping(); } finally { conn.release(); }
  }

  return { pool, query, testConnection, cliente: 'mysql' };
}

/* ============================================================
   SQLite embutido (node:sqlite)
   ============================================================ */
function criarSqlite() {
  const path = require('path');
  const fs = require('fs');
  const { DatabaseSync } = require('node:sqlite');

  const dbFile = process.env.SQLITE_FILE
    || path.resolve(__dirname, '..', '..', 'data', 'conectadoa.db');
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });

  const db = new DatabaseSync(dbFile);
  db.exec('PRAGMA foreign_keys = ON;');

  const temTabela = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='usuario'")
    .get();
  if (!temTabela) {
    const schemaPath = path.resolve(__dirname, '..', '..', '..', 'database', 'schema.sqlite.sql');
    db.exec(fs.readFileSync(schemaPath, 'utf8'));
  }

  function traduzir(sql) {
    return sql.replace(/CURDATE\(\)/gi, "date('now','localtime')");
  }
  function normalizar(params) {
    return (params || []).map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p));
  }
  const ehLeitura = (sql) => /^\s*(SELECT|PRAGMA|WITH)/i.test(sql);

  function exec(sql, params) {
    const tsql = traduzir(sql);
    const stmt = db.prepare(tsql);
    const args = normalizar(params);
    if (ehLeitura(tsql)) {
      return stmt.all(...args);
    }
    const r = stmt.run(...args);
    return { insertId: Number(r.lastInsertRowid), affectedRows: r.changes };
  }

  async function query(sql, params = []) {
    return exec(sql, params);
  }

  const pool = {
    async getConnection() {
      return {
        async execute(sql, params = []) { return [exec(sql, params)]; },
        async beginTransaction() { db.exec('BEGIN'); },
        async commit() { db.exec('COMMIT'); },
        async rollback() { try { db.exec('ROLLBACK'); } catch (_e) { /* noop */ } },
        release() { /* conexao unica */ },
      };
    },
    async end() { db.close(); },
  };

  async function testConnection() {
    db.prepare('SELECT 1').get();
  }

  return { pool, query, testConnection, cliente: 'sqlite', arquivo: dbFile };
}
