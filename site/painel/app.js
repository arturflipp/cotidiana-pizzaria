import {
  PROPOSALS,
  loadCardapio,
  saveCardapio,
  formatBRL,
  getPhotoUrl
} from '/site/shared/store.js';
import { showToast } from '/site/shared/cart.js';

const AUTH_KEY = 'cotidiana_painel_auth_v1';
const VALID_USER = 'cotidiana';
const VALID_PASS = 'forno2026';

let currentData = null;
let serverMode = 'static';
let availableFotos = [
  '/fotos/padronizadas/pizza-promocional.png',
  '/fotos/padronizadas/pizza-tradizionale.png',
  '/fotos/padronizadas/pizza-speciale.png',
  '/fotos/padronizadas/pizza-premium.png',
  '/fotos/padronizadas/pizza-doce.png',
  '/fotos/padronizadas/hero-forno-escuro.png',
  '/fotos/padronizadas/hero-italiana-classica.png',
  '/fotos/padronizadas/logo-cotidiana.svg'
];
let filterCat = 'all';
let filterText = '';

function isLoggedIn() {
  return localStorage.getItem(AUTH_KEY) === 'ok';
}

function showScreen() {
  const logged = isLoggedIn();
  document.getElementById('login-screen').hidden = logged;
  document.getElementById('dashboard-screen').hidden = !logged;
  if (logged && !currentData) {
    bootstrapPanel();
  }
}

async function fetchFotosGallery() {
  try {
    const res = await fetch('/api/fotos', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json?.ok && Array.isArray(json.fotos) && json.fotos.length) {
        availableFotos = json.fotos;
      }
    }
  } catch {
    // keep default list
  }
}

async function uploadPhotoFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  if (serverMode === 'server') {
    const res = await fetch('/api/upload-foto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, dataUrl })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Erro ao enviar foto.');
    }
    await fetchFotosGallery();
    return json.path;
  }

  // Static fallback stores compact dataUrl directly
  return dataUrl;
}

async function persistNow(feedbackMsg = 'Alterações salvas!') {
  const result = await saveCardapio(currentData);
  serverMode = result.mode;
  updateModeBadge(result.savedAt);
  showToast(feedbackMsg);
}

function updateModeBadge(savedAt) {
  const badge = document.getElementById('persistence-badge');
  if (serverMode === 'server') {
    badge.textContent = 'Servidor local ativo • Grava em dados/cardapio.json';
    badge.classList.remove('is-static');
  } else {
    badge.textContent = 'Modo estático (localStorage) • Exporte o JSON para publicar';
    badge.classList.add('is-static');
  }
  if (savedAt) {
    const time = new Date(savedAt).toLocaleTimeString('pt-BR');
    document.getElementById('last-saved-label').textContent = `Salvo às ${time}`;
  }
}

function renderProposals() {
  const activeSlug = currentData.loja?.proposta_ativa || PROPOSALS[0].slug;
  const grid = document.getElementById('proposals-grid');
  grid.innerHTML = PROPOSALS.map((p) => {
    const isActive = p.slug === activeSlug;
    return `
      <div class="proposal-box ${isActive ? 'is-active' : ''}">
        <div>
          <h3>${p.name}</h3>
          <p>${p.tagline}</p>
        </div>
        <div class="proposal-box-actions">
          <button type="button" class="btn-save" data-activate="${p.slug}">
            ${isActive ? '✓ Ativa no site' : 'Ativar com 1 clique'}
          </button>
          <a href="/site/${p.slug}/" target="_blank" rel="noopener" class="btn-outline">Abrir prévia ↗</a>
        </div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('[data-activate]').forEach((btn) => {
    btn.onclick = async () => {
      currentData.loja.proposta_ativa = btn.dataset.activate;
      renderProposals();
      await persistNow('Proposta ativa alterada!');
    };
  });
}

function bindStoreForm() {
  const loja = currentData.loja;
  const waInput = document.getElementById('loja-whatsapp');
  const waExibInput = document.getElementById('loja-whatsapp-exibicao');
  const waProv = document.getElementById('loja-whatsapp-prov');
  const telAdicInput = document.getElementById('loja-telefone-adicional');
  const igInput = document.getElementById('loja-instagram');
  const horInput = document.getElementById('loja-horario');
  const horProv = document.getElementById('loja-horario-prov');
  const aberturaInput = document.getElementById('loja-abertura');
  const fechamentoInput = document.getElementById('loja-fechamento');
  const diasBox = document.getElementById('loja-dias-abertos');
  const notaInput = document.getElementById('loja-nota');
  const qtdInput = document.getElementById('loja-qtd-avaliacoes');
  const endInput = document.getElementById('loja-endereco');
  const endProv = document.getElementById('loja-endereco-prov');
  const logoInput = document.getElementById('loja-logo');
  const logoProv = document.getElementById('loja-logo-prov');
  const logoPreview = document.getElementById('panel-logo-preview');

  waInput.value = loja.whatsapp || '';
  waExibInput.value = loja.whatsapp_exibicao || '';
  waProv.checked = Boolean(loja.whatsapp_provisorio);
  telAdicInput.value = loja.telefone_adicional || '';
  igInput.value = loja.instagram || '';
  horInput.value = loja.horario || '';
  horProv.checked = Boolean(loja.horario_provisorio);
  aberturaInput.value = loja.horario_abertura || '17:00';
  fechamentoInput.value = loja.horario_fechamento || '22:00';
  notaInput.value = loja.avaliacao_nota || '';
  qtdInput.value = loja.avaliacao_qtd ?? '';
  endInput.value = loja.endereco || '';
  endProv.checked = Boolean(loja.endereco_provisorio);
  logoInput.value = loja.logo || '';
  logoProv.checked = Boolean(loja.logo_provisoria);
  const logoSrc = loja.logo || '/fotos/padronizadas/logo-cotidiana.svg';
  logoPreview.src = logoSrc === '/fotos/padronizadas/logo-cotidiana.svg' ? `${logoSrc}?v=2` : logoSrc;

  const dayLabels = [
    { d: 0, label: 'Dom' },
    { d: 1, label: 'Seg' },
    { d: 2, label: 'Ter' },
    { d: 3, label: 'Qua' },
    { d: 4, label: 'Qui' },
    { d: 5, label: 'Sex' },
    { d: 6, label: 'Sáb' }
  ];
  const openDays = Array.isArray(loja.dias_abertos) ? loja.dias_abertos : [0, 2, 3, 4, 5, 6];
  diasBox.innerHTML = dayLabels
    .map(
      (item) => `
      <label class="day-pill">
        <input type="checkbox" value="${item.d}" ${openDays.includes(item.d) ? 'checked' : ''} data-open-day />
        <span>${item.label}</span>
      </label>`
    )
    .join('');

  diasBox.querySelectorAll('[data-open-day]').forEach((chk) => {
    chk.onchange = () => {
      loja.dias_abertos = Array.from(diasBox.querySelectorAll('[data-open-day]:checked')).map((el) =>
        Number(el.value)
      );
    };
  });

  waInput.oninput = () => {
    loja.whatsapp = waInput.value.trim();
    if (loja.whatsapp.replace(/\D+/g, '').length >= 10) {
      loja.whatsapp_provisorio = false;
      waProv.checked = false;
    }
  };
  waExibInput.oninput = () => {
    loja.whatsapp_exibicao = waExibInput.value.trim();
  };
  waProv.onchange = () => {
    loja.whatsapp_provisorio = waProv.checked;
  };
  telAdicInput.oninput = () => {
    loja.telefone_adicional = telAdicInput.value.trim();
  };
  igInput.oninput = () => {
    loja.instagram = igInput.value.trim();
  };

  horInput.oninput = () => {
    loja.horario = horInput.value;
  };
  horProv.onchange = () => {
    loja.horario_provisorio = horProv.checked;
  };
  aberturaInput.oninput = () => {
    loja.horario_abertura = aberturaInput.value;
  };
  fechamentoInput.oninput = () => {
    loja.horario_fechamento = fechamentoInput.value;
  };
  notaInput.oninput = () => {
    loja.avaliacao_nota = notaInput.value.trim();
  };
  qtdInput.oninput = () => {
    loja.avaliacao_qtd = Number(qtdInput.value || 0);
  };

  endInput.oninput = () => {
    loja.endereco = endInput.value;
  };
  endProv.onchange = () => {
    loja.endereco_provisorio = endProv.checked;
  };

  logoInput.oninput = () => {
    loja.logo = logoInput.value.trim();
    const logoSrc = loja.logo || '/fotos/padronizadas/logo-cotidiana.svg';
  logoPreview.src = logoSrc === '/fotos/padronizadas/logo-cotidiana.svg' ? `${logoSrc}?v=2` : logoSrc;
  };
  logoProv.onchange = () => {
    loja.logo_provisoria = logoProv.checked;
  };

  document.getElementById('loja-logo-file').onchange = async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const path = await uploadPhotoFile(file);
      loja.logo = path;
      loja.logo_provisoria = false;
      logoInput.value = path;
      logoProv.checked = false;
      logoPreview.src = path;
      await persistNow('Logo enviada e salva!');
    } catch (err) {
      showToast(err.message);
    }
  };
}

function renderFaixasAndBordas() {
  const faixasEl = document.getElementById('faixas-editor');
  faixasEl.innerHTML = (currentData.categorias || [])
    .map(
      (cat, idx) => `
      <div class="mini-row">
        <strong>${cat.nome} (${(cat.itens || []).length} itens)</strong>
        <input type="number" step="0.5" min="0" value="${cat.preco}" data-cat-price="${idx}" aria-label="Preço ${cat.nome}" />
        <span>${formatBRL(cat.preco)}</span>
      </div>`
    )
    .join('');

  faixasEl.querySelectorAll('[data-cat-price]').forEach((inp) => {
    inp.oninput = () => {
      const idx = Number(inp.dataset.catPrice);
      currentData.categorias[idx].preco = Number(inp.value || 0);
      inp.nextElementSibling.textContent = formatBRL(currentData.categorias[idx].preco);
    };
  });

  const bordasEl = document.getElementById('bordas-editor');
  bordasEl.innerHTML = (currentData.bordas_recheadas || [])
    .map(
      (b, idx) => `
      <div class="mini-row">
        <strong>${b.nome}</strong>
        <input type="number" step="0.5" min="0" value="${b.preco}" data-borda-price="${idx}" aria-label="Preço borda ${b.nome}" />
        <label class="avail-toggle">
          <input type="checkbox" ${b.disponivel !== false ? 'checked' : ''} data-borda-avail="${idx}" />
          Ativa
        </label>
      </div>`
    )
    .join('');

  bordasEl.querySelectorAll('[data-borda-price]').forEach((inp) => {
    inp.oninput = () => {
      const idx = Number(inp.dataset.bordaPrice);
      currentData.bordas_recheadas[idx].preco = Number(inp.value || 0);
    };
  });

  bordasEl.querySelectorAll('[data-borda-avail]').forEach((chk) => {
    chk.onchange = () => {
      const idx = Number(chk.dataset.bordaAvail);
      currentData.bordas_recheadas[idx].disponivel = chk.checked;
    };
  });
}

function populateCategoryFilter() {
  const sel = document.getElementById('panel-cat-filter');
  sel.innerHTML =
    '<option value="all">Todas as categorias</option>' +
    (currentData.categorias || [])
      .map((c) => `<option value="${c.nome}">${c.nome}</option>`)
      .join('');
  sel.value = filterCat;
}

function renderItemsEditor() {
  const categorias = currentData.categorias || [];
  const totalItems = categorias.reduce((s, c) => s + (c.itens || []).length, 0);
  document.getElementById('items-total-count').textContent = String(totalItems);

  const q = filterText.trim().toLowerCase();
  const listEl = document.getElementById('items-editor-list');

  const rows = [];
  categorias.forEach((cat, catIdx) => {
    if (filterCat !== 'all' && filterCat !== cat.nome) return;
    (cat.itens || []).forEach((item, itemIdx) => {
      if (
        q &&
        !item.nome.toLowerCase().includes(q) &&
        !item.descricao.toLowerCase().includes(q) &&
        !String(item.codigo).toLowerCase().includes(q)
      ) {
        return;
      }

      const resolvedFoto = getPhotoUrl(item, cat.nome);
      const isAvail = item.disponivel !== false;

      rows.push(`
        <article class="item-editor-card ${isAvail ? '' : 'is-unavailable'}" data-cat="${catIdx}" data-item="${itemIdx}">
          <div class="item-thumb-col">
            <img src="${resolvedFoto}" alt="${item.nome}" />
            <small>${formatBRL(cat.preco)}</small>
          </div>
          <div>
            <div class="item-fields-grid">
              <div class="p-field">
                <label>Código</label>
                <input type="text" value="${item.codigo || ''}" data-field="codigo" />
              </div>
              <div class="p-field">
                <label>Nome do sabor</label>
                <input type="text" value="${item.nome || ''}" data-field="nome" />
              </div>
              <div class="p-field">
                <label>Categoria (Faixa)</label>
                <select data-move-cat>
                  ${categorias
                    .map(
                      (c, i) =>
                        `<option value="${i}" ${i === catIdx ? 'selected' : ''}>${c.nome} (${formatBRL(c.preco)})</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>

            <div class="item-row-2">
              <div class="p-field">
                <label>Descrição / Ingredientes</label>
                <input type="text" value="${item.descricao || ''}" data-field="descricao" />
              </div>
              <div class="p-field">
                <label>Foto padronizada ou URL</label>
                <select data-foto-preset>
                  <option value="">Automática pela categoria</option>
                  ${availableFotos
                    .map((f) => `<option value="${f}" ${item.foto === f ? 'selected' : ''}>${f.split('/').pop()}</option>`)
                    .join('')}
                  ${
                    item.foto && !availableFotos.includes(item.foto)
                      ? `<option value="${item.foto}" selected>Personalizada</option>`
                      : ''
                  }
                </select>
              </div>
            </div>

            <div class="item-footer-controls">
              <label class="avail-toggle">
                <input type="checkbox" ${isAvail ? 'checked' : ''} data-avail />
                <span>${isAvail ? 'Disponível no cardápio' : 'Indisponível (oculto nos sites)'}</span>
              </label>

              <div class="photo-actions-inline">
                <label class="btn-outline upload-label">
                  Enviar foto
                  <input type="file" accept="image/*" hidden data-upload-item-foto />
                </label>
                <button type="button" class="btn-ghost" data-remove-item>Remover</button>
              </div>
            </div>
          </div>
        </article>
      `);
    });
  });

  listEl.innerHTML = rows.length
    ? rows.join('')
    : '<p class="saved-label">Nenhum sabor encontrado para esse filtro.</p>';

  listEl.querySelectorAll('.item-editor-card').forEach((card) => {
    const cIdx = Number(card.dataset.cat);
    const iIdx = Number(card.dataset.item);
    const item = currentData.categorias[cIdx].itens[iIdx];
    const thumb = card.querySelector('img');

    card.querySelectorAll('[data-field]').forEach((inp) => {
      inp.oninput = () => {
        item[inp.dataset.field] = inp.value;
      };
    });

    card.querySelector('[data-move-cat]').onchange = (ev) => {
      const targetCatIdx = Number(ev.target.value);
      if (targetCatIdx === cIdx) return;
      const [moved] = currentData.categorias[cIdx].itens.splice(iIdx, 1);
      currentData.categorias[targetCatIdx].itens.unshift(moved);
      renderFaixasAndBordas();
      renderItemsEditor();
      showToast(`${moved.nome} movida para ${currentData.categorias[targetCatIdx].nome}. Clique em Salvar.`);
    };

    card.querySelector('[data-foto-preset]').onchange = (ev) => {
      item.foto = ev.target.value;
      thumb.src = getPhotoUrl(item, currentData.categorias[cIdx].nome);
    };

    card.querySelector('[data-avail]').onchange = (ev) => {
      item.disponivel = ev.target.checked;
      card.classList.toggle('is-unavailable', !item.disponivel);
      ev.target.nextElementSibling.textContent = item.disponivel
        ? 'Disponível no cardápio'
        : 'Indisponível (oculto nos sites)';
    };

    card.querySelector('[data-upload-item-foto]').onchange = async (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      try {
        const path = await uploadPhotoFile(file);
        item.foto = path;
        thumb.src = path;
        await persistNow(`Foto de ${item.nome} atualizada!`);
        renderItemsEditor();
      } catch (err) {
        showToast(err.message);
      }
    };

    card.querySelector('[data-remove-item]').onclick = () => {
      currentData.categorias[cIdx].itens.splice(iIdx, 1);
      renderFaixasAndBordas();
      renderItemsEditor();
      showToast('Item removido da lista. Clique em Salvar para confirmar.');
    };
  });
}

function setupActions() {
  document.getElementById('btn-save-all').onclick = () => persistNow('Todas as alterações foram salvas!');

  document.getElementById('btn-logout').onclick = () => {
    localStorage.removeItem(AUTH_KEY);
    showScreen();
  };

  document.getElementById('panel-search').oninput = (ev) => {
    filterText = ev.target.value;
    renderItemsEditor();
  };

  document.getElementById('panel-cat-filter').onchange = (ev) => {
    filterCat = ev.target.value;
    renderItemsEditor();
  };

  document.getElementById('btn-add-item').onclick = () => {
    const targetCat =
      filterCat !== 'all'
        ? currentData.categorias.find((c) => c.nome === filterCat)
        : currentData.categorias[0];
    if (!targetCat) return;
    targetCat.itens.unshift({
      codigo: 'NOVO',
      nome: 'Novo Sabor',
      descricao: 'Molho, mussarela e ingredientes...',
      disponivel: true
    });
    renderFaixasAndBordas();
    renderItemsEditor();
    showToast('Novo sabor adicionado no topo. Edite e clique em Salvar.');
  };

  document.getElementById('btn-export-json').onclick = () => {
    const blob = new Blob([JSON.stringify(currentData, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cardapio.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Arquivo cardapio.json exportado!');
  };

  document.getElementById('input-import-json').onchange = async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.categorias) || !Array.isArray(parsed.bordas_recheadas)) {
        throw new Error('JSON inválido para o cardápio.');
      }
      currentData = parsed;
      await persistNow('JSON importado e aplicado!');
      renderProposals();
      bindStoreForm();
      renderFaixasAndBordas();
      populateCategoryFilter();
      renderItemsEditor();
    } catch (err) {
      showToast(err.message);
    }
  };
}

async function bootstrapPanel() {
  const loaded = await loadCardapio();
  currentData = loaded.data;
  serverMode = loaded.mode;
  await fetchFotosGallery();
  updateModeBadge();
  renderProposals();
  bindStoreForm();
  renderFaixasAndBordas();
  populateCategoryFilter();
  renderItemsEditor();
  setupActions();
}

document.getElementById('login-form').onsubmit = (ev) => {
  ev.preventDefault();
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value;
  const errEl = document.getElementById('login-error');

  if (user === VALID_USER && pass === VALID_PASS) {
    errEl.hidden = true;
    localStorage.setItem(AUTH_KEY, 'ok');
    showScreen();
  } else {
    errEl.hidden = false;
  }
};

showScreen();
