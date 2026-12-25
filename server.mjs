import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = __dirname;
const DATA_FILE = path.join(ROOT_DIR, 'dados', 'cardapio.json');
const FOTOS_DIR = path.join(ROOT_DIR, 'fotos');
const PADRONIZADAS_DIR = path.join(FOTOS_DIR, 'padronizadas');
const SITE_DIR = path.join(ROOT_DIR, 'site');

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

async function readBody(req, maxBytes = 8 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readCardapio() {
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function validateCardapio(data) {
  if (!data || typeof data !== 'object') return 'Objeto JSON inválido.';
  if (!Array.isArray(data.categorias)) return 'Campo "categorias" deve ser uma lista.';
  if (!Array.isArray(data.bordas_recheadas)) return 'Campo "bordas_recheadas" deve ser uma lista.';
  for (const cat of data.categorias) {
    if (!cat.nome || typeof cat.preco !== 'number' || Number.isNaN(cat.preco) || cat.preco < 0) {
      return `Categoria inválida: ${cat?.nome || 'sem nome'}`;
    }
    if (!Array.isArray(cat.itens)) return `Itens inválidos na categoria ${cat.nome}`;
  }
  return null;
}

function resolveSafePath(baseDir, relPath) {
  const cleanRel = decodeURIComponent(relPath.split('?')[0]).replace(/^\/+/, '');
  const resolved = path.resolve(baseDir, cleanRel);
  if (resolved !== baseDir && !resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

async function serveStatic(res, filePath) {
  try {
    let target = filePath;
    const stat = await fs.stat(target);
    if (stat.isDirectory()) {
      target = path.join(target, 'index.html');
    }
    const ext = path.extname(target).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const content = await fs.readFile(target);
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': 'no-store, must-revalidate'
    });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Arquivo não encontrado');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, mode: 'server' });
    }

    if (pathname === '/api/cardapio' && req.method === 'GET') {
      const data = await readCardapio();
      return sendJson(res, 200, { ok: true, mode: 'server', data });
    }

    if (pathname === '/api/cardapio' && req.method === 'PUT') {
      const bodyStr = await readBody(req);
      const payload = JSON.parse(bodyStr);
      const nextData = payload?.data ?? payload;
      const err = validateCardapio(nextData);
      if (err) return sendJson(res, 400, { ok: false, error: err });

      await fs.writeFile(DATA_FILE, JSON.stringify(nextData, null, 2) + '\n', 'utf8');
      return sendJson(res, 200, {
        ok: true,
        mode: 'server',
        savedAt: new Date().toISOString()
      });
    }

    if (pathname === '/api/fotos' && req.method === 'GET') {
      await fs.mkdir(PADRONIZADAS_DIR, { recursive: true });
      const entries = await fs.readdir(PADRONIZADAS_DIR, { withFileTypes: true });
      const fotos = entries
        .filter((e) => e.isFile() && /\.(png|jpe?g|webp|svg)$/i.test(e.name))
        .map((e) => `/fotos/padronizadas/${e.name}`)
        .sort();
      return sendJson(res, 200, { ok: true, fotos });
    }

    if (pathname === '/api/upload-foto' && req.method === 'POST') {
      const bodyStr = await readBody(req, 10 * 1024 * 1024);
      const { filename, dataUrl } = JSON.parse(bodyStr || '{}');
      if (!dataUrl || typeof dataUrl !== 'string') {
        return sendJson(res, 400, { ok: false, error: 'Imagem inválida.' });
      }
      const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|svg\+xml));base64,(.+)$/i);
      if (!match) {
        return sendJson(res, 400, { ok: false, error: 'Formato não suportado. Use PNG, JPG, WEBP ou SVG.' });
      }
      const mime = match[1].toLowerCase();
      const extMap = {
        'image/png': '.png',
        'image/jpeg': '.jpg',
        'image/jpg': '.jpg',
        'image/webp': '.webp',
        'image/svg+xml': '.svg'
      };
      const ext = extMap[mime] || '.png';
      const base = (filename || 'foto')
        .replace(/\.[^/.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'foto';
      const outName = `upload-${Date.now()}-${base}${ext}`;
      const outPath = path.join(PADRONIZADAS_DIR, outName);
      await fs.mkdir(PADRONIZADAS_DIR, { recursive: true });
      await fs.writeFile(outPath, Buffer.from(match[2], 'base64'));
      return sendJson(res, 200, { ok: true, path: `/fotos/padronizadas/${outName}` });
    }

    // Root route: redirects to active proposal from cardapio.json (or index router)
    if (pathname === '/' || pathname === '/index.html') {
      return serveStatic(res, path.join(SITE_DIR, 'index.html'));
    }

    if (pathname === '/dados/cardapio.json') {
      return serveStatic(res, DATA_FILE);
    }

    if (pathname.startsWith('/fotos/')) {
      const target = resolveSafePath(FOTOS_DIR, pathname.slice('/fotos/'.length));
      if (!target) {
        res.writeHead(403);
        return res.end('Acesso negado');
      }
      return serveStatic(res, target);
    }

    if (pathname.startsWith('/site/')) {
      const target = resolveSafePath(SITE_DIR, pathname.slice('/site/'.length));
      if (!target) {
        res.writeHead(403);
        return res.end('Acesso negado');
      }
      return serveStatic(res, target);
    }

    // Clean short aliases (/proposta-1-forno-escuro/, /painel/, /shared/)
    const target = resolveSafePath(SITE_DIR, pathname);
    if (!target) {
      res.writeHead(403);
      return res.end('Acesso negado');
    }
    return serveStatic(res, target);
  } catch (err) {
    if (err?.message === 'PAYLOAD_TOO_LARGE') {
      return sendJson(res, 413, { ok: false, error: 'Arquivo muito grande (máx 8MB).' });
    }
    return sendJson(res, 500, { ok: false, error: 'Erro interno do servidor.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Cotidiana Pizzaria rodando em http://localhost:${PORT}`);
});
