/* ConectaDoa — SPA (roteamento por hash + views) */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const conteudo = $('#conteudo');
  const elLogin = $('#tela-login');
  const elApp = $('#app');

  /* ---------- Utilidades ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmtData(d) {
    if (!d) return '—';
    const s = String(d).slice(0, 10).split('-');
    return s.length === 3 ? `${s[2]}/${s[1]}/${s[0]}` : d;
  }
  function fmtCpf(c) {
    const s = String(c || '').replace(/\D/g, '');
    return s.length === 11 ? s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : c;
  }
  function fmtTel(t) {
    const s = String(t || '').replace(/\D/g, '');
    if (s.length === 11) return s.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    if (s.length === 10) return s.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    return t || '—';
  }
  function mesAtual() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  let toastTimer;
  function toast(msg, tipo = 'ok') {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'toast ' + tipo;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('oculto'), 3000);
  }
  function ehCoordenador() {
    const u = API.getUsuario();
    return u && u.perfil === 'coordenador';
  }

  /* ---------- Autenticação ---------- */
  function mostrarApp() {
    elLogin.classList.add('oculto');
    elApp.classList.remove('oculto');
    const u = API.getUsuario();
    $('#usuario-info').innerHTML =
      `<strong>${esc(u.nome)}</strong><span class="perfil">${esc(u.perfil)}</span>`;
    // Esconde itens só de coordenador
    document.querySelectorAll('[data-coordenador]').forEach((a) => {
      a.style.display = ehCoordenador() ? '' : 'none';
    });
  }
  function mostrarLogin() {
    elApp.classList.add('oculto');
    elLogin.classList.remove('oculto');
  }

  $('#form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('#login-erro');
    erro.classList.add('oculto');
    try {
      const r = await API.login($('#login-email').value, $('#login-senha').value);
      API.setSessao(r.token, r.usuario);
      mostrarApp();
      window.location.hash = '#/dashboard';
      navegar();
    } catch (err) {
      erro.textContent = err.message;
      erro.classList.remove('oculto');
    }
  });

  $('#btn-sair').addEventListener('click', () => {
    API.limparSessao();
    window.location.hash = '#/login';
    mostrarLogin();
  });

  $('#btn-menu').addEventListener('click', () => $('.sidebar').classList.toggle('aberta'));

  /* ============================================================
     VIEW: Dashboard / Painel
     ============================================================ */
  async function viewDashboard() {
    setTitulo('Painel');
    conteudo.innerHTML = '<div class="vazio">Carregando…</div>';
    const u = API.getUsuario();
    let resumo = { pendente: 0, entregue: 0, cancelada: 0, total: 0 };
    let totalDoadores = 0;
    try {
      const dc = await API.doacoes.listar({ limite: 5 });
      resumo = dc.resumo;
      const dd = await API.doadores.listar({ limite: 1 });
      totalDoadores = dd.total;

      conteudo.innerHTML = `
        <div class="card" style="margin-bottom:20px">
          <h2 style="margin:0 0 4px">Olá, ${esc(u.nome.split(' ')[0])} 👋</h2>
          <p style="color:var(--texto-suave);margin:0">Resumo geral das doações da ONG.</p>
        </div>
        <div class="grid-kpi">
          ${kpi(resumo.total, 'Doações no total')}
          ${kpi(resumo.pendente, 'Pendentes')}
          ${kpi(resumo.entregue, 'Entregues')}
          ${kpi(totalDoadores, 'Doadores ativos')}
        </div>
        <div class="secao-topo"><h2>Últimas doações</h2>
          <a href="#/doacoes" class="btn btn-secundario btn-sm">Ver todas</a></div>
        <div class="tabela-wrap"><table>
          <thead><tr><th>Doador</th><th>Data</th><th>Descrição</th><th>Status</th></tr></thead>
          <tbody>${dc.dados.map((d) => `
            <tr><td>${esc(d.doador_nome)}</td><td>${fmtData(d.data_doacao)}</td>
            <td>${esc(d.descricao)}</td><td>${badge(d.status)}</td></tr>`).join('')
            || `<tr><td colspan="4" class="vazio">Sem doações ainda.</td></tr>`}
          </tbody></table></div>`;
    } catch (e) { erroView(e); }
  }
  const kpi = (v, r) => `<div class="kpi"><div class="valor">${v}</div><div class="rotulo">${r}</div></div>`;
  const badge = (s) => `<span class="badge ${s}">${s}</span>`;

  /* ============================================================
     VIEW: WF02 - Listagem de Doadores
     ============================================================ */
  let doadoresEstado = { busca: '', pagina: 1 };
  async function viewDoadores() {
    setTitulo('Doadores');
    const coord = ehCoordenador();
    conteudo.innerHTML = `
      <div class="secao-topo">
        <h2>Doadores</h2>
        ${coord ? '<button id="novo-doador" class="btn btn-primary">+ Novo doador</button>' : ''}
      </div>
      <div class="toolbar">
        <div class="campo" style="flex:1;min-width:220px">
          <label for="busca-doador">Buscar</label>
          <input id="busca-doador" placeholder="Nome, CPF ou e-mail…" value="${esc(doadoresEstado.busca)}" />
        </div>
      </div>
      <div id="lista-doadores"></div>`;

    if (coord) $('#novo-doador').addEventListener('click', () => modalDoador());
    let t;
    $('#busca-doador').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { doadoresEstado.busca = e.target.value; doadoresEstado.pagina = 1; carregarDoadores(); }, 300);
    });
    carregarDoadores();
  }

  async function carregarDoadores() {
    const alvo = $('#lista-doadores');
    if (!alvo) return;
    alvo.innerHTML = '<div class="vazio">Carregando…</div>';
    try {
      const r = await API.doadores.listar({ busca: doadoresEstado.busca, pagina: doadoresEstado.pagina, limite: 8 });
      const coord = ehCoordenador();
      if (!r.dados.length) {
        alvo.innerHTML = `<div class="card vazio">Nenhum doador encontrado.${doadoresEstado.busca ? ' <a href="#" id="limpar-b">Limpar busca</a>' : ''}</div>`;
        const lb = $('#limpar-b'); if (lb) lb.addEventListener('click', (e) => { e.preventDefault(); doadoresEstado.busca = ''; $('#busca-doador').value = ''; carregarDoadores(); });
        return;
      }
      alvo.innerHTML = `
        <div class="tabela-wrap"><table>
          <thead><tr><th>Nome</th><th>CPF</th><th>E-mail</th><th>Telefone</th><th>Cadastro</th>${coord ? '<th></th>' : ''}</tr></thead>
          <tbody>${r.dados.map((d) => `
            <tr>
              <td>${esc(d.nome)}</td><td>${fmtCpf(d.cpf)}</td><td>${esc(d.email)}</td>
              <td>${fmtTel(d.telefone)}</td><td>${fmtData(d.data_cadastro)}</td>
              ${coord ? `<td><button class="btn btn-secundario btn-sm" data-edit="${d.id_doador}">Editar</button></td>` : ''}
            </tr>`).join('')}
          </tbody></table></div>
        ${paginacao(r, (p) => { doadoresEstado.pagina = p; carregarDoadores(); })}`;
      ligarPaginacao(alvo);
      if (coord) alvo.querySelectorAll('[data-edit]').forEach((b) =>
        b.addEventListener('click', () => modalDoador(Number(b.dataset.edit))));
    } catch (e) { erroView(e, alvo); }
  }

  async function modalDoador(id) {
    let d = { nome: '', cpf: '', email: '', telefone: '' };
    if (id) { try { d = await API.doadores.obter(id); } catch (e) { return toast(e.message, 'erro'); } }
    abrirModal(`${id ? 'Editar' : 'Novo'} doador`, `
      <form id="form-doador">
        <div class="form-grid">
          <label class="full">Nome completo <input name="nome" required value="${esc(d.nome)}" /></label>
          <label>CPF <input name="cpf" required value="${esc(fmtCpf(d.cpf))}" placeholder="000.000.000-00" /></label>
          <label>Telefone <input name="telefone" value="${esc(d.telefone || '')}" placeholder="(11) 99999-0000" /></label>
          <label class="full">E-mail <input name="email" type="email" required value="${esc(d.email)}" /></label>
        </div>
        <div id="erro-doador" class="alerta erro oculto" style="margin-top:14px"></div>
        <div class="form-acoes">
          <button type="button" class="btn btn-ghost" data-fechar>Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar</button>
        </div>
      </form>`);
    $('#form-doador').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const payload = {
        nome: f.nome.value, cpf: f.cpf.value, email: f.email.value, telefone: f.telefone.value,
      };
      try {
        if (id) await API.doadores.atualizar(id, payload);
        else await API.doadores.criar(payload);
        fecharModal();
        toast('Doador salvo com sucesso.');
        carregarDoadores();
      } catch (err) {
        const el = $('#erro-doador'); el.textContent = err.message; el.classList.remove('oculto');
      }
    });
  }

  /* ============================================================
     VIEW: WF03 - Cadastro de Doação
     ============================================================ */
  async function viewNovaDoacao() {
    setTitulo('Registrar doação');
    conteudo.innerHTML = '<div class="vazio">Carregando…</div>';
    try {
      const [doad, itens] = await Promise.all([
        API.doadores.listar({ limite: 100 }),
        API.itens.listar(),
      ]);
      const opcoesDoador = doad.dados.map((d) => `<option value="${d.id_doador}">${esc(d.nome)} — ${fmtCpf(d.cpf)}</option>`).join('');
      const opcoesItem = itens.dados.map((i) => `<option value="${i.id_item}">${esc(i.categoria_nome)} · ${esc(i.nome)}</option>`).join('');

      conteudo.innerHTML = `
        <div class="card" style="max-width:760px">
          <h2 style="margin-top:0">Registrar nova doação</h2>
          <form id="form-doacao">
            <div class="form-grid">
              <label>Doador <select name="id_doador" required><option value="">Selecione…</option>${opcoesDoador}</select></label>
              <label>Data da doação <input type="date" name="data_doacao" required value="${new Date().toISOString().slice(0, 10)}" /></label>
              <label class="full">Descrição <textarea name="descricao" required rows="2" placeholder="Ex.: Doação de cestas básicas"></textarea></label>
            </div>
            <h3 style="margin:18px 0 10px">Itens da doação</h3>
            <div id="itens-doacao"></div>
            <button type="button" id="add-item" class="btn btn-secundario btn-sm">+ Adicionar item</button>
            <div id="erro-doacao" class="alerta erro oculto" style="margin-top:14px"></div>
            <div class="form-acoes">
              <button type="reset" class="btn btn-ghost">Limpar</button>
              <button type="submit" class="btn btn-primary">Salvar doação</button>
            </div>
          </form>
        </div>`;

      const wrap = $('#itens-doacao');
      const linha = () => {
        const div = document.createElement('div');
        div.className = 'linha-item';
        div.innerHTML = `
          <label class="campo">Item <select class="sel-item" required><option value="">Selecione…</option>${opcoesItem}</select></label>
          <label class="campo">Qtde <input type="number" class="qtd-item" min="1" value="1" required /></label>
          <button type="button" class="btn btn-ghost btn-sm rem-item" title="Remover">✕</button>`;
        div.querySelector('.rem-item').addEventListener('click', () => div.remove());
        wrap.appendChild(div);
      };
      linha();
      $('#add-item').addEventListener('click', linha);

      $('#form-doacao').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        const itensSel = Array.from(wrap.querySelectorAll('.linha-item')).map((l) => ({
          id_item: Number(l.querySelector('.sel-item').value),
          quantidade: Number(l.querySelector('.qtd-item').value),
        })).filter((i) => i.id_item && i.quantidade > 0);

        if (!itensSel.length) {
          const el = $('#erro-doacao'); el.textContent = 'Adicione ao menos um item válido.'; el.classList.remove('oculto'); return;
        }
        try {
          await API.doacoes.criar({
            id_doador: Number(f.id_doador.value),
            data_doacao: f.data_doacao.value,
            descricao: f.descricao.value,
            itens: itensSel,
          });
          toast('Doação registrada com sucesso.');
          window.location.hash = '#/doacoes';
        } catch (err) {
          const el = $('#erro-doacao'); el.textContent = err.message; el.classList.remove('oculto');
        }
      });
    } catch (e) { erroView(e); }
  }

  /* ============================================================
     VIEW: WF04 - Listagem de Doações
     ============================================================ */
  let doacoesEstado = { de: '', ate: '', status: '', categoria: '', pagina: 1 };
  async function viewDoacoes() {
    setTitulo('Doações');
    let cats = [];
    try { cats = (await API.categorias.listar()).dados; } catch (_e) {}
    const opcoesCat = cats.map((c) => `<option value="${c.id_categoria}">${esc(c.nome)}</option>`).join('');
    conteudo.innerHTML = `
      <div class="secao-topo"><h2>Doações</h2>
        <a href="#/doacoes/nova" class="btn btn-primary">+ Registrar doação</a></div>
      <div class="toolbar">
        <div class="campo"><label>De</label><input type="date" id="f-de" value="${doacoesEstado.de}"></div>
        <div class="campo"><label>Até</label><input type="date" id="f-ate" value="${doacoesEstado.ate}"></div>
        <div class="campo"><label>Status</label><select id="f-status">
          <option value="">Todos</option><option value="pendente">Pendente</option>
          <option value="entregue">Entregue</option><option value="cancelada">Cancelada</option></select></div>
        <div class="campo"><label>Categoria</label><select id="f-cat"><option value="">Todas</option>${opcoesCat}</select></div>
        <button id="f-aplicar" class="btn btn-secundario">Filtrar</button>
        <button id="f-limpar" class="btn btn-ghost">Limpar</button>
      </div>
      <div id="resumo-doacoes" class="grid-kpi"></div>
      <div id="lista-doacoes"></div>`;

    $('#f-status').value = doacoesEstado.status;
    $('#f-cat').value = doacoesEstado.categoria;
    $('#f-aplicar').addEventListener('click', () => {
      doacoesEstado = {
        de: $('#f-de').value, ate: $('#f-ate').value,
        status: $('#f-status').value, categoria: $('#f-cat').value, pagina: 1,
      };
      carregarDoacoes();
    });
    $('#f-limpar').addEventListener('click', () => {
      doacoesEstado = { de: '', ate: '', status: '', categoria: '', pagina: 1 };
      viewDoacoes();
    });
    carregarDoacoes();
  }

  async function carregarDoacoes() {
    const alvo = $('#lista-doacoes');
    if (!alvo) return;
    alvo.innerHTML = '<div class="vazio">Carregando…</div>';
    try {
      const r = await API.doacoes.listar({ ...doacoesEstado, limite: 8 });
      $('#resumo-doacoes').innerHTML =
        kpi(r.resumo.total, 'No filtro') + kpi(r.resumo.pendente, 'Pendentes') +
        kpi(r.resumo.entregue, 'Entregues') + kpi(r.resumo.cancelada, 'Canceladas');

      if (!r.dados.length) {
        alvo.innerHTML = '<div class="card vazio">Nenhuma doação encontrada para o filtro. <a href="#" id="lf">Limpar busca</a></div>';
        $('#lf').addEventListener('click', (e) => { e.preventDefault(); doacoesEstado = { de:'',ate:'',status:'',categoria:'',pagina:1 }; viewDoacoes(); });
        return;
      }
      alvo.innerHTML = `
        <div class="tabela-wrap"><table>
          <thead><tr><th>Doador</th><th>Data</th><th>Descrição</th><th>Itens</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>${r.dados.map((d) => `
            <tr>
              <td>${esc(d.doador_nome)}</td><td>${fmtData(d.data_doacao)}</td>
              <td>${esc(d.descricao)}</td><td>${d.qtd_itens}</td><td>${badge(d.status)}</td>
              <td>
                <select class="sel-status btn-sm" data-id="${d.id_doacao}">
                  <option value="">Status…</option>
                  <option value="pendente">Pendente</option>
                  <option value="entregue">Entregue</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </td>
            </tr>`).join('')}
          </tbody></table></div>
        ${paginacao(r, (p) => { doacoesEstado.pagina = p; carregarDoacoes(); })}`;
      ligarPaginacao(alvo);
      alvo.querySelectorAll('.sel-status').forEach((s) =>
        s.addEventListener('change', async () => {
          if (!s.value) return;
          try { await API.doacoes.status(Number(s.dataset.id), s.value); toast('Status atualizado.'); carregarDoacoes(); }
          catch (e) { toast(e.message, 'erro'); }
        }));
    } catch (e) { erroView(e, alvo); }
  }

  /* ============================================================
     VIEW: WF05 - Relatório Mensal (somente coordenador)
     ============================================================ */
  async function viewRelatorio() {
    if (!ehCoordenador()) { conteudo.innerHTML = '<div class="card vazio">Acesso restrito ao coordenador.</div>'; return; }
    setTitulo('Relatório mensal');
    conteudo.innerHTML = `
      <div class="secao-topo"><h2>Relatório mensal</h2>
        <div class="toolbar" style="margin:0">
          <div class="campo"><label>Mês</label><input type="month" id="rel-mes" value="${mesAtual()}"></div>
          <button id="rel-gerar" class="btn btn-secundario">Gerar</button>
          <button id="rel-csv" class="btn btn-primary">Exportar CSV</button>
        </div></div>
      <div id="rel-corpo"><div class="vazio">Carregando…</div></div>`;
    $('#rel-gerar').addEventListener('click', carregarRelatorio);
    $('#rel-csv').addEventListener('click', async () => {
      try { await API.relatorio.baixarCsv($('#rel-mes').value); toast('CSV exportado.'); }
      catch (e) { toast(e.message, 'erro'); }
    });
    carregarRelatorio();
  }

  async function carregarRelatorio() {
    const corpo = $('#rel-corpo');
    corpo.innerHTML = '<div class="vazio">Carregando…</div>';
    try {
      const r = await API.relatorio.mensal($('#rel-mes').value);
      const maxItens = Math.max(1, ...r.por_categoria.map((c) => c.itens));
      corpo.innerHTML = `
        <div class="grid-kpi">
          ${kpi(r.kpis.total_doacoes, 'Doações no mês')}
          ${kpi(r.kpis.entregues, 'Entregues')}
          ${kpi(r.kpis.pendentes, 'Pendentes')}
          ${kpi(r.kpis.canceladas, 'Canceladas')}
          ${kpi(r.kpis.doadores_ativos, 'Doadores ativos')}
        </div>
        <div class="card" style="margin-bottom:20px">
          <h3 style="margin-top:0">Itens por categoria — ${esc(r.mes)}</h3>
          ${r.por_categoria.map((c) => `
            <div class="barra-cat">
              <span class="nome">${esc(c.categoria)}</span>
              <div class="trilha"><div class="preenche" style="width:${Math.round((c.itens / maxItens) * 100)}%">${c.itens}</div></div>
            </div>`).join('')}
        </div>
        <div class="tabela-wrap"><table>
          <thead><tr><th>Categoria</th><th>Doações</th><th>Itens</th></tr></thead>
          <tbody>${r.por_categoria.map((c) => `<tr><td>${esc(c.categoria)}</td><td>${c.doacoes}</td><td>${c.itens}</td></tr>`).join('')}
          <tr style="font-weight:700"><td>Total</td>
            <td>${r.kpis.total_doacoes}</td>
            <td>${r.por_categoria.reduce((s, c) => s + c.itens, 0)}</td></tr>
          </tbody></table></div>`;
    } catch (e) { erroView(e, corpo); }
  }

  /* ---------- Componentes compartilhados ---------- */
  function paginacao(r, onIr) {
    if (r.paginas <= 1) return '';
    return `<div class="paginacao">
      <button class="btn btn-ghost btn-sm" data-pg="${r.pagina - 1}" ${r.pagina <= 1 ? 'disabled' : ''}>‹</button>
      <span>Página ${r.pagina} de ${r.paginas}</span>
      <button class="btn btn-ghost btn-sm" data-pg="${r.pagina + 1}" ${r.pagina >= r.paginas ? 'disabled' : ''}>›</button>
    </div>`;
  }
  let pagCallback = null;
  function ligarPaginacao(alvo) {
    alvo.querySelectorAll('[data-pg]').forEach((b) =>
      b.addEventListener('click', () => {
        const p = Number(b.dataset.pg);
        if (alvo.id === 'lista-doadores') { doadoresEstado.pagina = p; carregarDoadores(); }
        else if (alvo.id === 'lista-doacoes') { doacoesEstado.pagina = p; carregarDoacoes(); }
      }));
  }

  function abrirModal(titulo, html) {
    const fundo = document.createElement('div');
    fundo.className = 'modal-fundo';
    fundo.innerHTML = `<div class="modal"><h3>${esc(titulo)}</h3>${html}</div>`;
    document.body.appendChild(fundo);
    fundo.addEventListener('click', (e) => { if (e.target === fundo || e.target.hasAttribute('data-fechar')) fecharModal(); });
  }
  function fecharModal() { const m = $('.modal-fundo'); if (m) m.remove(); }

  function setTitulo(t) { $('#titulo-pagina').textContent = t; }
  function erroView(e, alvo = conteudo) { alvo.innerHTML = `<div class="card alerta erro">${esc(e.message)}</div>`; }

  /* ---------- Roteador ---------- */
  const rotas = {
    'dashboard': viewDashboard,
    'doadores': viewDoadores,
    'doacoes/nova': viewNovaDoacao,
    'doacoes': viewDoacoes,
    'relatorio': viewRelatorio,
  };

  function navegar() {
    if (!API.getToken()) { mostrarLogin(); return; }
    mostrarApp();
    const hash = (window.location.hash || '#/dashboard').replace(/^#\//, '');
    const rota = rotas[hash] ? hash : 'dashboard';
    document.querySelectorAll('.menu a').forEach((a) =>
      a.classList.toggle('ativo', a.dataset.rota === rota));
    $('.sidebar').classList.remove('aberta');
    rotas[rota]();
  }

  window.addEventListener('hashchange', navegar);
  window.addEventListener('DOMContentLoaded', navegar);
  // Caso DOMContentLoaded já tenha ocorrido:
  if (document.readyState !== 'loading') navegar();
})();
