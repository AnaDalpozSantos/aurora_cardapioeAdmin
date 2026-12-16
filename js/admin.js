// =========================================================================
// MOTOR DO PAINEL ADMINISTRATIVO (GESTÃO EM TEMPO REAL)
// =========================================================================

const formatarMoeda = (valor) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(valor) || 0);

let dadosLoja = null;
let acaoConfirmada = null;

// ================= NOTIFICAÇÃO RÁPIDA (TOAST) =================
const toastEl = document.getElementById('admin-toast');
let toastTimer = null;

function mostrarToast(mensagem) {
  toastEl.textContent = mensagem;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

// ================= COMPRESSOR AUTOMÁTICO DE FOTOS (CANVAS) =================
function comprimirImagemParaWebP(arquivo, larguraMax = 640, qualidade = 0.76) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = (evento) => {
      const img = new Image();
      img.onload = () => {
        const escala = Math.min(1, larguraMax / img.width);
        const larguraFinal = Math.round(img.width * escala);
        const alturaFinal = Math.round(img.height * escala);

        const canvas = document.createElement('canvas');
        canvas.width = larguraFinal;
        canvas.height = alturaFinal;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, larguraFinal, alturaFinal);

        // Exporta em WebP leve (com fallback para JPEG)
        let dataUrl = canvas.toDataURL('image/webp', qualidade);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', qualidade);
        }

        const tamanhoOriginalKB = Math.round(arquivo.size / 1024);
        const tamanhoFinalKB = Math.round((dataUrl.length * 3) / 4 / 1024);

        resolve({ dataUrl, tamanhoOriginalKB, tamanhoFinalKB });
      };
      img.onerror = () => reject(new Error('Não foi possível processar a imagem.'));
      img.src = evento.target.result;
    };
    leitor.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
    leitor.readAsDataURL(arquivo);
  });
}

// ================= 1. AUTENTICAÇÃO E RECUPERAÇÃO DE SENHA =================
const authScreen = document.getElementById('auth-screen');
const adminApp = document.getElementById('admin-app');
const loginForm = document.getElementById('login-form');
const recoveryForm = document.getElementById('recovery-form');
const authMessage = document.getElementById('auth-message');

if (SISTEMA_CONFIG.modo === 'demo') {
  document.getElementById('demo-credentials-box').hidden = false;
  document.getElementById('demo-email-hint').textContent = SISTEMA_CONFIG.demoLogin.email;
  document.getElementById('demo-pass-hint').textContent = SISTEMA_CONFIG.demoLogin.senha;
  document.getElementById('btn-reset-demo').hidden = false;

  document.getElementById('btn-fill-demo').addEventListener('click', () => {
    document.getElementById('login-email').value = SISTEMA_CONFIG.demoLogin.email;
    document.getElementById('login-password').value = SISTEMA_CONFIG.demoLogin.senha;
  });
}

document.getElementById('btn-open-recovery').addEventListener('click', () => {
  loginForm.hidden = true;
  recoveryForm.hidden = false;
  authMessage.textContent = '';
  authMessage.classList.remove('success');
});

document.getElementById('btn-back-login').addEventListener('click', () => {
  recoveryForm.hidden = true;
  loginForm.hidden = false;
  authMessage.textContent = '';
  authMessage.classList.remove('success');
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authMessage.textContent = '';
  authMessage.classList.remove('success');

  const email = document.getElementById('login-email').value;
  const senha = document.getElementById('login-password').value;

  try {
    await StorageService.entrar(email, senha);
    loginForm.reset();
  } catch (erro) {
    authMessage.textContent = erro.message || 'Erro ao fazer login.';
  }
});

recoveryForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authMessage.textContent = '';
  const email = document.getElementById('recovery-email').value;

  try {
    const resposta = await StorageService.recuperarSenha(email);
    authMessage.classList.add('success');
    authMessage.textContent = resposta;
  } catch (erro) {
    authMessage.classList.remove('success');
    authMessage.textContent = erro.message;
  }
});

document.getElementById('btn-logout').addEventListener('click', async () => {
  await StorageService.sair();
  if (SISTEMA_CONFIG.modo === 'demo') {
    authScreen.hidden = false;
    adminApp.hidden = true;
  }
});

// ================= 2. NAVEGAÇÃO ENTRE ABAS DO PAINEL =================
document.querySelectorAll('.admin-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.hidden = true;
      p.classList.remove('active');
    });

    tab.classList.add('active');
    const panel = document.getElementById(`panel-${tab.dataset.tab}`);
    panel.hidden = false;
    panel.classList.add('active');
  });
});

// ================= 3. RENDERIZAÇÃO DA LISTA DE ITENS =================
const adminSearch = document.getElementById('admin-search');
const adminFilterCat = document.getElementById('admin-filter-cat');
const adminItemsList = document.getElementById('admin-items-list');

function preencherSelectsCategorias() {
  const opcoes = dadosLoja.categorias
    .map((c) => `<option value="${c.id}">${c.nome}</option>`)
    .join('');

  adminFilterCat.innerHTML = `<option value="all">Todas as categorias</option>${opcoes}`;
  document.getElementById('item-categoria').innerHTML = opcoes;
}

function obterNomeCategoria(catId) {
  const cat = dadosLoja.categorias.find((c) => c.id === catId);
  return cat ? cat.nome : 'Geral';
}

function renderizarListaItens() {
  if (!dadosLoja) return;
  const termo = adminSearch.value.trim().toLowerCase();
  const catFiltro = adminFilterCat.value;

  document.getElementById('count-itens').textContent = dadosLoja.itens.length;

  const filtrados = dadosLoja.itens.filter((item) => {
    const bateCat = catFiltro === 'all' || item.categoriaId === catFiltro;
    const bateNome =
      !termo ||
      item.nome.toLowerCase().includes(termo) ||
      item.descricaoCurta.toLowerCase().includes(termo);
    return bateCat && bateNome;
  });

  if (filtrados.length === 0) {
    adminItemsList.innerHTML = `
      <div class="store-form-card" style="text-align:center;">
        <p style="color:var(--muted);">Nenhum item encontrado com os filtros atuais.</p>
      </div>
    `;
    return;
  }

  adminItemsList.innerHTML = filtrados
    .map(
      (item) => `
      <article class="admin-item-row ${item.esgotado ? 'is-paused' : ''}">
        <div class="admin-item-left">
          <img
            class="admin-item-thumb"
            src="${item.imagem || ''}"
            alt="${item.nome}"
            onerror="this.style.visibility='hidden'"
          />
          <div class="admin-item-meta">
            <span class="admin-cat-tag">${obterNomeCategoria(item.categoriaId)}</span>
            <h3>${item.nome}</h3>
            <p>${item.descricaoCurta}</p>
            <strong class="admin-item-price">${formatarMoeda(item.preco)}</strong>
          </div>
        </div>

        <div class="admin-item-controls">
          <button
            type="button"
            class="stock-toggle ${item.esgotado ? 'soldout' : 'available'}"
            data-action="toggle-stock"
            data-id="${item.id}"
            title="Clique para alternar disponibilidade"
          >
            ${item.esgotado ? '● Esgotado' : '● Disponível'}
          </button>

          <button
            type="button"
            class="btn btn-outline btn-sm"
            data-action="edit"
            data-id="${item.id}"
          >
            Editar
          </button>

          <button
            type="button"
            class="btn btn-icon-danger btn-sm"
            data-action="delete"
            data-id="${item.id}"
          >
            Excluir
          </button>
        </div>
      </article>
    `
    )
    .join('');
}

adminSearch.addEventListener('input', renderizarListaItens);
adminFilterCat.addEventListener('change', renderizarListaItens);

adminItemsList.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id } = btn.dataset;
  const item = dadosLoja.itens.find((i) => i.id === id);
  if (!item) return;

  if (action === 'toggle-stock') {
    item.esgotado = !item.esgotado;
    await StorageService.salvarCardapio(dadosLoja);
    mostrarToast(
      item.esgotado
        ? `"${item.nome}" marcado como Esgotado.`
        : `"${item.nome}" disponível novamente!`
    );
  } else if (action === 'edit') {
    abrirEditorItem(item);
  } else if (action === 'delete') {
    abrirConfirmacao(
      `Deseja realmente excluir "${item.nome}" do cardápio? Essa ação não pode ser desfeita.`,
      async () => {
        dadosLoja.itens = dadosLoja.itens.filter((i) => i.id !== id);
        await StorageService.salvarCardapio(dadosLoja);
        mostrarToast('Item excluído com sucesso.');
      }
    );
  }
});

// ================= 4. MODAL EDITOR + PRÉ-VISUALIZAÇÃO EM TEMPO REAL =================
const editorModal = document.getElementById('item-editor-modal');
const editorForm = document.getElementById('item-editor-form');
const inputItemId = document.getElementById('item-id');
const inputItemNome = document.getElementById('item-nome');
const inputItemCat = document.getElementById('item-categoria');
const inputItemPreco = document.getElementById('item-preco');
const inputItemDesc = document.getElementById('item-desc');
const inputItemIng = document.getElementById('item-ingredientes');
const inputFotoFile = document.getElementById('item-foto-file');
const inputFotoUrl = document.getElementById('item-foto-url');
const photoInfoEl = document.getElementById('photo-compression-info');
const inputPermiteExtras = document.getElementById('item-permite-extras');
const inputEsgotado = document.getElementById('item-esgotado');

function atualizarLivePreview() {
  const nome = inputItemNome.value.trim() || 'Nome do Lanche';
  const desc = inputItemDesc.value.trim() || 'A descrição resumida do seu lanche aparecerá aqui...';
  const preco = Number(inputItemPreco.value) || 0;
  const esgotado = inputEsgotado.checked;
  const foto = inputFotoUrl.value;

  const badgesMarcados = Array.from(
    document.querySelectorAll('#badges-selector input:checked')
  ).map((cb) => cb.value);

  document.getElementById('prev-nome').textContent = nome;
  document.getElementById('prev-desc').textContent = desc;
  document.getElementById('prev-preco').textContent = formatarMoeda(preco);

  const cardPrev = document.getElementById('live-preview-card');
  cardPrev.classList.toggle('sold-out', esgotado);

  const badgesContainer = document.getElementById('prev-badges');
  if (esgotado) {
    badgesContainer.innerHTML = `<span class="live-badge" style="background:#44403c;color:#fff;">Esgotado</span>`;
  } else {
    badgesContainer.innerHTML = badgesMarcados
      .map((b) => `<span class="live-badge">${b}</span>`)
      .join('');
  }

  const prevImg = document.getElementById('prev-img');
  const prevNoImg = document.getElementById('prev-no-img');
  if (foto) {
    prevImg.src = foto;
    prevImg.hidden = false;
    prevNoImg.hidden = true;
  } else {
    prevImg.hidden = true;
    prevNoImg.hidden = false;
  }
}

[inputItemNome, inputItemDesc, inputItemPreco].forEach((el) =>
  el.addEventListener('input', atualizarLivePreview)
);
inputEsgotado.addEventListener('change', atualizarLivePreview);
document.querySelectorAll('#badges-selector input').forEach((cb) =>
  cb.addEventListener('change', atualizarLivePreview)
);

// Upload + Compressão automática da foto
inputFotoFile.addEventListener('change', async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;

  photoInfoEl.textContent = 'Otimizando imagem para carregamento rápido...';
  try {
    const { dataUrl, tamanhoOriginalKB, tamanhoFinalKB } =
      await comprimirImagemParaWebP(arquivo);
    inputFotoUrl.value = dataUrl;
    photoInfoEl.textContent = `Foto otimizada com sucesso (${tamanhoOriginalKB} KB → ${tamanhoFinalKB} KB).`;
    atualizarLivePreview();
  } catch (erro) {
    photoInfoEl.textContent = erro.message;
  }
});

function abrirEditorItem(item = null) {
  editorForm.reset();
  inputFotoUrl.value = '';
  photoInfoEl.textContent =
    'Escolha uma foto da galeria: o sistema ajusta o tamanho automaticamente para carregar rápido no 4G.';

  document.querySelectorAll('#badges-selector input').forEach((cb) => (cb.checked = false));

  if (item) {
    document.getElementById('editor-title').textContent = 'Editar Item';
    inputItemId.value = item.id;
    inputItemNome.value = item.nome;
    inputItemCat.value = item.categoriaId;
    inputItemPreco.value = item.preco;
    inputItemDesc.value = item.descricaoCurta;
    inputItemIng.value = (item.ingredientes || []).join('\n');
    inputFotoUrl.value = item.imagem || '';
    inputPermiteExtras.checked = Boolean(item.permiteAdicionais);
    inputEsgotado.checked = Boolean(item.esgotado);

    (item.badges || []).forEach((b) => {
      const cb = document.querySelector(`#badges-selector input[value="${b}"]`);
      if (cb) cb.checked = true;
    });
  } else {
    document.getElementById('editor-title').textContent = 'Cadastrar Novo Item';
    inputItemId.value = '';
    inputPermiteExtras.checked = true;
    inputEsgotado.checked = false;
  }

  atualizarLivePreview();
  editorModal.classList.add('open');
  editorModal.setAttribute('aria-hidden', 'false');
}

function fecharEditorItem() {
  editorModal.classList.remove('open');
  editorModal.setAttribute('aria-hidden', 'true');
}

document.getElementById('btn-novo-item').addEventListener('click', () => abrirEditorItem(null));
document.getElementById('editor-close').addEventListener('click', fecharEditorItem);
document.getElementById('editor-cancel').addEventListener('click', fecharEditorItem);

editorForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const idExistente = inputItemId.value;
  const ingredientesLista = inputItemIng.value
    .split('\n')
    .map((linha) => linha.trim())
    .filter(Boolean);

  const badgesSelecionados = Array.from(
    document.querySelectorAll('#badges-selector input:checked')
  ).map((cb) => cb.value);

  const payload = {
    id: idExistente || `item-${Date.now()}`,
    categoriaId: inputItemCat.value,
    nome: inputItemNome.value.trim(),
    preco: Number(inputItemPreco.value),
    descricaoCurta: inputItemDesc.value.trim(),
    ingredientes: ingredientesLista,
    imagem: inputFotoUrl.value,
    badges: badgesSelecionados,
    permiteAdicionais: inputPermiteExtras.checked,
    esgotado: inputEsgotado.checked
  };

  if (idExistente) {
    const idx = dadosLoja.itens.findIndex((i) => i.id === idExistente);
    if (idx !== -1) dadosLoja.itens[idx] = payload;
  } else {
    dadosLoja.itens.unshift(payload);
  }

  await StorageService.salvarCardapio(dadosLoja);
  fecharEditorItem();
  mostrarToast(
    idExistente ? 'Item atualizado e publicado!' : 'Novo item cadastrado e publicado!'
  );
});

// ================= 5. GERENCIAR ADICIONAIS =================
const extraForm = document.getElementById('extra-form');
const extraIdInput = document.getElementById('extra-id');
const extraNomeInput = document.getElementById('extra-nome');
const extraPrecoInput = document.getElementById('extra-preco');
const btnSaveExtra = document.getElementById('btn-save-extra');
const btnCancelExtra = document.getElementById('btn-cancel-extra');
const extrasAdminList = document.getElementById('extras-admin-list');

function renderizarAdicionais() {
  if (!dadosLoja) return;
  document.getElementById('count-extras').textContent = dadosLoja.adicionais.length;

  extrasAdminList.innerHTML = dadosLoja.adicionais
    .map(
      (ext) => `
      <div class="extra-admin-row">
        <div>
          <strong>${ext.nome}</strong>
          <span style="display:block;font-size:0.84rem;color:var(--primary);font-weight:700;">
            ${ext.preco > 0 ? `+ ${formatarMoeda(ext.preco)}` : 'Grátis'}
          </span>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-outline btn-sm" data-extra-edit="${ext.id}">
            Editar
          </button>
          <button type="button" class="btn btn-icon-danger btn-sm" data-extra-del="${ext.id}">
            Excluir
          </button>
        </div>
      </div>
    `
    )
    .join('');
}

function resetarFormExtra() {
  extraForm.reset();
  extraIdInput.value = '';
  btnSaveExtra.textContent = 'Adicionar extra';
  btnCancelExtra.hidden = true;
}

btnCancelExtra.addEventListener('click', resetarFormExtra);

extraForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = extraIdInput.value;
  const novoExtra = {
    id: id || `ext-${Date.now()}`,
    nome: extraNomeInput.value.trim(),
    preco: Number(extraPrecoInput.value)
  };

  if (id) {
    const idx = dadosLoja.adicionais.findIndex((x) => x.id === id);
    if (idx !== -1) dadosLoja.adicionais[idx] = novoExtra;
  } else {
    dadosLoja.adicionais.push(novoExtra);
  }

  await StorageService.salvarCardapio(dadosLoja);
  resetarFormExtra();
  mostrarToast(id ? 'Adicional atualizado!' : 'Adicional cadastrado!');
});

extrasAdminList.addEventListener('click', (e) => {
  const editBtn = e.target.closest('[data-extra-edit]');
  const delBtn = e.target.closest('[data-extra-del]');

  if (editBtn) {
    const ext = dadosLoja.adicionais.find((x) => x.id === editBtn.dataset.extraEdit);
    if (!ext) return;
    extraIdInput.value = ext.id;
    extraNomeInput.value = ext.nome;
    extraPrecoInput.value = ext.preco;
    btnSaveExtra.textContent = 'Salvar alteração';
    btnCancelExtra.hidden = false;
    extraNomeInput.focus();
  }

  if (delBtn) {
    const id = delBtn.dataset.extraDel;
    const ext = dadosLoja.adicionais.find((x) => x.id === id);
    if (!ext) return;

    abrirConfirmacao(
      `Excluir o adicional "${ext.nome}" da lista de opções do cliente?`,
      async () => {
        dadosLoja.adicionais = dadosLoja.adicionais.filter((x) => x.id !== id);
        await StorageService.salvarCardapio(dadosLoja);
        mostrarToast('Adicional removido.');
      }
    );
  }
});

// ================= 6. DADOS DA LOJA =================
const storeForm = document.getElementById('store-form');

function preencherFormLoja() {
  if (!dadosLoja) return;
  const l = dadosLoja.loja;
  document.getElementById('admin-store-name').textContent = l.nome;
  document.getElementById('cfg-nome').value = l.nome;
  document.getElementById('cfg-tagline').value = l.tagline;
  document.getElementById('cfg-endereco').value = l.enderecoTexto;
  document.getElementById('cfg-whatsapp').value = l.whatsappNumero;
  document.getElementById('cfg-horario').value = l.horarioResumo;
}

storeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  dadosLoja.loja.nome = document.getElementById('cfg-nome').value.trim();
  dadosLoja.loja.tagline = document.getElementById('cfg-tagline').value.trim();
  dadosLoja.loja.enderecoTexto = document.getElementById('cfg-endereco').value.trim();
  dadosLoja.loja.whatsappNumero = document.getElementById('cfg-whatsapp').value.replace(/\D/g, '');
  dadosLoja.loja.horarioResumo = document.getElementById('cfg-horario').value.trim();

  await StorageService.salvarCardapio(dadosLoja);
  mostrarToast('Informações da loja atualizadas!');
});

document.getElementById('btn-reset-demo').addEventListener('click', () => {
  abrirConfirmacao(
    'Restaurar todos os lanches, preços e adicionais para o padrão original da demonstração?',
    async () => {
      await StorageService.restaurarPadrao();
      mostrarToast('Cardápio padrão restaurado!');
    }
  );
});

// ================= 7. MODAL DE CONFIRMAÇÃO =================
const confirmModal = document.getElementById('confirm-modal');
const confirmText = document.getElementById('confirm-text');

function abrirConfirmacao(texto, callback) {
  confirmText.textContent = texto;
  acaoConfirmada = callback;
  confirmModal.classList.add('open');
  confirmModal.setAttribute('aria-hidden', 'false');
}

function fecharConfirmacao() {
  confirmModal.classList.remove('open');
  confirmModal.setAttribute('aria-hidden', 'true');
  acaoConfirmada = null;
}

document.getElementById('confirm-cancel').addEventListener('click', fecharConfirmacao);
document.getElementById('confirm-ok').addEventListener('click', async () => {
  if (acaoConfirmada) await acaoConfirmada();
  fecharConfirmacao();
});

// ================= 8. INICIALIZAÇÃO GERAL =================
let unsubscribeCardapio = null;

StorageService.observarAuth((usuario) => {
  if (usuario) {
    authScreen.hidden = true;
    adminApp.hidden = false;

    if (!unsubscribeCardapio) {
      unsubscribeCardapio = StorageService.observarCardapio((dados) => {
        dadosLoja = dados;
        preencherSelectsCategorias();
        renderizarListaItens();
        renderizarAdicionais();
        preencherFormLoja();
      });
    }
  } else {
    authScreen.hidden = false;
    adminApp.hidden = true;
    if (unsubscribeCardapio) {
      unsubscribeCardapio();
      unsubscribeCardapio = null;
    }
  }
});