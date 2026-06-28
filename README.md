# ConectaDoa

Sistema de gestão de doações para ONGs, desenvolvido como proposta acadêmica do Projeto Integrador Extensionista I (PIE I).

## Descrição da ONG

A ConectaDoa é uma organização de referência voltada à conexão entre doadores e comunidades em situação de vulnerabilidade. O sistema proposto apoia coordenadores e voluntários no cadastro de doadores, registro de doações, acompanhamento de status e geração de relatórios mensais.

## Objetivo do sistema

Centralizar informações que hoje poderiam estar dispersas em planilhas, reduzindo retrabalho, risco de perda de dados e tempo gasto na consolidação manual de relatórios.

## Estrutura do repositório

```text
docs/       Documentação do PIE I, relatório final e Documento de Visão
backend/    API REST prevista para o PIE II
frontend/   Interface web prevista para o PIE II
database/   Schema SQL inicial e scripts de banco
```

## Stack prevista

- Frontend: React ou HTML/CSS/JavaScript
- Backend: Node.js + Express
- Banco de dados: MySQL ou MariaDB
- Autenticação: JWT com senhas protegidas por bcrypt
- Deploy: Vercel/Netlify para frontend e Render/Railway para backend

## Instalação local planejada

1. Clone o repositório.
2. Copie `.env.example` para `.env`.
3. Configure as variáveis de banco e autenticação.
4. Importe `database/schema.sql` no MySQL/MariaDB.
5. No PIE II, instale as dependências do backend e frontend quando os projetos forem implementados.

## Documentação

O relatório final do PIE I está em `docs/Relatorio_Final_PIE1_ConectaDoa.docx` e a versão PDF deve ser mantida em `docs/Relatorio_Final_PIE1_ConectaDoa.pdf`.
