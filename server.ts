import dns from 'node:dns/promises';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  extractRecipeFromHtml,
  isPrivateOrLocalHostname,
  validateImportUrl,
} from './src/lib/recipeImport.ts';

const PORT = Number(process.env.PORT || 3000);
const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 2 * 1024 * 1024;

async function ensurePublicResolution(hostname: string): Promise<boolean> {
  if (isPrivateOrLocalHostname(hostname)) return false;
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0) return false;
    return records.every((rec) => !isPrivateOrLocalHostname(rec.address));
  } catch {
    return false;
  }
}

async function readResponseWithLimit(response: Response, limitBytes: number): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    if (text.length > limitBytes) {
      throw new Error('RESPONSE_TOO_LARGE');
    }
    return text;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > limitBytes) {
          await reader.cancel();
          throw new Error('RESPONSE_TOO_LARGE');
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

async function fetchRecipeHtmlSafely(initialUrl: URL): Promise<{ html: string; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const isPublic = await ensurePublicResolution(currentUrl.hostname);
    if (!isPublic) {
      throw new Error('BLOCKED_HOST');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'CupboardAndCrumbRecipeImporter/1.0 (+https://cupboard-crumb.ai.studio)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      });
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || hop === MAX_REDIRECTS) {
        throw new Error('TOO_MANY_REDIRECTS');
      }
      const nextParsed = new URL(location, currentUrl);
      const checked = validateImportUrl(nextParsed.toString());
      if (!checked.valid) {
        throw new Error('BLOCKED_HOST');
      }
      currentUrl = checked.url;
      continue;
    }

    if (!response.ok) {
      if (response.status === 404) throw new Error('NOT_FOUND');
      if (response.status === 401 || response.status === 403) throw new Error('FORBIDDEN_SITE');
      throw new Error(`HTTP_${response.status}`);
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      throw new Error('UNSUPPORTED_CONTENT');
    }

    const html = await readResponseWithLimit(response, MAX_BODY_BYTES);
    return { html, finalUrl: currentUrl.toString() };
  }

  throw new Error('TOO_MANY_REDIRECTS');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/import-recipe', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const validation = validateImportUrl(rawUrl);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const { html, finalUrl } = await fetchRecipeHtmlSafely(validation.url);
      const extracted = extractRecipeFromHtml(html, finalUrl);
      if (!extracted) {
        res.status(422).json({
          error: 'Could not find a recipe on that page. Try a link from a recipe blog or enter it manually.',
        });
        return;
      }
      res.json({ recipe: extracted });
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (err instanceof Error && err.name === 'AbortError') {
        res.status(504).json({ error: 'That website took too long to respond. Please try again.' });
        return;
      }
      if (code === 'BLOCKED_HOST') {
        res.status(400).json({ error: 'That web address cannot be imported for security reasons.' });
        return;
      }
      if (code === 'NOT_FOUND') {
        res.status(404).json({ error: 'That recipe page could not be found (404).' });
        return;
      }
      if (code === 'FORBIDDEN_SITE') {
        res.status(403).json({
          error: 'That website blocked automatic reading. You can paste the ingredients and steps manually instead.',
        });
        return;
      }
      if (code === 'UNSUPPORTED_CONTENT') {
        res.status(422).json({ error: 'That link does not point to a readable web page.' });
        return;
      }
      if (code === 'RESPONSE_TOO_LARGE') {
        res.status(413).json({ error: 'That page is too large to import automatically.' });
        return;
      }
      if (code === 'TOO_MANY_REDIRECTS') {
        res.status(422).json({ error: 'That link redirected too many times.' });
        return;
      }
      res.status(502).json({
        error: 'Could not fetch that recipe page right now. Check the URL or enter the recipe manually.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cupboard & Crumb running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
