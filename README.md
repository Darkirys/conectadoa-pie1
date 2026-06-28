# ConectaDoa

Sistema de gestão de doações para ONGs, desenvolvido como proposta acadêmica do Projeto Integrador Extensionista I (PIE I) e implementado para o PIE II.

## Descrição da ONG

A ConectaDoa é uma organização de referência voltada à conexão entre doadores e comunidades em situação de vulnerabilidade. O sistema apoia coordenadores e voluntários no cadastro de doadores, registro de doações, acompanhamento de status e geração de relatórios mensais.

## Objetivo do sistema

Centralizar informações que hoje poderiam estar dispersas em planilhas, reduzindo retrabalho, risco de perda de dados e tempo gasto na consolidação manual de relatórios.

## Estrutura do repositório

```text
docs/       Documentação do PIE I, relatório final e Documento de Visão
backend/    API REST (Node.js + Express) + servidor do frontend
frontend/   Interface web (HTML/CSS/JavaScript puro)
database/   Schemas SQL (MySQL e SQLite)
scripts/    Instalador automatico do MySQL (Windows)
```

## Stack implementada

- Frontend: HTML/CSS/JavaScript puro (SPA sem build), servido pelo Express
- Backend: Node.js + Express (API REST)
- Banco de dados: MySQL ou MariaDB
- Autenticação: JWT com senhas protegidas por bcrypt
- Deploy: Vercel/Netlify para frontend e Render/Railway para backend

## Passo 1 — Instalar o MySQL

Você precisa do servidor MySQL instalado e rodando. Escolha uma opção:

**Opção A (automática, Windows):** dê duplo-clique em `scripts\install-mysql-executar-esse.bat`
e aceite o pedido de administrador. Ele instala o MySQL como serviço
(usuário `root`, senha vazia — já é o padrão do `.env`).

**Opção B (manual):** baixe o
[MySQL Community Server](https://dev.mysql.com/downloads/installer/), instale e
deixe o serviço ligado.

## Passo 2 — Rodar a aplicação

```bash
cd backend
npm install                  # instala o driver mysql2 e demais dependencias
copy .env.example .env       # ajuste DB_USER, DB_PASSWORD, JWT_SECRET (mantenha DB_CLIENT=mysql)
npm run setup                # cria o banco + tabelas e popula dados de exemplo
npm start                    # sobe a API + frontend em http://localhost:3000
```

> `npm run setup` cria o banco automaticamente via Node (não precisa rodar
> `mysql -u root -p < schema.sql`). Para separar: `npm run db:init` e `npm run seed`.

Acesse `http://localhost:3000`:

- Coordenador: `admin@conectadoa.org` / `admin123`
- Voluntário: `voluntario@conectadoa.org` / `voluntario123`

### Não quer instalar o MySQL?

Defina `DB_CLIENT=sqlite` no `backend/.env`. O banco roda embutido (SQLite do
Node 22), sem instalar nada: `npm install`, `npm run seed`, `npm start`.

## Documentação

O relatório final do PIE I está em `docs/Relatorio_Final_PIE1_ConectaDoa.docx` e a versão PDF em `docs/Relatorio_Final_PIE1_ConectaDoa.pdf`. Detalhes de cada camada estão em `backend/README.md` e `frontend/README.md`.
