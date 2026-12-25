import {
  loadCardapio,
  subscribeSync,
  formatBRL,
  getPhotoUrl,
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

const SLUG = 'proposta-2-italiana-classica';
let cardapioData = null;
let cart = loadCart();
let selectedCategory = 'Todas';

function badgeProvisional(text, flag) {
  return flag ? `${text} <span class="cot-provisional-badge">PROVISÓRIO</span>` : text;
}

function addDirectPizza(pizza) {
  const item = createCartItem(pizza, null, null, '');
  const found = cart.find((c) => c.id === item.id);
  if (found) found.qty += 1;
  else cart.push(item);
  saveCart(cart);
  renderComanda();
  showToast(`${pizza.nome} adicionada à comanda!`);
}

function addCustomItem(item) {
  const found = cart.find((c) => c.id === item.id);
  if (found) found.qty += 1;
  else cart.push(item);
  saveCart(cart);
  renderComanda();
  showToast('Item personalizado adicionado!');
}

function updateQty(index, delta) {
  if (!cart[index]) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart(cart);
  renderComanda();
}

function renderStoreInfo() {
  const loja = cardapioData.loja || {};
  const logoSrc = loja.logo || '/fotos/padronizadas/logo-cotidiana.svg';
  document.getElementById('brand-logo').src =
    logoSrc === '/fotos/padronizadas/logo-cotidiana.svg' ? `${logoSrc}?v=2` : logoSrc;
  document.getElementById('logo-provisional-tag').hidden = !loja.logo_provisoria;

  const anyProv =
    Boolean(loja.whatsapp_provisorio || loja.endereco_provisorio || loja.horario_provisorio || loja.logo_provisoria);
  const provPill = document.getElementById('provisional-pill');
  provPill.hidden = !anyProv;
  provPill.textContent = anyProv ? 'Dados da loja provisórios · Editar no Painel' : '';

  const status = getStoreStatus(loja);
  const waUrl = getWhatsAppDirectUrl(loja);
  const waLabel = loja.whatsapp_exibicao || loja.whatsapp || '';
  const igUrl = getInstagramUrl(loja.instagram);
  const telHref = getTelHref(loja.telefone_adicional);

  document.getElementById('store-info-card').innerHTML = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:4px;">
      <span class="cot-status-badge ${status.isOpen ? 'is-open' : 'is-closed'}">${status.label}</span>
      <span style="font-size:12.5px;">${status.detail}</span>
      ${loja.avaliacao_nota ? `<span class="cot-google-rating"><span class="cot-google-stars">★★★★★</span> ${loja.avaliacao_nota} (${loja.avaliacao_qtd || 0} avaliações)</span>` : ''}
    </div>
    <div><strong>Endereço:</strong> ${badgeProvisional(loja.endereco || '', loja.endereco_provisorio)}</div>
    <div><strong>Horário:</strong> ${badgeProvisional(loja.horario || '', loja.horario_provisorio)}</div>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:2px;">
      ${waUrl ? `<a href="${waUrl}" target="_blank" rel="noopener" style="color:var(--green);font-weight:700;text-decoration:none;">WhatsApp: ${waLabel}</a>` : ''}
      ${loja.telefone_adicional ? `<a href="${telHref}" style="color:var(--ink);font-weight:600;text-decoration:none;">Tel.: ${loja.telefone_adicional}</a>` : ''}
      ${igUrl ? `<a href="${igUrl}" target="_blank" rel="noopener" style="color:var(--red);font-weight:600;text-decoration:none;">${loja.instagram}</a>` : ''}
    </div>
  `;

  document.getElementById('footer-title').textContent = cardapioData.negocio;
  document.getElementById('footer-info-line').innerHTML =
    `${badgeProvisional(loja.endereco || '', loja.endereco_provisorio)} • ${badgeProvisional(loja.horario || '', loja.horario_provisorio)} ` +
    `${waUrl ? `• <a href="${waUrl}" target="_blank" rel="noopener" style="color:var(--green);font-weight:700;">WhatsApp ${waLabel}</a>` : ''} ` +
    `${loja.telefone_adicional ? `• <a href="${telHref}" style="color:inherit;">${loja.telefone_adicional}</a>` : ''} ` +
    `${igUrl ? `• <a href="${igUrl}" target="_blank" rel="noopener" style="color:var(--red);">${loja.instagram}</a>` : ''}`;
  document.getElementById('footer-provisional-msg').textContent = anyProv ? (loja.aviso_provisorio || '') : '';

  document.getElementById('c-wa-hint').textContent = isWhatsAppConfigured(loja)
    ? `Abre o WhatsApp ${waLabel} com a comanda formatada.`
    : 'WhatsApp provisório: exibe a mensagem pronta para copiar ou configurar no Painel.';
}

function renderMenu() {
  const categorias = cardapioData.categorias || [];
  const promo = categorias.find((c) => c.nome.toLowerCase().includes('promocional')) || categorias[0];
  if (promo) {
    document.getElementById('hero-promo-label').textContent = promo.nome;
    document.getElementById('hero-promo-price').textContent = formatBRL(promo.preco);
  }

  document.getElementById('tabela-faixas').innerHTML = categorias
    .map(
      (c) => `
      <div class="faixa-chip">
        <span>${c.nome}</span>
        <strong>${formatBRL(c.preco)}</strong>
      </div>`
    )
    .join('');

  const tabsEl = document.getElementById('category-tabs');
  const tabNames = ['Todas', ...categorias.map((c) => c.nome)];
  tabsEl.innerHTML = tabNames
    .map(
      (name) => `
      <button type="button" class="cat-tab ${selectedCategory === name ? 'is-active' : ''}" data-tab="${name}">
        ${name}
      </button>`
    )
    .join('');

  tabsEl.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => {
      selectedCategory = btn.dataset.tab;
      renderMenu();
    };
  });

  const visibleCategories =
    selectedCategory === 'Todas' ? categorias : categorias.filter((c) => c.nome === selectedCategory);

  const sectionsEl = document.getElementById('menu-sections');
  sectionsEl.innerHTML = visibleCategories
    .map((cat) => {
      const items = (cat.itens || []).filter((i) => i.disponivel !== false);
      return `
        <section class="classic-category-card">
          <div class="classic-cat-head">
            <h3>${cat.nome}</h3>
            <span class="classic-cat-price">${formatBRL(cat.preco)}</span>
          </div>
          <div class="classic-items-grid">
            ${items
              .map((item) => {
                const foto = getPhotoUrl(item, cat.nome);
                return `
                  <article class="classic-item">
                    <img src="${foto}" alt="Pizza ${item.nome}" loading="lazy" />
                    <div>
                      <div class="classic-item-top">
                        <h4><span class="classic-item-code">#${item.codigo}</span>${item.nome}</h4>
                        <span class="classic-item-price">${formatBRL(cat.preco)}</span>
                      </div>
                      <p class="classic-item-desc">${item.descricao}</p>
                      <div class="classic-item-btns">
                        <button type="button" class="btn-mini-add" data-add="${item.codigo}">+ Adicionar</button>
                        <button type="button" class="btn-mini-custom" data-custom="${item.codigo}">Meio a meio / Borda</button>
                      </div>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>
      `;
    })
    .join('');

  const bordas = (cardapioData.bordas_recheadas || []).filter((b) => b.disponivel !== false);
  document.getElementById('bordas-list').innerHTML = bordas
    .map(
      (b) => `
      <div class="borda-pill">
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

  document.querySelectorAll('[data-add]').forEach((btn) => {
    btn.onclick = () => {
      const p = lookup.get(btn.dataset.add);
      if (p) addDirectPizza(p);
    };
  });

  document.querySelectorAll('[data-custom]').forEach((btn) => {
    btn.onclick = () => {
      const p = lookup.get(btn.dataset.custom);
      if (p) {
        openCustomizeModal({
          pizza: p,
          data: cardapioData,
          onConfirm: addCustomItem
        });
      }
    };
  });
}

function renderComanda() {
  const totalQty = cart.reduce((acc, i) => acc + Number(i.qty || 1), 0);
  const totalPrice = cart.reduce(
    (acc, i) => acc + (Number(i.basePrice || 0) + Number(i.bordaPrice || 0)) * Number(i.qty || 1),
    0
  );

  document.getElementById('header-cart-count').textContent = String(totalQty);
  document.getElementById('comanda-total-price').textContent = formatBRL(totalPrice);
  document.getElementById('m-cart-count').textContent = `${totalQty} ${totalQty === 1 ? 'item' : 'itens'}`;
  document.getElementById('m-cart-total').textContent = formatBRL(totalPrice);
  document.getElementById('mobile-sticky-comanda').hidden = totalQty === 0;

  const listEl = document.getElementById('comanda-items');
  if (!cart.length) {
    listEl.innerHTML = '<div class="comanda-empty">Sua comanda está vazia. Adicione sabores ao lado.</div>';
    return;
  }

  listEl.innerHTML = cart
    .map((entry, idx) => {
      const unit = Number(entry.basePrice || 0) + Number(entry.bordaPrice || 0);
      const label = entry.secondFlavor
        ? `½ #${entry.firstFlavor.codigo} ${entry.firstFlavor.nome} + ½ #${entry.secondFlavor.codigo} ${entry.secondFlavor.nome}`
        : `#${entry.firstFlavor.codigo} ${entry.firstFlavor.nome}`;
      return `
        <div class="comanda-row">
          <div>
            <strong>${label}</strong>
            <div>${entry.categoryLabel} • ${formatBRL(unit * entry.qty)}</div>
            ${entry.bordaName ? `<div>+ Borda ${entry.bordaName}</div>` : ''}
            ${entry.obs ? `<div>Obs.: ${entry.obs}</div>` : ''}
          </div>
          <div class="comanda-qty">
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

function setupControls() {
  const comanda = document.getElementById('comanda-panel');
  const openMobile = () => comanda.classList.add('is-open');
  const closeMobile = () => comanda.classList.remove('is-open');

  document.getElementById('mobile-comanda-trigger').onclick = openMobile;
  document.getElementById('m-open-comanda').onclick = openMobile;
  document.getElementById('close-comanda-mobile').onclick = closeMobile;
  comanda.onclick = (ev) => {
    if (ev.target === comanda) closeMobile();
  };

  const entregaEl = document.getElementById('c-entrega');
  const addrWrap = document.getElementById('c-endereco-wrap');
  entregaEl.onchange = () => {
    addrWrap.style.display = entregaEl.value === 'retirada' ? 'none' : 'flex';
  };

  document.getElementById('c-send-wa').onclick = () => {
    const customer = {
      nome: document.getElementById('c-nome').value.trim(),
      tipoEntrega: entregaEl.value,
      endereco: document.getElementById('c-endereco').value.trim(),
      pagamento: document.getElementById('c-pagamento').value,
      obsGeral: document.getElementById('c-obs').value.trim()
    };
    dispatchWhatsAppOrder({ cart, customer, data: cardapioData });
  };
}

async function init() {
  renderProposalSwitcher(document.getElementById('proposal-switcher'), SLUG);
  setupControls();
  const res = await loadCardapio();
  cardapioData = res.data;
  renderStoreInfo();
  renderMenu();
  renderComanda();
}

subscribeSync(async () => {
  const res = await loadCardapio();
  cardapioData = res.data;
  renderStoreInfo();
  renderMenu();
});

init();
