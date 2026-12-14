// =============================================================================
// DEMONSTRAÇÃO da Etapa 3b — "cérebro" da ferramenta em JavaScript.
// Tradução da classe Estado e do laço principal de etapa3b_selecao_links.py.
// O painel (painel_3b_original.js) é o JavaScript ORIGINAL do script, sem mudança:
// ele conversa com window.tccAcao, que aqui é esta emulação em vez do Python.
// Nada é gravado: o estado fica só nesta aba (sessionStorage).
// =============================================================================
(() => {
  const RAIZ = new URL('../', document.currentScript.src).href;          // pasta demos/
  const LISTA = [   // veículos reais da pesquisa; capas salvas em demos/sites/ (HTML de quando foram baixadas)
    {id: '20776', nome_veiculo: 'SOU DE BALSA', cidade: 'Balsa Nova', site: RAIZ + 'sites/sou-de-balsa/index.html'},
    {id: '19391', nome_veiculo: 'PORTAL NBV', cidade: 'Boa Ventura de São Roque', site: RAIZ + 'sites/portal-nbv/index.html'},
    {id: '19929', nome_veiculo: 'BELTRÃO AGORA', cidade: 'Francisco Beltrão', site: RAIZ + 'sites/beltrao-agora/index.html'},
  ];
  const N_LINKS = 10, CONCLUIDOS = new Set(['completo', 'incompleto', 'pulado']), CHAVE = 'tcc_demo_3b';
  const agora = () => new Date().toLocaleString('pt-BR');
  const dominio = (u) => { try { return new URL(u).host; } catch (e) { return ''; } };

  let st = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
  if (!st) {
    st = {idx: 0, links: [], aguardando: false, pendente: null, mensagem: '', painel: {min: false, esquerda: false},
          status: LISTA.map((v) => ({id: v.id, status: 'pendente', n_links: '0', motivo: ''}))};
    st.status[0].status = 'em andamento';
  }
  const salvar = () => sessionStorage.setItem(CHAVE, JSON.stringify(st));
  const veiculo = () => LISTA[st.idx];
  const ativos = (id) => st.links.filter((l) => l.id_veiculo === (id || veiculo().id) && l.situacao === 'ativo');

  function proximoPendente(depois) {
    for (let k = depois + 1; k < LISTA.length; k++) if (!CONCLUIDOS.has(st.status[k].status)) return k;
    for (let k = 0; k <= depois; k++) if (!CONCLUIDOS.has(st.status[k].status)) return k;
    return null;
  }
  function iniciar(k) {
    st.idx = k; st.aguardando = ativos().length >= N_LINKS;
    if (st.status[k].status === 'pendente') st.status[k].status = 'em andamento';
  }
  function reabrir(k) {
    for (const l of st.links) if (l.id_veiculo === LISTA[k].id && l.situacao === 'ativo') l.situacao = 'substituído';
    Object.assign(st.status[k], {status: 'em andamento', n_links: '0', motivo: ''});
    iniciar(k);
  }

  function paraPainel() {
    const v = veiculo(), at = ativos();
    return {
      id: v.id, nome: v.nome_veiculo, cidade: v.cidade, site: v.site,
      posicao: st.idx + 1, total: LISTA.length,
      concluidos: st.status.filter((s) => CONCLUIDOS.has(s.status)).length,
      links: at.map((l) => ({ordem: +l.ordem, url: l.url_materia, texto: l.texto_link})),
      n: N_LINKS, aguardando: st.aguardando, mensagem: st.mensagem, ocupado: st.pendente !== null,
      painel: st.painel,
      versao: `${st.idx}|${st.links.length}|${at.length}|${st.aguardando}|${st.pendente !== null}|${st.mensagem}`,
    };
  }

  function acao(d) {
    const a = d.acao;
    if (a === 'painel') { st.painel = {min: !!d.min, esquerda: !!d.esquerda}; return paraPainel(); }
    if (a === 'estado') return paraPainel();
    if (st.pendente !== null) { st.mensagem = 'Aguarde: a ação anterior ainda está sendo processada.'; return paraPainel(); }
    st.mensagem = '';
    const at = ativos();
    if (a === 'link' || a === 'pagina') {
      const url = (d.url || '').trim();
      if (!/^(https?|file):/.test(url)) st.mensagem = 'Endereço inválido; nada foi registrado.';
      else if (st.aguardando || at.length >= N_LINKS) st.mensagem = 'Já há 10 links. Confirme ou desfaça o último.';
      else if (at.some((l) => l.url_materia === url)) st.mensagem = 'Esse link já foi registrado para este veículo.';
      else {
        const v = veiculo();
        st.links.push({id_veiculo: v.id, ordem: String(at.length + 1), url_materia: url,
                       texto_link: (d.texto || '').replace(/\s+/g, ' ').trim().slice(0, 300),
                       dominio_externo: dominio(url) !== dominio(v.site) ? 'sim' : '', data_hora: agora(), situacao: 'ativo'});
        st.status[st.idx].n_links = String(at.length + 1);
        if (at.length + 1 >= N_LINKS) st.aguardando = true;
      }
    } else if (a === 'desfazer') {
      if (at.length) { at[at.length - 1].situacao = 'desfeito'; st.status[st.idx].n_links = String(at.length - 1); st.aguardando = false; }
      else st.mensagem = 'Não há link para desfazer.';
    } else if (a === 'confirmar') {
      if (at.length >= N_LINKS) st.pendente = ['concluir', 'completo', ''];
      else st.mensagem = 'Ainda não há 10 links.';
    } else if (a === 'concluir_menos') {
      if (at.length) st.pendente = ['concluir', 'incompleto', d.motivo || ''];
      else st.mensagem = "Nenhum link registrado. Use 'Pular veículo'.";
    } else if (a === 'pular') {
      const motivo = (d.motivo || '').trim();
      if (!motivo) st.mensagem = 'Informe o motivo para pular.'; else st.pendente = ['pular', motivo];
    } else if (a === 'anterior') st.pendente = ['anterior'];
    else if (a === 'capa') st.pendente = ['capa'];
    if (st.pendente) setTimeout(processar, 700);   // no original, o laço principal do Python faz isto
    return paraPainel();
  }

  // equivalente ao laço principal (main) do script: conclui, abre o próximo, etc.
  function processar() {
    const p = st.pendente; let seguinte;
    const concluir = (status, motivo) => {
      const at = ativos();
      if (status === 'pulado') at.forEach((l) => l.situacao = 'descartado (veículo pulado)');
      Object.assign(st.status[st.idx], {status, motivo, n_links: status === 'pulado' ? '0' : String(at.length)});
    };
    if (p[0] === 'concluir') { concluir(p[1], p[2]); seguinte = proximoPendente(st.idx); }
    else if (p[0] === 'pular') { concluir('pulado', p[1]); seguinte = proximoPendente(st.idx); }
    else if (p[0] === 'anterior') {
      const feitos = []; for (let k = st.idx - 1; k >= 0; k--) if (CONCLUIDOS.has(st.status[k].status)) feitos.push(k);
      if (feitos.length) { if (!ativos().length) st.status[st.idx].status = 'pendente'; reabrir(feitos[0]); seguinte = 'reaberto'; }
      else { st.mensagem = 'Não há veículo anterior concluído.'; seguinte = 'mesmo'; }
    } else seguinte = 'recarregar';
    st.pendente = null;
    if (seguinte === null) {                       // todos concluídos: no original, o navegador fecha
      salvar(); location.href = RAIZ + 'fim.html?ferramenta=selecao'; return;
    }
    if (typeof seguinte === 'number') iniciar(seguinte);
    salvar();
    if (seguinte !== 'mesmo') location.href = veiculo().site;
    else window.__tccAtualizar && window.__tccAtualizar();
  }

  window.tccAcao = async (d) => { const r = acao(d); salvar(); return r; };
})();
