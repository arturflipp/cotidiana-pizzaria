export const STORAGE_KEY = 'cotidiana_cardapio_override_v1';
export const PROPOSAL_KEY = 'cotidiana_proposta_ativa_v1';
export const CART_KEY = 'cotidiana_cart_v1';

export const PROPOSALS = [
  {
    slug: 'proposta-1-forno-escuro',
    shortName: '1. Forno Escuro',
    name: 'Proposta 1 — Forno Escuro',
    tagline: 'Premium artesanal em fundo escuro quente'
  },
  {
    slug: 'proposta-2-italiana-classica',
    shortName: '2. Italiana Clássica',
    name: 'Proposta 2 — Italiana Clássica',
    tagline: 'Elegante nas cores verde, branco e vermelho'
  },
  {
    slug: 'proposta-3-delivery-direto',
    shortName: '3. Delivery Direto',
    name: 'Proposta 3 — Delivery Direto',
    tagline: 'Estilo app rápido com busca e pedido fixo'
  }
];

const SWEET_CODES = new Set(['29', '17', '18', '07', '28', '30', '32', '50', '34']);
const SWEET_NAMES = ['chocolate', 'banana', 'sonho', 'romeu e julieta', 'chocoduo', 'prestígio', 'brigadeiro'];

export const DEFAULT_LOJA = {
  proposta_ativa: 'proposta-1-forno-escuro',
  whatsapp: '5561986510306',
  whatsapp_exibicao: '(61) 98651-0306',
  whatsapp_provisorio: false,
  telefone_adicional: '(61) 3042-0804',
  endereco: 'QSD 01 Lt 07, Taguatinga Sul, Brasília/DF, 72020-010',
  endereco_provisorio: false,
  horario: 'Terça a domingo, 17:00–22:00 • Segunda fechado',
  horario_abertura: '17:00',
  horario_fechamento: '22:00',
  dias_abertos: [0, 2, 3, 4, 5, 6],
  horario_provisorio: false,
  avaliacao_nota: '5,0',
  avaliacao_qtd: 9,
  instagram: '@cotidianapizzariadelivery',
  logo: '/fotos/padronizadas/logo-cotidiana.svg',
  logo_provisoria: false,
  aviso_provisorio: ''
};

export function normalizeData(raw) {
  const data = structuredClone(raw || {});
  data.negocio = data.negocio || 'Cotidiana Pizzaria Delivery';
  data.loja = { ...DEFAULT_LOJA, ...(data.loja || {}) };
  data.bordas_recheadas = (data.bordas_recheadas || []).map((b) => ({
    ...b,
    preco: Number(b.preco || 0),
    disponivel: b.disponivel !== false
  }));
  data.categorias = (data.categorias || []).map((cat) => ({
    ...cat,
    preco: Number(cat.preco || 0),
    itens: (cat.itens || []).map((item) => ({
      ...item,
      disponivel: item.disponivel !== false
    }))
  }));
  return data;
}

export async function loadCardapio() {
  // 1. Try local micro-server API first
  try {
    const res = await fetch('/api/cardapio', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json?.ok && json.data) {
        const normalized = normalizeData(json.data);
        localStorage.removeItem(STORAGE_KEY);
        return { mode: 'server', data: normalized };
      }
    }
  } catch {
    // Fall through to static mode
  }

  // 2. Static mode: check localStorage override first
  const cached = localStorage.getItem(STORAGE_KEY);
  if (cached) {
    try {
      return { mode: 'static', data: normalizeData(JSON.parse(cached)) };
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  // 3. Fallback: static JSON file
  const candidates = ['/dados/cardapio.json', '../../dados/cardapio.json'];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        return { mode: 'static', data: normalizeData(json) };
      }
    } catch {
      // try next
    }
  }

  throw new Error('Não foi possível carregar dados/cardapio.json.');
}

export async function saveCardapio(nextData) {
  const normalized = normalizeData(nextData);

  // Try server persistence first
  try {
    const res = await fetch('/api/cardapio', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: normalized })
    });
    if (res.ok) {
      const json = await res.json();
      localStorage.removeItem(STORAGE_KEY);
      localStorage.setItem(PROPOSAL_KEY, normalized.loja.proposta_ativa);
      notifySync();
      return { mode: 'server', savedAt: json.savedAt, data: normalized };
    }
  } catch {
    // Fall back to static storage
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  localStorage.setItem(PROPOSAL_KEY, normalized.loja.proposta_ativa);
  notifySync();
  return { mode: 'static', savedAt: new Date().toISOString(), data: normalized };
}

export function notifySync() {
  try {
    const ch = new BroadcastChannel('cotidiana_sync');
    ch.postMessage({ type: 'cardapio_updated', at: Date.now() });
    ch.close();
  } catch {
    // BroadcastChannel unsupported
  }
}

export function subscribeSync(callback) {
  let ch = null;
  try {
    ch = new BroadcastChannel('cotidiana_sync');
    ch.onmessage = (ev) => {
      if (ev?.data?.type === 'cardapio_updated') callback();
    };
  } catch {
    // ignore
  }
  const onStorage = (ev) => {
    if (ev.key === STORAGE_KEY || ev.key === PROPOSAL_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    if (ch) ch.close();
    window.removeEventListener('storage', onStorage);
  };
}

export function getActiveProposal(data) {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('proposta');
  if (PROPOSALS.some((p) => p.slug === fromQuery)) return fromQuery;
  const fromData = data?.loja?.proposta_ativa;
  if (PROPOSALS.some((p) => p.slug === fromData)) return fromData;
  const fromStorage = localStorage.getItem(PROPOSAL_KEY);
  if (PROPOSALS.some((p) => p.slug === fromStorage)) return fromStorage;
  return PROPOSALS[0].slug;
}

export function formatBRL(value) {
  return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
}

export function isSweetItem(item) {
  if (!item) return false;
  if (SWEET_CODES.has(String(item.codigo || '').trim())) return true;
  const lower = String(item.nome || '').toLowerCase();
  return SWEET_NAMES.some((n) => lower.includes(n));
}

export function getPhotoUrl(item, categoryName = '') {
  if (item?.foto && String(item.foto).trim()) return item.foto.trim();
  if (isSweetItem(item)) return '/fotos/padronizadas/pizza-doce.png';
  const cat = String(categoryName || '').toLowerCase();
  if (cat.includes('promocional')) return '/fotos/padronizadas/pizza-promocional.png';
  if (cat.includes('tradizionale')) return '/fotos/padronizadas/pizza-tradizionale.png';
  if (cat.includes('speciale')) return '/fotos/padronizadas/pizza-speciale.png';
  if (cat.includes('premium')) return '/fotos/padronizadas/pizza-premium.png';
  return '/fotos/padronizadas/pizza-tradizionale.png';
}

export function getAllAvailablePizzas(data) {
  const list = [];
  for (const cat of data?.categorias || []) {
    for (const item of cat.itens || []) {
      if (item.disponivel !== false) {
        list.push({
          ...item,
          categoriaNome: cat.nome,
          preco: Number(cat.preco || 0),
          fotoResolvida: getPhotoUrl(item, cat.nome)
        });
      }
    }
  }
  return list;
}

export function sanitizePhoneDigits(raw) {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export function isWhatsAppConfigured(loja) {
  const digits = sanitizePhoneDigits(loja?.whatsapp);
  return Boolean(digits && digits.length >= 12 && !loja?.whatsapp_provisorio);
}

export function getWhatsAppDirectUrl(loja) {
  const digits = sanitizePhoneDigits(loja?.whatsapp);
  return digits ? `https://wa.me/${digits}` : '';
}

export function getInstagramUrl(handle) {
  const clean = String(handle || '').trim().replace(/^@+/, '');
  return clean ? `https://instagram.com/${clean}` : '';
}

export function getTelHref(phone) {
  const digits = String(phone || '').replace(/\D+/g, '');
  return digits ? `tel:+55${digits}` : '';
}

function parseMinutes(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function getStoreStatus(loja, now = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const day = dayMap[parts.weekday] ?? now.getDay();
  const hour = Number(parts.hour === '24' ? 0 : parts.hour);
  const minute = Number(parts.minute || 0);
  const currentMin = hour * 60 + minute;

  const openDays = Array.isArray(loja?.dias_abertos) ? loja.dias_abertos : [0, 2, 3, 4, 5, 6];
  const openTime = loja?.horario_abertura || '17:00';
  const closeTime = loja?.horario_fechamento || '22:00';
  const openMin = parseMinutes(openTime) ?? 17 * 60;
  const closeMin = parseMinutes(closeTime) ?? 22 * 60;

  if (!openDays.includes(day)) {
    return {
      isOpen: false,
      label: 'Fechado agora',
      detail: `Segunda fechado • Abre terça às ${openTime}`
    };
  }

  if (currentMin >= openMin && currentMin < closeMin) {
    return {
      isOpen: true,
      label: 'Aberto agora',
      detail: `Pedidos até ${closeTime}`
    };
  }

  if (currentMin < openMin) {
    return {
      isOpen: false,
      label: 'Fechado agora',
      detail: `Abre hoje às ${openTime}`
    };
  }

  return {
    isOpen: false,
    label: 'Fechado agora',
    detail: `Horário: ${openTime}–${closeTime}`
  };
}

export function buildOrderSummary(cart, customer, data) {
  const lines = [];
  lines.push(`*Pedido — ${data?.negocio || 'Cotidiana Pizzaria Delivery'}*`);
  lines.push('');
  lines.push('*Itens do pedido:*');

  let subtotal = 0;
  cart.forEach((entry, idx) => {
    const unitPrice = Number(entry.basePrice || 0) + Number(entry.bordaPrice || 0);
    const lineTotal = unitPrice * Number(entry.qty || 1);
    subtotal += lineTotal;

    const flavorLabel = entry.secondFlavor
      ? `Meio a meio: #${entry.firstFlavor.codigo} ${entry.firstFlavor.nome} + #${entry.secondFlavor.codigo} ${entry.secondFlavor.nome}`
      : `#${entry.firstFlavor.codigo} ${entry.firstFlavor.nome}`;

    lines.push(`${idx + 1}. ${entry.qty}x ${flavorLabel} (${entry.categoryLabel}) — ${formatBRL(lineTotal)}`);
    if (entry.bordaName) {
      lines.push(`   • Borda recheada: ${entry.bordaName} (+${formatBRL(entry.bordaPrice)})`);
    }
    if (entry.obs) {
      lines.push(`   • Obs.: ${entry.obs}`);
    }
  });

  lines.push('');
  lines.push(`*Total estimado:* ${formatBRL(subtotal)}`);
  lines.push('');
  lines.push(`*Cliente:* ${customer.nome || 'Não informado'}`);
  if (customer.tipoEntrega === 'retirada') {
    lines.push('*Entrega:* Retirada no balcão');
  } else {
    lines.push(`*Endereço:* ${customer.endereco || 'A combinar'}`);
  }
  lines.push(`*Pagamento:* ${customer.pagamento || 'Pix'}`);
  if (customer.obsGeral) {
    lines.push(`*Observações:* ${customer.obsGeral}`);
  }

  const message = lines.join('\n');
  const configured = isWhatsAppConfigured(data?.loja);
  const phone = sanitizePhoneDigits(data?.loja?.whatsapp);
  const url = configured
    ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    : '';

  return { subtotal, message, configured, phone, url };
}
