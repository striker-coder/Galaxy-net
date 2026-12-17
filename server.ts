import express from 'express';
import type {Request, Response} from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12000;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.goog',
]);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIp(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();
  if (net.isIPv4(normalized)) {
    return isPrivateIpv4(normalized);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1' || /^0+:0+:0+:0+:0+:0+:0+:[01]$/.test(normalized)) {
      return true;
    }
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // fc00::/7 ULA
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // fe80::/10 link-local
    }
    if (normalized.startsWith('ff')) return true; // multicast
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7);
      if (net.isIPv4(mapped)) return isPrivateIpv4(mapped);
      const hexParts = mapped.split(':');
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16);
        const lo = parseInt(hexParts[1], 16);
        if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
          const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
          return isPrivateIpv4(ipv4);
        }
      }
      return true;
    }
    return false;
  }
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid web address.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Embedded credentials in URLs are not permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) {
    throw new Error('Access to local or internal network hosts is restricted.');
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Access to private or loopback IP addresses is restricted.');
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, {all: true, verbatim: true});
    if (!records || records.length === 0) {
      throw new Error('Domain could not be resolved.');
    }
    for (const record of records) {
      if (isPrivateIp(record.address)) {
        throw new Error('Target resolves to a restricted private network address.');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('restricted')) {
      throw err;
    }
    throw new Error(`Unable to resolve host "${host}".`);
  }

  return parsed;
}

function resolveRelativeUrl(candidate: string, baseUrl: string): string | null {
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.startsWith('#') || /^data:/i.test(trimmed) || /^blob:/i.test(trimmed) || /^mailto:/i.test(trimmed) || /^tel:/i.test(trimmed)) {
    return null;
  }
  if (/^javascript:/i.test(trimmed) || /^vbscript:/i.test(trimmed)) {
    return 'javascript:void(0)';
  }
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

function toProxyUrl(targetUrl: string, mode: string): string {
  const modeParam = mode === 'reader' ? '&mode=reader' : '';
  return `/api/proxy?url=${encodeURIComponent(targetUrl)}${modeParam}`;
}

function rewriteCss(css: string, baseUrl: string): string {
  let updated = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (full, quote: string, rawRef: string) => {
    const resolved = resolveRelativeUrl(rawRef, baseUrl);
    if (!resolved || resolved === 'javascript:void(0)') {
      return full;
    }
    return `url(${quote}${toProxyUrl(resolved, 'standard')}${quote})`;
  });

  updated = updated.replace(/@import\s+(['"])([^'"]+)\1/gi, (full, quote: string, rawRef: string) => {
    const resolved = resolveRelativeUrl(rawRef, baseUrl);
    if (!resolved || resolved === 'javascript:void(0)') {
      return full;
    }
    return `@import ${quote}${toProxyUrl(resolved, 'standard')}${quote}`;
  });

  return updated;
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function rewriteHtml(html: string, finalUrl: string, mode: string): string {
  let doc = html;

  // Strip CSP / X-Frame-Options meta tags that block rendering
  doc = doc.replace(/<meta\b[^>]*http-equiv\s*=\s*(['"]?)(?:content-security-policy|x-frame-options)\1[^>]*>/gi, '');

  if (mode === 'reader') {
    doc = doc.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    doc = doc.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  // Rewrite inline <style> blocks
  doc = doc.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, open: string, body: string, close: string) => {
    return `${open}${rewriteCss(body, finalUrl)}${close}`;
  });

  // Rewrite srcset attributes
  doc = doc.replace(/\bsrcset\s*=\s*(["'])([\s\S]*?)\1/gi, (_m, quote: string, list: string) => {
    const rewritten = list
      .split(',')
      .map((entry) => {
        const parts = entry.trim().split(/\s+/);
        if (!parts[0]) return entry;
        const resolved = resolveRelativeUrl(parts[0], finalUrl);
        if (!resolved || resolved === 'javascript:void(0)') return entry;
        parts[0] = toProxyUrl(resolved, 'standard');
        return parts.join(' ');
      })
      .join(', ');
    return `srcset=${quote}${rewritten}${quote}`;
  });

  // Rewrite href, src, action, poster, data-src attributes
  doc = doc.replace(/\b(href|src|action|poster|data-src)\s*=\s*(["'])([\s\S]*?)\2/gi, (full, attr: string, quote: string, val: string) => {
    const lowerAttr = attr.toLowerCase();
    const resolved = resolveRelativeUrl(val, finalUrl);
    if (!resolved) {
      return full;
    }
    if (resolved === 'javascript:void(0)') {
      return `${attr}=${quote}#${quote}`;
    }
    if (lowerAttr === 'href') {
      return `${attr}=${quote}${toProxyUrl(resolved, mode)}${quote}`;
    }
    return `${attr}=${quote}${toProxyUrl(resolved, 'standard')}${quote}`;
  });

  // Rewrite unquoted href/src attributes occasionally found in legacy HTML
  doc = doc.replace(/\b(href|src)\s*=\s*([^\s"'=<>`]+)/gi, (full, attr: string, val: string) => {
    if (val.startsWith('/api/proxy')) return full;
    const resolved = resolveRelativeUrl(val, finalUrl);
    if (!resolved || resolved === 'javascript:void(0)') return full;
    return `${attr}="${toProxyUrl(resolved, attr.toLowerCase() === 'href' ? mode : 'standard')}"`;
  });

  const bridgePayload = JSON.stringify({
    finalUrl,
    mode,
  }).replace(/</g, '\\u003c');

  const bridgeScript = `
<script data-void-bridge="1">
(function() {
  var VOID_META = ${bridgePayload};
  function sendMeta() {
    try {
      var iconEl = document.querySelector('link[rel~="icon"]');
      window.parent.postMessage({
        type: 'void-meta',
        url: VOID_META.finalUrl,
        title: document.title || VOID_META.finalUrl,
        favicon: iconEl ? iconEl.getAttribute('href') : ''
      }, '*');
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', sendMeta);
  } else {
    sendMeta();
  }
  window.addEventListener('load', sendMeta);

  function extractTargetUrl(rawHref) {
    if (!rawHref) return null;
    try {
      var parsed = new URL(rawHref, window.location.href);
      if (parsed.pathname === '/api/proxy' && parsed.searchParams.has('url')) {
        return parsed.searchParams.get('url');
      }
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        if (parsed.origin === window.location.origin) {
          return new URL(parsed.pathname + parsed.search + parsed.hash, VOID_META.finalUrl).toString();
        }
        return parsed.toString();
      }
    } catch (e) {}
    return null;
  }

  document.addEventListener('click', function(ev) {
    var el = ev.target;
    while (el && el.tagName !== 'A') {
      el = el.parentElement;
    }
    if (!el) return;
    var href = el.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    var targetUrl = extractTargetUrl(href);
    if (targetUrl) {
      ev.preventDefault();
      window.parent.postMessage({ type: 'void-navigate', url: targetUrl }, '*');
    }
  }, true);

  document.addEventListener('submit', function(ev) {
    var form = ev.target;
    if (!form || form.tagName !== 'FORM') return;
    var method = (form.getAttribute('method') || 'GET').toUpperCase();
    var rawAction = form.getAttribute('action') || VOID_META.finalUrl;
    var actionTarget = extractTargetUrl(rawAction) || VOID_META.finalUrl;
    if (method === 'GET') {
      ev.preventDefault();
      try {
        var dest = new URL(actionTarget);
        var fd = new FormData(form);
        fd.forEach(function(value, key) {
          if (typeof value === 'string') {
            dest.searchParams.append(key, value);
          }
        });
        window.parent.postMessage({ type: 'void-navigate', url: dest.toString() }, '*');
      } catch (e) {}
    }
  }, true);
})();
</script>`;

  if (/<\/body>/i.test(doc)) {
    doc = doc.replace(/<\/body>/i, `${bridgeScript}</body>`);
  } else {
    doc += bridgeScript;
  }

  return doc;
}

function renderProxyErrorPage(targetUrl: string, message: string): string {
  const safeUrl = escapeHtmlAttr(targetUrl);
  const safeMsg = escapeHtmlAttr(message);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Unable to reach page · Void Network</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #07070A;
      color: #F4F5F8;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 24px;
    }
    .panel {
      max-width: 520px;
      width: 100%;
      background: #0E0F14;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 14px;
      padding: 28px;
    }
    h1 { font-size: 20px; margin: 0 0 8px; font-weight: 600; }
    p { font-size: 14px; color: #9CA3AF; line-height: 1.6; margin: 0 0 16px; }
    .url {
      font-family: monospace;
      font-size: 12px;
      color: #C4B5FD;
      background: #151720;
      padding: 10px 12px;
      border-radius: 8px;
      word-break: break-all;
      margin-bottom: 18px;
    }
  </style>
</head>
<body>
  <div class="panel">
    <h1>Connection could not be completed</h1>
    <p>${safeMsg}</p>
    <div class="url">${safeUrl}</div>
    <p style="margin-bottom:0;font-size:12px;color:#6B7280;">Try toggling Safe Reader mode in the address bar or check that the destination address is reachable.</p>
  </div>
</body>
</html>`;
}

async function fetchWithValidatedRedirects(initialUrl: string): Promise<{response: globalThis.Response; finalUrl: string}> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const validated = await validatePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const upstream = await fetch(validated.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,text/css,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        if (!location) {
          return {response: upstream, finalUrl: validated.toString()};
        }
        currentUrl = new URL(location, validated).toString();
        continue;
      }

      return {response: upstream, finalUrl: validated.toString()};
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects from destination host.');
}

async function readLimitedBuffer(response: globalThis.Response): Promise<Buffer> {
  if (!response.body) {
    return Buffer.alloc(0);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error('Remote resource exceeds the 10 MB proxy limit.');
      }
      chunks.push(value);
    }
  }

  return Buffer.concat(chunks);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  app.get('/api/proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const mode = req.query.mode === 'reader' ? 'reader' : 'standard';

    if (!rawUrl) {
      res.status(400).json({error: 'Missing url parameter.'});
      return;
    }

    try {
      const {response: upstream, finalUrl} = await fetchWithValidatedRedirects(rawUrl);
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      const bodyBuffer = await readLimitedBuffer(upstream);

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('X-Void-Final-Url', finalUrl);
      res.setHeader('Cache-Control', 'no-store');

      if (contentType.includes('text/html') || contentType.includes('application/xhtml+xml')) {
        const htmlText = bodyBuffer.toString('utf-8');
        const rewritten = rewriteHtml(htmlText, finalUrl, mode);
        res.status(upstream.status);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(rewritten);
        return;
      }

      if (contentType.includes('text/css')) {
        const cssText = bodyBuffer.toString('utf-8');
        const rewrittenCss = rewriteCss(cssText, finalUrl);
        res.status(upstream.status);
        res.setHeader('Content-Type', 'text/css; charset=utf-8');
        res.send(rewrittenCss);
        return;
      }

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.send(bodyBuffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected proxy error.';
      const wantsHtml = (req.headers.accept || '').includes('text/html') || req.query.frame === '1';
      if (wantsHtml) {
        res.status(502).setHeader('Content-Type', 'text/html; charset=utf-8').send(renderProxyErrorPage(rawUrl, message));
        return;
      }
      res.status(502).json({error: message});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Void Network server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Void Network server:', err);
  process.exit(1);
});
