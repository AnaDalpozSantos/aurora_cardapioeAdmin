// =========================================================================
// MOTOR DA VITRINE PÚBLICA DO CLIENTE
// =========================================================================

const formatarMoeda = (valor) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor || 0);

const normalizarTexto = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const classeBadge = (label) => {
  const mapa = {
    'Mais Pedido': 'badge-mais-pedido',
    'Promoção': 'badge-promocao',
    'Novidade': 'badge-novidade',
    'Artesanal': 'badge-artesanal',
    'Vegetariano': 'badge-vegetariano',
    'Picante': 'badge-picante'
  };
  return mapa[label] || 'badge-artesanal';
};

const paraMinutos = (horaStr) => {
  const [h, m] = horaStr.split(':').map(Number);
  return h * 60 + m;
};

let estadoAtual = null;
let itemAtualModal = null;
let sectionObserver = null;

// ================= 1. HEADER E STATUS =================
function verificarAbertoAgora(horarios) {
  if (!horarios) return { aberto: true, texto: 'Aberto' };
  const agora = new Date();
  const diaHoje = agora.getDay();
  const diaOntem = (diaHoje + 6) % 7;
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();

  const horarioOntem = horarios[diaOntem];
  if (horarioOntem) {
    const abreOntem = paraMinutos(horarioOntem.abre);
    const fechaOntem = paraMinutos(horarioOntem.fecha);
    if (fechaOntem < abreOntem && minutosAgora < fechaOntem) {
      return { aberto: true, texto: `Aberto agora • até ${horarioOntem.fecha}` };
    }
  }

  const horarioHoje = horarios[diaHoje];
  if (!horarioHoje) {
    return { aberto: false, texto: 'Fechado hoje' };
  }

  const abre = paraMinutos(horarioHoje.abre);
  const fecha = paraMinutos(horarioHoje.fecha);
  const estaAberto =
    fecha > abre
      ? minutosAgora >= abre && minutosAgora < fecha
      : minutosAgora >= abre;

  return estaAberto
    ? { aberto: true, texto: `Aberto agora • até ${horarioHoje.fecha}` }
    : { aberto: false, texto: `Fechado • abre às ${horarioHoje.abre}` };
}

function atualizarHeader(loja) {
  const logoEl = document.getElementById('brand-logo');
  if (loja.logoUrl) {
    logoEl.innerHTML = `<img src="${loja.logoUrl}" alt="Logo ${loja.nome}" />`;
  } else {
    logoEl.textContent = loja.siglaLogo || loja.nome.slice(0, 2).toUpperCase();
  }

  document.title = `${loja.nome} — Cardápio Digital`;
  document.getElementById('store-name').textContent = loja.nome;
  document.getElementById('store-tagline').textContent = loja.tagline;
  document.getElementById('store-hours').textContent = loja.horarioResumo;
  document.getElementById('store-address').textContent = loja.enderecoTexto;

  document.getElementById('link-mapa').href = loja.enderecoMapaUrl;
  document.getElementById('link-instagram').href = loja.instagramUrl;
  document.getElementById('link-whatsapp').href =
    `https://wa.me/${loja.whatsappNumero}?text=${encodeURIComponent(loja.whatsappMensagem)}`;

  const status = verificarAbertoAgora(loja.horarios);
  const badge = document.getElementById('status-badge');
  badge.classList.remove('open', 'closed');
  badge.classList.add(status.aberto ? 'open' : 'closed');
  document.getElementById('status-text').textContent = status.texto;
}

// ================= 2. ABAS E LISTAGEM =================
const categoryTabsEl = document.getElementById('category-tabs');
const menuContainerEl = document.getElementById('menu-container');
const emptyStateEl = document.getElementById('empty-state');
const emptyTermEl = document.getElementById('empty-term');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');

function renderizarAbas(categorias) {
  categoryTabsEl.innerHTML = categorias
    .map(
      (cat, index) => `
        <button
          type="button"
          class="cat-tab ${index === 0 ? 'active' : ''}"
          data-target="${cat.id}"
        >
          ${cat.nome}
        </button>
      `
    )
    .join('');

  categoryTabsEl.querySelectorAll('.cat-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (searchInput.value.trim() !== '') {
        limparBusca();
      }
      selecionarAba(btn.dataset.target);
      const secao = document.getElementById(`cat-${btn.dataset.target}`);
      if (secao) secao.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

function selecionarAba(catId) {
  categoryTabsEl.querySelectorAll('.cat-tab').forEach((btn) => {
    const ativo = btn.dataset.target === catId;
    btn.classList.toggle('active', ativo);
    if (ativo) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  });
}

function criarCardHTML(item) {
  const badges = item.esgotado
    ? `<span class="badge badge-esgotado">Esgotado</span>`
    : (item.badges || [])
        .map((b) => `<span class="badge ${classeBadge(b)}">${b}</span>`)
        .join('');

  const temExtras = item.permiteAdicionais && estadoAtual.adicionais.length > 0;
  const dicaAcao = item.esgotado
    ? 'Indisponível'
    : temExtras
      ? 'Ver e simular extras →'
      : 'Ver detalhes →';

  return `
    <button
      type="button"
      class="item-card ${item.esgotado ? 'sold-out' : ''}"
      data-item-id="${item.id}"
      ${item.esgotado ? 'disabled aria-disabled="true"' : ''}
    >
      <div class="item-info">
        ${badges ? `<div class="badges-row">${badges}</div>` : ''}
        <h3 class="item-title">${item.nome}</h3>
        <p class="item-desc">${item.descricaoCurta}</p>
        <div class="item-bottom">
          <span class="item-price">${formatarMoeda(item.preco)}</span>
          <span class="item-cta-hint">${dicaAcao}</span>
        </div>
      </div>
      <div class="item-thumb">
        ${
          item.imagem
            ? `<img src="${item.imagem}" alt="${item.nome}" loading="lazy" onerror="this.style.display='none'" />`
            : ''
        }
      </div>
    </button>
  `;
}

function renderizarCardapio(termoBusca = '') {
  if (!estadoAtual) return;
  const termoNorm = normalizarTexto(termoBusca.trim());
  let totalEncontrados = 0;

  const html = estadoAtual.categorias
    .map((cat) => {
      const itensDaCategoria = estadoAtual.itens.filter((item) => {
        if (item.categoriaId !== cat.id) return false;
        if (!termoNorm) return true;

        const textoCompleto = normalizarTexto(
          [
            item.nome,
            item.descricaoCurta,
            ...(item.ingredientes || []),
            ...(item.badges || [])
          ].join(' ')
        );
        return textoCompleto.includes(termoNorm);
      });

      if (itensDaCategoria.length === 0) return '';
      totalEncontrados += itensDaCategoria.length;

      return `
        <section class="category-section" id="cat-${cat.id}" data-cat-id="${cat.id}">
          <div class="category-header">
            <h2>${cat.nome}</h2>
            <p>${cat.descricao || ''}</p>
          </div>
          <div class="items-grid">
            ${itensDaCategoria.map(criarCardHTML).join('')}
          </div>
        </section>
      `;
    })
    .join('');

  menuContainerEl.innerHTML = html;

  const semResultados = totalEncontrados === 0;
  emptyStateEl.hidden = !semResultados;
  if (semResultados) emptyTermEl.textContent = termoBusca.trim();

  menuContainerEl.querySelectorAll('.item-card:not(.sold-out)').forEach((card) => {
    card.addEventListener('click', () => abrirModal(card.dataset.itemId));
  });

  observarSecoesAtivas();
}

function limparBusca() {
  searchInput.value = '';
  clearSearchBtn.hidden = true;
  renderizarCardapio('');
}

searchInput.addEventListener('input', (e) => {
  const valor = e.target.value;
  clearSearchBtn.hidden = valor.trim() === '';
  renderizarCardapio(valor);
});

clearSearchBtn.addEventListener('click', limparBusca);
document.getElementById('btn-reset-search').addEventListener('click', limparBusca);

function observarSecoesAtivas() {
  if (sectionObserver) sectionObserver.disconnect();
  const secoes = document.querySelectorAll('.category-section');
  if (secoes.length === 0) return;

  sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) selecionarAba(entry.target.dataset.catId);
      });
    },
    { rootMargin: '-140px 0px -65% 0px', threshold: 0 }
  );

  secoes.forEach((sec) => sectionObserver.observe(sec));
}

// ================= 3. MODAL E SIMULADOR DE ADICIONAIS =================
const modalEl = document.getElementById('item-modal');
const modalCloseBtn = document.getElementById('modal-close');
const modalImg = document.getElementById('modal-img');
const modalBadges = document.getElementById('modal-badges');
const modalTitle = document.getElementById('modal-title');
const modalBasePrice = document.getElementById('modal-base-price');
const modalDesc = document.getElementById('modal-desc');
const modalIngredients = document.getElementById('modal-ingredients');
const modalExtrasSection = document.getElementById('modal-extras-section');
const modalExtras = document.getElementById('modal-extras');
const modalTotalLabel = document.getElementById('modal-total-label');
const modalTotalPrice = document.getElementById('modal-total-price');

function atualizarTotalSimulado() {
  if (!itemAtualModal) return;
  const marcados = modalExtras.querySelectorAll('input[type="checkbox"]:checked');
  let somaExtras = 0;

  marcados.forEach((checkbox) => {
    somaExtras += Number(checkbox.dataset.preco);
  });

  modalTotalPrice.textContent = formatarMoeda(itemAtualModal.preco + somaExtras);
  modalTotalLabel.textContent =
    marcados.length === 0
      ? 'Valor do item (sem adicionais)'
      : `Valor com ${marcados.length} adicional(is) selecionado(s)`;
}

function abrirModal(itemId) {
  const item = estadoAtual.itens.find((i) => i.id === itemId);
  if (!item || item.esgotado) return;

  itemAtualModal = item;

  if (item.imagem) {
    modalImg.style.display = 'block';
    modalImg.src = item.imagem;
    modalImg.alt = item.nome;
    modalImg.onerror = () => (modalImg.style.display = 'none');
  } else {
    modalImg.style.display = 'none';
  }

  modalBadges.innerHTML = (item.badges || [])
    .map((b) => `<span class="badge ${classeBadge(b)}">${b}</span>`)
    .join('');

  modalTitle.textContent = item.nome;
  modalBasePrice.textContent = formatarMoeda(item.preco);
  modalDesc.textContent = item.descricaoCurta;

  modalIngredients.innerHTML = (item.ingredientes || [])
    .map((ing) => `<li>${ing}</li>`)
    .join('');

  const extrasDisponiveis = item.permiteAdicionais ? estadoAtual.adicionais : [];

  if (extrasDisponiveis.length > 0) {
    modalExtrasSection.hidden = false;
    modalExtras.innerHTML = extrasDisponiveis
      .map(
        (extra) => `
          <label class="extra-option">
            <span class="extra-left">
              <input type="checkbox" value="${extra.id}" data-preco="${extra.preco}" />
              <span>${extra.nome}</span>
            </span>
            <span class="extra-price">
              ${extra.preco > 0 ? `+ ${formatarMoeda(extra.preco)}` : 'Grátis'}
            </span>
          </label>
        `
      )
      .join('');

    modalExtras.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      input.addEventListener('change', atualizarTotalSimulado);
    });
  } else {
    modalExtrasSection.hidden = true;
    modalExtras.innerHTML = '';
  }

  atualizarTotalSimulado();
  modalEl.classList.add('open');
  modalEl.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
}

function fecharModal() {
  modalEl.classList.remove('open');
  modalEl.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  itemAtualModal = null;
}

modalCloseBtn.addEventListener('click', fecharModal);
modalEl.addEventListener('click', (e) => {
  if (e.target === modalEl) fecharModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalEl.classList.contains('open')) fecharModal();
});

// ================= 4. INICIALIZAÇÃO EM TEMPO REAL =================
StorageService.observarCardapio((dados) => {
  estadoAtual = dados;
  atualizarHeader(dados.loja);
  renderizarAbas(dados.categorias);
  renderizarCardapio(searchInput.value);
});