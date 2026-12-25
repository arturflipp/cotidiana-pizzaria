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

const SLUG = 'proposta-1-forno-escuro';
let cardapioData = null;
let cart = loadCart();

function renderProvisionalText(text, isProvisional) {
  if (!isProvisional) return text;
  return `${text} <span class="cot-provisional-badge">PROVISÓRIO</span>`;
}

function addDirectPizza(pizza) {
  const item = createCartItem(pizza, null, null, '');
  const existing = cart.find((c) => c.id === item.id);
  if (existing) existing.qty += 1;
  else cart.push(item);
  saveCart(cart);
  renderCart();
  showToast(`${pizza.nome} adicionada ao pedido!`);
}

function addCustomItem(item) {
  const existing = cart.find((c) => c.id === item.id);
  if (existing) existing.qty += 1;
  else cart.push(item);
  saveCart(cart);
  renderCart();
  showToast('Pizza personalizada adicionada!');
}

function updateQty(index, delta) {
  if (!cart[index]) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart(cart);
  renderCart();
}

function renderStoreInfo() {
  const loja = cardapioData.loja || {};
  document.getElementById('brand-name').textContent = cardapioData.negocio;
  const logoEl = document.getElementById('brand-logo');
  const logoSrc = loja.logo || '/fotos/padronizadas/logo-cotidiana.svg';
  logoEl.src = logoSrc === '/fotos/padronizadas/logo-cotidiana.svg' ? `${logoSrc}?v=2` : logoSrc;
  document.getElementById('logo-provisional-note').hidden = !loja.logo_provisoria;

  const anyProvisional =
    Boolean(loja.whatsapp_provisorio || loja.endereco_provisorio || loja.horario_provisorio || loja.logo_provisoria);
  const provBanner = document.getElementById('provisional-banner-pill');
  provBanner.hidden = !anyProvisional;
  provBanner.textContent = anyProvisional ? 'Dados da loja provisórios · Editar no Painel' : '';

  const status = getStoreStatus(loja);
  const waUrl = getWhatsAppDirectUrl(loja);
  const waLabel = loja.whatsapp_exibicao || loja.whatsapp || '';
  const igUrl = getInstagramUrl(loja.instagram);
  const telHref = getTelHref(loja.telefone_adicional);

  const metaEl = document.getElementById('hero-store-meta');
  metaEl.innerHTML = `
    <div class="hero-meta-pill">
      <span class="cot-status-badge ${status.isOpen ? 'is-open' : 'is-closed'}">${status.label}</span>
      <span>${status.detail}</span>
    </div>
    ${loja.avaliacao_nota ? `
      <div class="hero-meta-pill">
        <span class="cot-google-rating"><span class="cot-google-stars">★★★★★</span> ${loja.avaliacao_nota} (${loja.avaliacao_qtd || 0} avaliações no Google)</span>
      </div>` : ''}
    <div class="hero-meta-pill">
      <span>Horário:</span>
      <span>${renderProvisionalText(loja.horario || '', loja.horario_provisorio)}</span>
    </div>
    <div class="hero-meta-pill">
      <span>Endereço:</span>
      <span>${renderProvisionalText(loja.endereco || '', loja.endereco_provisorio)}</span>
    </div>
    ${waUrl ? `
      <a class="hero-meta-pill hero-meta-link" href="${waUrl}" target="_blank" rel="noopener">
        WhatsApp: <strong>${waLabel}</strong>
      </a>` : ''}
    ${loja.telefone_adicional ? `
      <a class="hero-meta-pill hero-meta-link" href="${telHref}">
        Telefone: <strong>${loja.telefone_adicional}</strong>
      </a>` : ''}
    ${igUrl ? `
      <a class="hero-meta-pill hero-meta-link" href="${igUrl}" target="_blank" rel="noopener">
        Instagram: <strong>${loja.instagram}</strong>
      </a>` : ''}
  `;

  document.getElementById('footer-negocio').textContent = cardapioData.negocio;
  document.getElementById('footer-endereco').innerHTML =
    `Endereço: ${renderProvisionalText(loja.endereco || '', loja.endereco_provisorio)}`;
  document.getElementById('footer-horario').innerHTML =
    `Horário: ${renderProvisionalText(loja.horario || '', loja.horario_provisorio)} • ` +
    `${waUrl ? `<a class="footer-link" href="${waUrl}" target="_blank" rel="noopener">WhatsApp ${waLabel}</a>` : ''} ` +
    `${loja.telefone_adicional ? `• <a class="footer-link" href="${telHref}">Tel. ${loja.telefone_adicional}</a>` : ''} ` +
    `${igUrl ? `• <a class="footer-link" href="${igUrl}" target="_blank" rel="noopener">${loja.instagram}</a>` : ''}`;
  document.getElementById('footer-aviso').textContent = anyProvisional ? (loja.aviso_provisorio || '') : '';

  const waStatus = document.getElementById('drawer-wa-status');
  waStatus.textContent = isWhatsAppConfigured(loja)
    ? `Envio direto para o WhatsApp ${waLabel} (wa.me/${loja.whatsapp}).`
    : 'WhatsApp provisório: ao clicar, exibirá a prévia pronta para copiar ou configurar no Painel.';
}

function renderMenu() {
  const categorias = cardapioData.categorias || [];
  const promoCat = categorias.find((c) => c.nome.toLowerCase().includes('promocional')) || categorias[0];

  if (promoCat) {
    document.getElementById('hero-promo-price').textContent = formatBRL(promoCat.preco);
    document.getElementById('promo-title').textContent = promoCat.nome;
    document.getElementById('promo-price-pill').textContent = formatBRL(promoCat.preco);

    const promoItems = (promoCat.itens || []).filter((i) => i.disponivel !== false);
    const promoGrid = document.getElementById('promo-grid');
    promoGrid.innerHTML = promoItems
      .map((item) => {
        const foto = getPhotoUrl(item, promoCat.nome);
        return `
          <article class="promo-card">
            <div class="promo-card-media">
              <img src="${foto}" alt="Pizza ${item.nome}" loading="lazy" />
              <span class="code-badge">#${item.codigo}</span>
            </div>
            <div class="card-body">
              <div class="card-title-row">
                <h3>${item.nome}</h3>
                <span class="card-price-inline">${formatBRL(promoCat.preco)}</span>
              </div>
              <p class="card-desc">${item.descricao}</p>
              <div class="card-actions">
                <button type="button" class="btn-card-add" data-add="${item.codigo}">+ Pedir</button>
                <button type="button" class="btn-card-custom" data-custom="${item.codigo}">Meio a meio / Borda</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  const remainingCats = categorias.filter((c) => c !== promoCat);
  const jumpEl = document.getElementById('category-jump-pills');
  jumpEl.innerHTML =
    (promoCat ? `<a class="jump-pill" href="#promocional">${promoCat.nome} (${formatBRL(promoCat.preco)})</a>` : '') +
    remainingCats
      .map((c, idx) => `<a class="jump-pill" href="#cat-${idx}">${c.nome} (${formatBRL(c.preco)})</a>`)
      .join('');

  const catWrap = document.getElementById('menu-categories');
  catWrap.innerHTML = remainingCats
    .map((cat, idx) => {
      const available = (cat.itens || []).filter((i) => i.disponivel !== false);
      return `
        <div class="category-block" id="cat-${idx}">
          <div class="category-banner">
            <h3>${cat.nome}</h3>
            <span class="category-price-badge">${formatBRL(cat.preco)}</span>
          </div>
          <div class="pizza-grid">
            ${available
              .map((item) => {
                const foto = getPhotoUrl(item, cat.nome);
                return `
                  <article class="pizza-card">
                    <div class="pizza-thumb-wrap">
                      <img src="${foto}" alt="Pizza ${item.nome}" loading="lazy" />
                      <span class="code-badge">#${item.codigo}</span>
                    </div>
                    <div class="pizza-info">
                      <div class="card-title-row">
                        <h3>${item.nome}</h3>
                        <span class="card-price-inline">${formatBRL(cat.preco)}</span>
                      </div>
                      <p class="card-desc">${item.descricao}</p>
                      <div class="card-actions">
                        <button type="button" class="btn-card-add" data-add="${item.codigo}">+ Pedir</button>
                        <button type="button" class="btn-card-custom" data-custom="${item.codigo}">Meio a meio / Borda</button>
                      </div>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    })
    .join('');

  const bordas = (cardapioData.bordas_recheadas || []).filter((b) => b.disponivel !== false);
  document.getElementById('bordas-grid').innerHTML = bordas
    .map(
      (b) => `
      <div class="borda-card">
        <strong>Borda ${b.nome}</strong>
        <span>+${formatBRL(b.preco)}</span>
      </div>`
    )
    .join('');

  const pizzaLookup = new Map();
  for (const cat of categorias) {
    for (const item of cat.itens || []) {
      if (item.disponivel !== false) {
        pizzaLookup.set(item.codigo, { ...item, categoriaNome: cat.nome, preco: cat.preco });
      }
    }
  }

  document.querySelectorAll('[data-add]').forEach((btn) => {
    btn.onclick = () => {
      const p = pizzaLookup.get(btn.getAttribute('data-add'));
      if (p) addDirectPizza(p);
    };
  });

  document.querySelectorAll('[data-custom]').forEach((btn) => {
    btn.onclick = () => {
      const p = pizzaLookup.get(btn.getAttribute('data-custom'));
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

function renderCart() {
  const totalQty = cart.reduce((acc, i) => acc + Number(i.qty || 1), 0);
  const totalPrice = cart.reduce(
    (acc, i) => acc + (Number(i.basePrice || 0) + Number(i.bordaPrice || 0)) * Number(i.qty || 1),
    0
  );

  document.getElementById('header-cart-count').textContent = String(totalQty);
  document.getElementById('mobile-cart-count').textContent = `${totalQty} ${totalQty === 1 ? 'item' : 'itens'}`;
  document.getElementById('mobile-cart-total').textContent = formatBRL(totalPrice);
  document.getElementById('mobile-cart-bar').hidden = totalQty === 0;
  document.getElementById('drawer-total-price').textContent = formatBRL(totalPrice);

  const listEl = document.getElementById('cart-items-list');
  if (!cart.length) {
    listEl.innerHTML = '<div class="cart-empty">Seu pedido está vazio. Escolha uma pizza no cardápio para começar.</div>';
    return;
  }

  listEl.innerHTML = cart
    .map((entry, idx) => {
      const unit = Number(entry.basePrice || 0) + Number(entry.bordaPrice || 0);
      const label = entry.secondFlavor
        ? `Meio a meio: #${entry.firstFlavor.codigo} ${entry.firstFlavor.nome} + #${entry.secondFlavor.codigo} ${entry.secondFlavor.nome}`
        : `#${entry.firstFlavor.codigo} ${entry.firstFlavor.nome}`;
      return `
        <div class="cart-row">
          <div>
            <strong>${label}</strong>
            <div class="cart-row-meta">${entry.categoryLabel} • ${formatBRL(unit * entry.qty)}</div>
            ${entry.bordaName ? `<div class="cart-row-meta">+ Borda ${entry.bordaName} (${formatBRL(entry.bordaPrice)})</div>` : ''}
            ${entry.obs ? `<div class="cart-row-meta">Obs.: ${entry.obs}</div>` : ''}
          </div>
          <div class="cart-qty-ctrl">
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

function setupDrawer() {
  const backdrop = document.getElementById('cart-drawer-backdrop');
  const openDrawer = () => {
    backdrop.hidden = false;
  };
  const closeDrawer = () => {
    backdrop.hidden = true;
  };

  document.getElementById('open-cart-btn').onclick = openDrawer;
  document.getElementById('mobile-open-cart').onclick = openDrawer;
  document.getElementById('close-cart-btn').onclick = closeDrawer;
  backdrop.onclick = (ev) => {
    if (ev.target === backdrop) closeDrawer();
  };

  const deliverySelect = document.getElementById('cust-delivery-type');
  const addrGroup = document.getElementById('cust-address-group');
  deliverySelect.onchange = () => {
    addrGroup.style.display = deliverySelect.value === 'retirada' ? 'none' : 'flex';
  };

  document.getElementById('send-whatsapp-btn').onclick = () => {
    const customer = {
      nome: document.getElementById('cust-name').value.trim(),
      tipoEntrega: deliverySelect.value,
      endereco: document.getElementById('cust-address').value.trim(),
      pagamento: document.getElementById('cust-payment').value,
      obsGeral: document.getElementById('cust-obs').value.trim()
    };
    dispatchWhatsAppOrder({ cart, customer, data: cardapioData });
  };
}

async function init() {
  renderProposalSwitcher(document.getElementById('proposal-switcher'), SLUG);
  setupDrawer();
  const res = await loadCardapio();
  cardapioData = res.data;
  renderStoreInfo();
  renderMenu();
  renderCart();
}

subscribeSync(async () => {
  const res = await loadCardapio();
  cardapioData = res.data;
  renderStoreInfo();
  renderMenu();
});

init();
