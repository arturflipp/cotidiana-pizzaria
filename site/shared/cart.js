import {
  CART_KEY,
  PROPOSALS,
  formatBRL,
  getAllAvailablePizzas,
  buildOrderSummary
} from './store.js';

export function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export function createCartItem(firstPizza, secondPizza = null, borda = null, obs = '') {
  const firstPrice = Number(firstPizza.preco || 0);
  const secondPrice = secondPizza ? Number(secondPizza.preco || 0) : 0;
  const basePrice = Math.max(firstPrice, secondPrice);

  let categoryLabel = firstPizza.categoriaNome;
  if (secondPizza && secondPizza.categoriaNome !== firstPizza.categoriaNome) {
    categoryLabel = secondPrice > firstPrice ? secondPizza.categoriaNome : firstPizza.categoriaNome;
  }

  const bordaName = borda ? borda.nome : '';
  const bordaPrice = borda ? Number(borda.preco || 0) : 0;
  const id = [
    firstPizza.codigo,
    secondPizza ? secondPizza.codigo : 'inteira',
    bordaName || 'sem-borda',
    obs.trim().toLowerCase()
  ].join('::');

  return {
    id,
    qty: 1,
    firstFlavor: {
      codigo: firstPizza.codigo,
      nome: firstPizza.nome,
      categoriaNome: firstPizza.categoriaNome,
      preco: firstPrice
    },
    secondFlavor: secondPizza
      ? {
          codigo: secondPizza.codigo,
          nome: secondPizza.nome,
          categoriaNome: secondPizza.categoriaNome,
          preco: secondPrice
        }
      : null,
    categoryLabel,
    basePrice,
    bordaName,
    bordaPrice,
    obs: obs.trim()
  };
}

export function renderProposalSwitcher(container, activeSlug) {
  if (!container) return;
  container.innerHTML = `
    <div class="cot-switcher" role="navigation" aria-label="Trocar proposta de design">
      <span class="cot-switcher-label">Proposta:</span>
      <div class="cot-switcher-pills">
        ${PROPOSALS.map(
          (p) => `
          <a
            href="/site/${p.slug}/"
            class="cot-switcher-pill ${p.slug === activeSlug ? 'is-active' : ''}"
            title="${p.tagline}"
          >${p.shortName}</a>`
        ).join('')}
        <a href="/site/painel/" class="cot-switcher-pill cot-switcher-panel" title="Editar cardápio, preços, fotos e dados da loja">
          Painel
        </a>
      </div>
    </div>
  `;
}

export function ensureSharedModals() {
  if (document.getElementById('cot-customize-modal')) return;

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div id="cot-customize-modal" class="cot-modal-backdrop" hidden>
      <div class="cot-modal" role="dialog" aria-modal="true" aria-labelledby="cot-custom-title">
        <div class="cot-modal-header">
          <div>
            <span class="cot-modal-kicker">Personalizar pizza</span>
            <h3 id="cot-custom-title">Pizza</h3>
          </div>
          <button type="button" class="cot-modal-close" data-close-custom aria-label="Fechar">✕</button>
        </div>
        <div class="cot-modal-body">
          <div class="cot-field">
            <label for="cot-second-flavor">2º Sabor (Meio a meio — opcional)</label>
            <select id="cot-second-flavor">
              <option value="">Pizza inteira (1 sabor)</option>
            </select>
            <small class="cot-hint">Em pizza meio a meio, prevalece o valor da categoria de maior preço.</small>
          </div>

          <div class="cot-field">
            <label>Borda recheada (opcional)</label>
            <div id="cot-borda-options" class="cot-borda-grid"></div>
          </div>

          <div class="cot-field">
            <label for="cot-item-obs">Observação do item (opcional)</label>
            <input id="cot-item-obs" type="text" placeholder="Ex.: sem cebola, bem assada..." />
          </div>
        </div>
        <div class="cot-modal-footer">
          <div class="cot-modal-price">
            <span>Total desta pizza</span>
            <strong id="cot-custom-total">R$ 0,00</strong>
          </div>
          <button type="button" id="cot-confirm-custom" class="cot-btn-primary">Adicionar ao pedido</button>
        </div>
      </div>
    </div>

    <div id="cot-wa-modal" class="cot-modal-backdrop" hidden>
      <div class="cot-modal" role="dialog" aria-modal="true" aria-labelledby="cot-wa-title">
        <div class="cot-modal-header">
          <div>
            <span class="cot-modal-kicker cot-kicker-warn">WhatsApp provisório</span>
            <h3 id="cot-wa-title">Pedido pronto para envio</h3>
          </div>
          <button type="button" class="cot-modal-close" data-close-wa aria-label="Fechar">✕</button>
        </div>
        <div class="cot-modal-body">
          <p class="cot-wa-alert">
            O número de WhatsApp oficial da Cotidiana Pizzaria ainda está marcado como <strong>provisório</strong>.
            Configure o número real no Painel para abrir o WhatsApp direto. Abaixo está a mensagem montada:
          </p>
          <pre id="cot-wa-preview" class="cot-wa-pre"></pre>
        </div>
        <div class="cot-modal-footer cot-wa-actions">
          <button type="button" id="cot-copy-wa" class="cot-btn-secondary">Copiar mensagem</button>
          <a href="/site/painel/" class="cot-btn-primary">Configurar WhatsApp no Painel</a>
        </div>
      </div>
    </div>

    <div id="cot-toast" class="cot-toast" hidden></div>
  `;
  document.body.appendChild(wrapper);
}

export function showToast(text) {
  ensureSharedModals();
  const el = document.getElementById('cot-toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

export function openCustomizeModal({ pizza, data, onConfirm }) {
  ensureSharedModals();
  const modal = document.getElementById('cot-customize-modal');
  const titleEl = document.getElementById('cot-custom-title');
  const secondSelect = document.getElementById('cot-second-flavor');
  const bordaGrid = document.getElementById('cot-borda-options');
  const obsInput = document.getElementById('cot-item-obs');
  const totalEl = document.getElementById('cot-custom-total');
  const confirmBtn = document.getElementById('cot-confirm-custom');

  const allPizzas = getAllAvailablePizzas(data);
  const availableBordas = (data.bordas_recheadas || []).filter((b) => b.disponivel !== false);

  titleEl.textContent = `#${pizza.codigo} ${pizza.nome} (${formatBRL(pizza.preco)})`;
  obsInput.value = '';

  secondSelect.innerHTML = `<option value="">Pizza inteira — só ${pizza.nome}</option>` +
    allPizzas
      .filter((p) => p.codigo !== pizza.codigo)
      .map((p) => `<option value="${p.codigo}">Meio a meio: #${p.codigo} ${p.nome} (${p.categoriaNome} • ${formatBRL(p.preco)})</option>`)
      .join('');

  bordaGrid.innerHTML = `
    <label class="cot-borda-option">
      <input type="radio" name="cot-borda" value="" checked />
      <span>Sem borda</span>
      <strong>R$ 0,00</strong>
    </label>
    ${availableBordas
      .map(
        (b, idx) => `
      <label class="cot-borda-option">
        <input type="radio" name="cot-borda" value="${idx}" />
        <span>${b.nome}</span>
        <strong>+${formatBRL(b.preco)}</strong>
      </label>`
      )
      .join('')}
  `;

  function computeCurrent() {
    const secondCode = secondSelect.value;
    const secondPizza = secondCode ? allPizzas.find((p) => p.codigo === secondCode) : null;
    const checkedBorda = bordaGrid.querySelector('input[name="cot-borda"]:checked');
    const bordaIdx = checkedBorda && checkedBorda.value !== '' ? Number(checkedBorda.value) : null;
    const borda = bordaIdx !== null ? availableBordas[bordaIdx] : null;
    const basePrice = Math.max(Number(pizza.preco || 0), secondPizza ? Number(secondPizza.preco || 0) : 0);
    const total = basePrice + (borda ? Number(borda.preco || 0) : 0);
    totalEl.textContent = formatBRL(total);
    return { secondPizza, borda };
  }

  secondSelect.onchange = computeCurrent;
  bordaGrid.onchange = computeCurrent;
  computeCurrent();

  const close = () => {
    modal.hidden = true;
  };
  modal.querySelector('[data-close-custom]').onclick = close;
  modal.onclick = (ev) => {
    if (ev.target === modal) close();
  };
  confirmBtn.onclick = () => {
    const { secondPizza, borda } = computeCurrent();
    const item = createCartItem(pizza, secondPizza, borda, obsInput.value);
    close();
    onConfirm(item);
  };

  modal.hidden = false;
}

export function dispatchWhatsAppOrder({ cart, customer, data }) {
  if (!cart.length) {
    showToast('Adicione pelo menos 1 pizza antes de enviar.');
    return;
  }
  const summary = buildOrderSummary(cart, customer, data);
  if (summary.configured && summary.url) {
    window.open(summary.url, '_blank', 'noopener');
    return;
  }

  ensureSharedModals();
  const modal = document.getElementById('cot-wa-modal');
  const pre = document.getElementById('cot-wa-preview');
  const copyBtn = document.getElementById('cot-copy-wa');
  pre.textContent = summary.message;

  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(summary.message);
      showToast('Mensagem copiada!');
    } catch {
      showToast('Selecione e copie o texto acima.');
    }
  };
  modal.querySelector('[data-close-wa]').onclick = () => {
    modal.hidden = true;
  };
  modal.onclick = (ev) => {
    if (ev.target === modal) modal.hidden = true;
  };
  modal.hidden = false;
}
