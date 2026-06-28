# Backend — ConectaDoa API

API REST em Node.js + Express com MySQL/MariaDB, autenticação JWT e senhas em bcrypt.

## Requisitos

- Node.js 18+ (testado em 22)
- MySQL 8 ou MariaDB 10+ instalado e **em execução**
  - Windows: instale o [MySQL Community Server](https://dev.mysql.com/downloads/installer/)
    (ou o [MariaDB](https://mariadb.org/download/)) e deixe o serviço ligado.
  - O servidor MySQL é um programa separado do Node — precisa estar instalado e ativo.

## Configuração

1. Instale as dependências do projeto (inclui o driver `mysql2`):

   ```bash
   cd backend
   npm install
   ```

2. Copie o `.env` e ajuste as credenciais do seu MySQL
   (`DB_USER`, `DB_PASSWORD`, e mantenha `DB_CLIENT=mysql`):

   ```bash
   cp .env.example .env       # no Windows: copy .env.example .env
   ```

3. Crie o banco e as tabelas **automaticamente** (sem comando `mysql` manual):

   ```bash
   npm run db:init
   ```

4. Popule dados iniciais (usuários, categorias, itens, exemplos):

   ```bash
   npm run seed
   ```

   > Dica: `npm run setup` executa os passos 3 e 4 de uma vez.

5. Suba o servidor:

   ```bash
   npm start        # produção
   npm run dev      # com reload automático
   ```

A API e o frontend ficam em `http://localhost:3000`.

## Alternativa sem instalar MySQL (SQLite embutido)

Se preferir testar sem instalar o servidor MySQL, defina `DB_CLIENT=sqlite` no
`.env`. O banco é criado automaticamente em `backend/data/conectadoa.db` usando o
SQLite que já vem no Node 22 — basta `npm install`, `npm run seed` e `npm start`.

## Credenciais de demonstração

- Coordenador: `admin@conectadoa.org` / `admin123`
- Voluntário: `voluntario@conectadoa.org` / `voluntario123`

## Endpoints principais

| Método | Rota | Descrição | RF |
|--------|------|-----------|----|
| POST | `/api/auth/login` | Autenticar e obter token JWT | RF6/RF7 |
| GET | `/api/doadores` | Listar/buscar doadores (paginado) | RF1/RF3 |
| POST | `/api/doadores` | Cadastrar doador (coordenador) | RF1 |
| PUT | `/api/doadores/:id` | Editar doador (coordenador) | RF1 |
| GET | `/api/doacoes` | Listar/filtrar doações + resumo | RF3/RF4 |
| POST | `/api/doacoes` | Registrar doação com itens | RF2 |
| PATCH | `/api/doacoes/:id/status` | Atualizar status | RF9 |
| GET | `/api/categorias` e `/api/itens` | Categorias e itens | RF10 |
| GET | `/api/relatorios/mensal` | Relatório mensal (coordenador) | RF5 |
| GET | `/api/relatorios/mensal/csv` | Exportar CSV (coordenador) | RF8 |

## Arquitetura (RNF6)

```
src/
  config/db.js          Conexao com o banco (MySQL ou SQLite)
  middleware/           Autenticacao JWT e tratamento de erros
  controllers/          Regras de cada recurso
  routes/index.js       Mapa de rotas e permissoes por perfil
  server.js             Bootstrap do Express + arquivos estaticos
scripts/initDb.js       Cria banco e tabelas automaticamente
scripts/seed.js         Dados iniciais
```
