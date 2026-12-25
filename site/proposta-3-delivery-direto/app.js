import {
  loadCardapio,
  subscribeSync,
  formatBRL,
  getPhotoUrl,
  isSweetItem,
  isWhatsAppConfigured,
  getWhatsAppDirectUrl,
  getInstagramUrl,
  getTelHref,
  getStoreStatus
} from '/site/shared/store.js';
import {
  loadCart,
  saveCart,
  createCartItem,
  renderProposalSwitcher,
  openCustomizeModal,
  dispatchWhatsAppOrder,
  showToast
} from '/site/shared/cart.js';

const SLUG = 'proposta-3-delivery-direto';
let cardapioData = null;
let cart = loadCart();
let activeFilter = 'all';
let searchTerm = '';

function provTag(text, flag) {
  return flag ? `${text} <span class="cot-provisional-badge">PROVISÓRIO</span>` : text;
}

function addDirect(pizza) {
  const item = createCartItem(pizza, null, null, '');
  const found = cart.find((c) => c.id === item.id);
  if (found) found.qty += 1;
  else cart.push(item);
  saveCart(cart);
  renderOrderBarAndSheet();
  showToast(`+${pizza.nome} na sacola!`);
}

function addCustom(item) {
  const found = cart.find((c) => c.id === item.id);
  if (found) found.qty += 1;
  else cart.push(item);
  saveCart(cart);
  renderOrderBarAndSheet();
  showToast('Pizza personalizada adicionada!');
}

function updateQty(idx, delta) {
  if (!cart[idx]) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart(cart);
  renderOrderBarAndSheet();
}

function renderStoreHeader() {
  const loja = cardapioData.loja || {};
  document.getElementById('brand-name').textContent = cardapioData.negocio;
  const logoSrc = loja.logo || '/fotos/padronizadas/logo-cotidiana.svg';
  document.getElementById('brand-logo').src =
    logoSrc === '/fotos/padronizadas/logo-cotidiana.svg' ? `${logoSrc}?v=2` : logoSrc;

  const anyProv =
    Boolean(loja.whatsapp_provisorio || loja.endereco_provisorio || loja.horario_provisorio || loja.logo_provisoria);
  const provPill = document.getElementById('app-provisional-pill');
  provPill.hidden = !anyProv;
  provPill.textContent = anyProv ? 'Dados provisórios · Editar no Painel' : '';

  const status = getStoreStatus(loja);
  const waUrl = getWhatsAppDirectUrl(loja);
  const waLabel = loja.whatsapp_exibicao || loja.whatsapp || '';
  const igUrl = getInstagramUrl(loja.instagram);
  const telHref = getTelHref(loja.telefone_adicional);

  const titleRow = document.querySelector('.app-title-row');
  titleRow.innerHTML = `
    <h1 id="brand-name">${cardapioData.negocio}</h1>
    <span class="cot-status-badge ${status.isOpen ? 'is-open' : 'is-closed'}">${status.label}</span>
    ${loja.avaliacao_nota ? `<span class="cot-google-rating"><span class="cot-google-stars">★★★★★</span> ${loja.avaliacao_nota} (${loja.avaliacao_qtd || 0})</span>` : ''}
  `;

  document.getElementById('app-store-meta').innerHTML =
    `${status.detail} • ${provTag(loja.horario || '', loja.horario_provisorio)} • ${provTag(loja.endereco || '', loja.endereco_provisorio)} ` +
    `${waUrl ? `• <a href="${waUrl}" target="_blank" rel="noopener" style="color:var(--cta);font-weight:700;text-decoration:none;">WhatsApp ${waLabel}</a>` : ''} ` +
    `${loja.telefone_adicional ? `• <a href="${telHref}" style="color:inherit;text-decoration:none;">Tel. ${loja.telefone_adicional}</a>` : ''} ` +
    `${igUrl ? `• <a href="${igUrl}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">${loja.instagram}</a>` : ''}`;

  document.getElementById('app-quick-stats').innerHTML = (cardapioData.categorias || [])
    .map((c) => `<span class="stat-chip">${c.nome.split(' ')[0]} <strong>${formatBRL(c.preco)}</strong></span>`)
    .join('');

  document.getElementById('app-footer-info').innerHTML =
    `<strong>${cardapioData.negocio}</strong> — ${provTag(loja.endereco || '', loja.endereco_provisorio)} • ${provTag(loja.horario || '', loja.horario_provisorio)} ` +
    `${waUrl ? `• <a href="${waUrl}" target="_blank" rel="noopener" style="color:var(--cta);font-weight:700;">WhatsApp ${waLabel}</a>` : ''}`;
  document.getElementById('app-footer-aviso').textContent = anyProv ? (loja.aviso_provisorio || '') : '';

  document.getElementById('sheet-wa-note').textContent = isWhatsAppConfigured(loja)
    ? `Ao clicar, abre o WhatsApp ${waLabel} com o pedido preenchido.`
    : 'WhatsApp provisório: abrirá prévia pronta para copiar ou configurar no Painel.';
}

function renderFilterChips() {
  const categorias = cardapioData.categorias || [];
  const totalCount = categorias.reduce(
    (sum, c) => sum + (c.itens || []).filter((i) => i.disponivel !== false).length,
    0
  );

  const chips = [
    { id: 'all', label: `Todos (${totalCount})` },
    { id: 'salgadas', label: 'Salgadas' },
    { id: 'doces', label: 'Doces' },
    ...categorias.map((c) => {
      const shortCat = c.nome.replace(/\s*\(.*?\)/g, '').trim();
      return { id: `cat:${c.nome}`, label: `${shortCat} • ${formatBRL(c.preco)}` };
    })
  ];

  const chipsEl = document.getElementById('category-chips');
  chipsEl.innerHTML = chips
    .map(
      (ch) => `
      <button type="button" class="filter-chip ${activeFilter === ch.id ? 'is-active' : ''}" data-filter="${ch.id}">
        ${ch.label}
      </button>`
    )
    .join('');

  chipsEl.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.onclick = () => {
      activeFilter = btn.dataset.filter;
      renderFilterChips();
      renderCatalog();
    };
  });
}

function renderCatalog() {
  const categorias = cardapioData.categorias || [];
  const q = searchTerm.trim().toLowerCase();
  const feedbackEl = document.getElementById('search-feedback');
  let totalMatched = 0;

  const blocks = categorias
    .map((cat) => {
      if (activeFilter.startsWith('cat:') && activeFilter !== `cat:${cat.nome}`) {
        return '';
      }

      const filtered = (cat.itens || []).filter((item) => {
        if (item.disponivel === false) return false;
        if (activeFilter === 'doces' && !isSweetItem(item)) return false;
        if (activeFilter === 'salgadas' && isSweetItem(item)) return false;
        if (!q) return true;
        return (
          item.nome.toLowerCase().includes(q) ||
          item.descricao.toLowerCase().includes(q) ||
          String(item.codigo).toLowerCase().includes(q)
        );
      });

      if (!filtered.length) return '';
      totalMatched += filtered.length;

      return `
        <section class="app-cat-block">
          <div class="app-cat-head">
            <h2>${cat.nome}</h2>
            <span class="app-cat-price">${formatBRL(cat.preco)}</span>
          </div>
          <div class="app-cards-grid">
            ${filtered
              .map((item) => {
                const foto = getPhotoUrl(item, cat.nome);
                return `
                  <article class="app-card">
                    <div class="app-card-info">
                      <div>
                        <div class="app-card-title">
                          <span class="app-code">#${item.codigo}</span>
                          <h3>${item.nome}</h3>
                        </div>
                        <p class="app-card-desc">${item.descricao}</p>
                      </div>
                      <div class="app-card-bottom">
                        <span class="app-card-price">${formatBRL(cat.preco)}</span>
                        <button type="button" class="app-custom-link" data-custom="${item.codigo}">Meio a meio / Borda</button>
                      </div>
                    </div>
                    <div class="app-card-media">
                      <img src="${foto}" alt="Pizza ${item.nome}" loading="lazy" />
                      <button type="button" class="app-quick-add" data-add="${item.codigo}" aria-label="Adicionar ${item.nome}">+</button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>
      `;
    })
    .filter(Boolean);

  if (q || activeFilter !== 'all') {
    feedbackEl.hidden = false;
    feedbackEl.textContent = `${totalMatched} ${totalMatched === 1 ? 'sabor encontrado' : 'sabores encontrados'}`;
  } else {
    feedbackEl.hidden = true;
  }

  const catalogEl = document.getElementById('app-catalog');
  catalogEl.innerHTML = blocks.length
    ? blocks.join('')
    : '<div class="sheet-empty">Nenhum sabor encontrado para essa busca. Limpe o filtro para ver os 47 sabores.</div>';

  const bordas = (cardapioData.bordas_recheadas || []).filter((b) => b.disponivel !== false);
  document.getElementById('app-bordas-grid').innerHTML = bordas
    .map(
      (b) => `
      <div class="app-borda-item">
        <span>${b.nome}</span>
        <strong>+${formatBRL(b.preco)}</strong>
      </div>`
    )
    .join('');

  const lookup = new Map();
  for (const cat of categorias) {
    for (const item of cat.itens || []) {
      if (item.disponivel !== false) {
        lookup.set(item.codigo, { ...item, categoriaNome: cat.nome, preco: cat.preco });
      }
    }
  }

  catalogEl.querySelectorAll('[data-add]').forEach((btn) => {
    btn.onclick = () => {
      const p = lookup.get(btn.dataset.add);
      if (p) addDirect(p);
    };
  });

  catalogEl.querySelectorAll('[data-custom]').forEach((btn) => {
    btn.onclick = () => {
      const p = lookup.get(btn.dataset.custom);
      if (p) {
        openCustomizeModal({
          pizza: p,
          data: cardapioData,
          onConfirm: addCustom
        });
      }
    };
  });
}

function renderOrderBarAndSheet() {
  const totalQty = cart.reduce((acc, i) => acc + Number(i.qty || 1), 0);
  const totalPrice = cart.reduce(
    (acc, i) => acc + (Number(i.basePrice || 0) + Number(i.bordaPrice || 0)) * Number(i.qty || 1),
    0
  );

  document.getElementById('bar-item-label').textContent =
    totalQty === 0
      ? 'Monte seu pedido (0 pizzas)'
      : `${totalQty} ${totalQty === 1 ? 'pizza na sacola' : 'pizzas na sacola'}`;
  document.getElementById('bar-total-price').textContent = formatBRL(totalPrice);
  document.getElementById('bar-cta-text').textContent =
    totalQty === 0 ? 'Ver Pedido • WhatsApp' : `Pedir no WhatsApp (${totalQty}) →`;
  document.getElementById('sheet-total-price').textContent = formatBRL(totalPrice);

  const listEl = document.getElementById('sheet-cart-list');
  if (!cart.length) {
    listEl.innerHTML = '<div class="sheet-empty">Sua sacola está vazia. Toque no botão + de qualquer pizza.</div>';
    return;
  }

  listEl.innerHTML = cart
    .map((entry, idx) => {
      const unit = Number(entry.basePrice || 0) + Number(entry.bordaPrice || 0);
      const label = entry.secondFlavor
        ? `½ #${entry.firstFlavor.codigo} ${entry.firstFlavor.nome} + ½ #${entry.secondFlavor.codigo} ${entry.secondFlavor.nome}`
        : `#${entry.firstFlavor.codigo} ${entry.firstFlavor.nome}`;
      return `
        <div class="sheet-row">
          <div>
            <strong>${label}</strong>
            <div>${entry.categoryLabel} • ${formatBRL(unit * entry.qty)}</div>
            ${entry.bordaName ? `<div>+ Borda ${entry.bordaName}</div>` : ''}
            ${entry.obs ? `<div>Obs.: ${entry.obs}</div>` : ''}
          </div>
          <div class="sheet-qty">
            <button type="button" data-qty="${idx}" data-delta="-1">−</button>
            <span>${entry.qty}</span>
            <button type="button" data-qty="${idx}" data-delta="1">+</button>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-qty]').forEach((btn) => {
    btn.onclick = () => updateQty(Number(btn.dataset.qty), Number(btn.dataset.delta));
  });
}

function setupEvents() {
  const searchEl = document.getElementById('search-input');
  const clearBtn = document.getElementById('clear-search');

  searchEl.oninput = () => {
    searchTerm = searchEl.value;
    clearBtn.hidden = !searchTerm.trim();
    renderCatalog();
  };
  clearBtn.onclick = () => {
    searchEl.value = '';
    searchTerm = '';
    clearBtn.hidden = true;
    renderCatalog();
  };

  const backdrop = document.getElementById('checkout-sheet-backdrop');
  const openSheet = () => {
    backdrop.hidden = false;
  };
  const closeSheet = () => {
    backdrop.hidden = true;
  };

  document.getElementById('open-checkout-btn').onclick = openSheet;
  document.getElementById('close-sheet-btn').onclick = closeSheet;
  backdrop.onclick = (ev) => {
    if (ev.target === backdrop) closeSheet();
  };

  const entregaEl = document.getElementById('s-entrega');
  const addrBox = document.getElementById('s-endereco-box');
  entregaEl.onchange = () => {
    addrBox.style.display = entregaEl.value === 'retirada' ? 'none' : 'flex';
  };

  document.getElementById('sheet-send-wa').onclick = () => {
    const customer = {
      nome: document.getElementById('s-nome').value.trim(),
      tipoEntrega: entregaEl.value,
      endereco: document.getElementById('s-endereco').value.trim(),
      pagamento: document.getElementById('s-pagamento').value,
      obsGeral: document.getElementById('s-obs').value.trim()
    };
    dispatchWhatsAppOrder({ cart, customer, data: cardapioData });
  };
}

async function init() {
  renderProposalSwitcher(document.getElementById('proposal-switcher'), SLUG);
  setupEvents();
  const res = await loadCardapio();
  cardapioData = res.data;
  renderStoreHeader();
  renderFilterChips();
  renderCatalog();
  renderOrderBarAndSheet();
}

subscribeSync(async () => {
  const res = await loadCardapio();
  cardapioData = res.data;
  renderStoreHeader();
  renderFilterChips();
  renderCatalog();
});

init();
