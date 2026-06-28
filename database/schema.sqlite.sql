-- Schema equivalente ao schema.sql, adaptado para SQLite (modo embutido).
-- Usado automaticamente quando DB_CLIENT=sqlite.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS usuario (
  id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  perfil TEXT NOT NULL DEFAULT 'voluntario' CHECK (perfil IN ('coordenador', 'voluntario')),
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS doador (
  id_doador INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cpf TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  telefone TEXT,
  data_cadastro TEXT NOT NULL,
  ativo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS categoria (
  id_categoria INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL UNIQUE,
  descricao TEXT,
  ativa INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS item (
  id_item INTEGER PRIMARY KEY AUTOINCREMENT,
  id_categoria INTEGER NOT NULL,
  nome TEXT NOT NULL,
  quantidade INTEGER NOT NULL DEFAULT 0,
  prioridade TEXT NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa', 'media', 'alta')),
  ativo INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (id_categoria) REFERENCES categoria (id_categoria)
);

CREATE TABLE IF NOT EXISTS doacao (
  id_doacao INTEGER PRIMARY KEY AUTOINCREMENT,
  id_doador INTEGER NOT NULL,
  data_doacao TEXT NOT NULL,
  descricao TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'entregue', 'cancelada')),
  data_entrega TEXT,
  data_criacao TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (id_doador) REFERENCES doador (id_doador)
);

CREATE TABLE IF NOT EXISTS doacao_item (
  id_doacao INTEGER NOT NULL,
  id_item INTEGER NOT NULL,
  quantidade INTEGER NOT NULL,
  data_adicao TEXT NOT NULL,
  PRIMARY KEY (id_doacao, id_item),
  FOREIGN KEY (id_doacao) REFERENCES doacao (id_doacao),
  FOREIGN KEY (id_item) REFERENCES item (id_item)
);

INSERT OR IGNORE INTO categoria (nome, descricao) VALUES
  ('Alimento', 'Itens alimentícios não perecíveis'),
  ('Roupa', 'Roupas, calçados e acessórios'),
  ('Higiene', 'Itens de higiene pessoal e limpeza'),
  ('Outros', 'Demais itens recebidos pela ONG');
