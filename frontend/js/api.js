/* Camada de acesso à API REST do ConectaDoa. */
(function () {
  'use strict';

  const BASE = '/api';
  const TOKEN_KEY = 'conectadoa_token';
  const USER_KEY = 'conectadoa_user';

  function getToken() { return sessionStorage.getItem(TOKEN_KEY); }
  function setSessao(token, usuario) {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(usuario));
  }
  function getUsuario() {
    try { return JSON.parse(sessionStorage.getItem(USER_KEY)); } catch (_e) { return null; }
  }
  function limparSessao() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }

  async function req(metodo, caminho, corpo) {
    const headers = {};
    const token = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (corpo !== undefined) headers['Content-Type'] = 'application/json';

    const resp = await fetch(BASE + caminho, {
      method: metodo,
      headers,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });

    if (resp.status === 401 && !caminho.startsWith('/auth/login')) {
      limparSessao();
      window.location.hash = '#/login';
      throw new Error('Sessão expirada. Faça login novamente.');
    }

    const ct = resp.headers.get('content-type') || '';
    const dados = ct.includes('application/json') ? await resp.json() : await resp.text();
    if (!resp.ok) {
      throw new Error((dados && dados.erro) || 'Erro na requisição.');
    }
    return dados;
  }

  function qs(params) {
    const limpos = Object.entries(params || {}).filter(([, v]) => v !== '' && v != null);
    return limpos.length ? '?' + new URLSearchParams(limpos).toString() : '';
  }

  window.API = {
    getToken, getUsuario, setSessao, limparSessao,
    login: (email, senha) => req('POST', '/auth/login', { email, senha }),

    doadores: {
      listar: (p) => req('GET', '/doadores' + qs(p)),
      obter: (id) => req('GET', '/doadores/' + id),
      criar: (d) => req('POST', '/doadores', d),
      atualizar: (id, d) => req('PUT', '/doadores/' + id, d),
      inativar: (id) => req('DELETE', '/doadores/' + id),
    },
    doacoes: {
      listar: (p) => req('GET', '/doacoes' + qs(p)),
      obter: (id) => req('GET', '/doacoes/' + id),
      criar: (d) => req('POST', '/doacoes', d),
      status: (id, status) => req('PATCH', '/doacoes/' + id + '/status', { status }),
    },
    categorias: { listar: () => req('GET', '/categorias') },
    itens: { listar: () => req('GET', '/itens') },
    relatorio: {
      mensal: (mes) => req('GET', '/relatorios/mensal' + qs({ mes })),
      baixarCsv: async (mes) => {
        const resp = await fetch(BASE + '/relatorios/mensal/csv' + qs({ mes }), {
          headers: { Authorization: 'Bearer ' + getToken() },
        });
        if (!resp.ok) throw new Error('Falha ao exportar CSV.');
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `relatorio_${(mes || 'mes').replace('-', '_')}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      },
    },
  };
})();
