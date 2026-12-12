import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function isDisallowedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (
    lower === 'localhost' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31)
    ) {
      return true;
    }
  }
  return false;
}

function normalizeUrl(raw: string): URL {
  const trimmed = raw.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProtocol);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are supported.');
  }
  if (isDisallowedHost(parsed.hostname)) {
    throw new Error('Private or local network URLs cannot be inspected.');
  }
  return parsed;
}

function extractAttr(tag: string, attrName: string): string | null {
  const regex = new RegExp(`${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = regex.exec(tag);
  return match ? (match[1] ?? match[2] ?? match[3] ?? '').trim() : null;
}

function extractMetaContent(html: string, nameOrProp: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const name = extractAttr(tag, 'name')?.toLowerCase();
    const prop = extractAttr(tag, 'property')?.toLowerCase();
    if (name === nameOrProp.toLowerCase() || prop === nameOrProp.toLowerCase()) {
      const content = extractAttr(tag, 'content');
      if (content) return content;
    }
  }
  return null;
}

function extractLinkHref(html: string, relTarget: string): string | null {
  const tags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const rel = extractAttr(tag, 'rel')?.toLowerCase() ?? '';
    const tokens = rel.split(/\s+/);
    if (tokens.includes(relTarget.toLowerCase())) {
      const href = extractAttr(tag, 'href');
      if (href) return href;
    }
  }
  return null;
}

function extractTitle(html: string): string | null {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match ? match[1].replace(/\s+/g, ' ').trim() : null;
}

async function fetchAsDataUrl(targetUrl: string): Promise<string | null> {
  try {
    const parsed = normalizeUrl(targetUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: {'User-Agent': 'Mozilla/5.0 APKForgeInspector/1.0'},
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || 'image/png').split(';')[0].trim();
    if (!contentType.startsWith('image/')) return null;
    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength > 2 * 1024 * 1024) return null;
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return `data:${contentType};base64,${base64}`;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/inspect', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).json({error: 'Missing url query parameter.'});
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = normalizeUrl(rawUrl);
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : 'Invalid URL.'});
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const htmlRes = await fetch(parsedUrl.toString(), {
        signal: controller.signal,
        redirect: 'follow',
        headers: {'User-Agent': 'Mozilla/5.0 APKForgeInspector/1.0'},
      });
      clearTimeout(timeout);

      if (!htmlRes.ok) {
        res.status(502).json({
          error: `Remote server returned HTTP ${htmlRes.status}.`,
        });
        return;
      }

      const finalUrl = htmlRes.url || parsedUrl.toString();
      const html = (await htmlRes.text()).slice(0, 250000);

      const pageTitle = extractTitle(html) || parsedUrl.hostname;
      const metaDesc =
        extractMetaContent(html, 'description') ||
        extractMetaContent(html, 'og:description') ||
        '';
      const metaTheme = extractMetaContent(html, 'theme-color') || '#141c17';
      const appleTitle = extractMetaContent(html, 'apple-mobile-web-app-title');
      const manifestHref = extractLinkHref(html, 'manifest');
      const iconHref =
        extractLinkHref(html, 'icon') ||
        extractLinkHref(html, 'apple-touch-icon') ||
        '/favicon.ico';

      let manifestData: Record<string, unknown> | null = null;
      let manifestUrl: string | null = null;

      if (manifestHref) {
        try {
          manifestUrl = new URL(manifestHref, finalUrl).toString();
          const mRes = await fetch(manifestUrl, {
            headers: {'User-Agent': 'Mozilla/5.0 APKForgeInspector/1.0'},
          });
          if (mRes.ok) {
            manifestData = (await mRes.json()) as Record<string, unknown>;
          }
        } catch {
          manifestData = null;
        }
      }

      const manifestIcons = Array.isArray(manifestData?.icons)
        ? (manifestData.icons as Array<{src: string; sizes?: string; type?: string; purpose?: string}>)
            .filter((item) => item && typeof item.src === 'string')
            .map((item) => ({
              src: new URL(item.src, manifestUrl || finalUrl).toString(),
              sizes: item.sizes || 'any',
              type: item.type,
              purpose: item.purpose,
            }))
        : [];

      const preferredIconCandidates: string[] = [];
      if (iconHref) {
        try {
          preferredIconCandidates.push(new URL(iconHref, finalUrl).toString());
        } catch {
          // ignore invalid relative icon href
        }
      }
      const png512 = manifestIcons.find((i) => i.sizes.includes('512') && i.purpose !== 'maskable');
      const png192 = manifestIcons.find((i) => i.sizes.includes('192'));
      if (png512) preferredIconCandidates.unshift(png512.src);
      else if (png192) preferredIconCandidates.unshift(png192.src);

      let resolvedIconUrl: string | null = null;
      let iconDataUrl: string | null = null;
      for (const candidate of preferredIconCandidates) {
        const fetched = await fetchAsDataUrl(candidate);
        if (fetched) {
          resolvedIconUrl = candidate;
          iconDataUrl = fetched;
          break;
        }
      }

      const rawOrientation = String(manifestData?.orientation || '').toLowerCase();
      const orientation = rawOrientation.includes('landscape')
        ? 'landscape'
        : rawOrientation.includes('portrait')
          ? 'portrait'
          : 'sensor';

      const rawDisplay = String(manifestData?.display || '').toLowerCase();
      const display = rawDisplay === 'fullscreen' ? 'fullscreen' : 'standalone';

      const manifestName =
        typeof manifestData?.name === 'string' && manifestData.name.trim()
          ? manifestData.name.trim()
          : pageTitle;
      const manifestShort =
        typeof manifestData?.short_name === 'string' && manifestData.short_name.trim()
          ? manifestData.short_name.trim()
          : appleTitle || manifestName.split(/[—\-|:]/)[0].trim().slice(0, 12);

      res.json({
        url: rawUrl,
        finalUrl,
        title: manifestName,
        shortName: manifestShort,
        description:
          (typeof manifestData?.description === 'string' && manifestData.description.trim()) ||
          metaDesc,
        themeColor:
          (typeof manifestData?.theme_color === 'string' && manifestData.theme_color) ||
          metaTheme,
        backgroundColor:
          (typeof manifestData?.background_color === 'string' && manifestData.background_color) ||
          metaTheme,
        orientation,
        display,
        manifestUrl,
        iconUrl: resolvedIconUrl,
        iconDataUrl,
        hasManifest: Boolean(manifestData),
        hasServiceWorkerHint: /serviceWorker|registerSW|sw\.js|workbox/i.test(html),
        manifestIcons,
        inspectedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? `Failed to inspect URL: ${err.message}`
            : 'Failed to inspect target URL.',
      });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`APK Forge server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
