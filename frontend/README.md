# Frontend — ConectaDoa

Interface web em HTML, CSS e JavaScript puro (sem build), servida pelo próprio
backend Express em `http://localhost:3000`. SPA com roteamento por hash e
responsiva (RNF1).

## Telas implementadas

| Tela | Rota | Requisitos |
|------|------|------------|
| WF01 — Login | `#tela-login` | RF7, RNF3 |
| Painel (dashboard) | `#/dashboard` | resumo geral |
| WF02 — Doadores | `#/doadores` | RF1, RF3 |
| WF03 — Cadastro de doação | `#/doacoes/nova` | RF2 |
| WF04 — Listagem de doações | `#/doacoes` | RF4, RF9 |
| WF05 — Relatório mensal | `#/relatorio` | RF5, RF8 |

## Estrutura

```
index.html        Estrutura das telas (login + app)
css/styles.css    Estilos e layout responsivo
js/api.js         Cliente da API REST (fetch + JWT)
js/app.js         Roteador por hash e renderizacao das views
```

O token JWT é guardado em `sessionStorage`. Telas e ações de coordenador
(cadastro de doador, relatório) ficam ocultas para o perfil voluntário.

## Como abrir

Suba o backend (`npm start` na pasta `backend/`) e acesse
`http://localhost:3000`. Não há passo de build.
