import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import worker from '../worker/index.js';
import { readConfig } from './local-config.mjs';
import { modelService } from './model-service.mjs';
import { publicResponse } from './public-response.mjs';

export function createStudioServer(settings) {
  const { origin, loadConfig = readConfig, previewAssets = false } = settings;
  const headers = {
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
    'x-frame-options': 'DENY',
  };
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, origin);
      // Trust only the explicitly configured public origin, never proxy headers.
      if (url.origin !== origin) {
        res.writeHead(400, headers);
        res.end('Invalid URL');
        return;
      }
      const readOnly = ['GET', 'HEAD'].includes(req.method);
      if (
        previewAssets &&
        readOnly &&
        /^\/assets\/earrings-(commercial|signature|art)\.jpg$/.test(url.pathname)
      ) {
        try {
          const bytes = await readFile(new URL('..' + url.pathname, import.meta.url));
          res.writeHead(200, { ...headers, 'content-type': 'image/jpeg', 'content-length': bytes.length });
          res.end(req.method === 'HEAD' ? undefined : bytes);
        } catch {
          res.writeHead(404, headers);
          res.end('Not found');
        }
        return;
      }
      if (url.pathname === '/api/config') {
        res.writeHead(403, { ...headers, 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: '公开版不提供网页模型配置，请由管理员在服务器编辑 .env.local。' }));
        return;
      }
      if (!readOnly && req.headers.origin !== origin) {
        res.writeHead(403, { ...headers, 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: '请求来源不匹配，请检查 PUBLIC_ORIGIN。' }));
        return;
      }
      if (
        ![
          '/',
          '/api/status',
          '/api/collection',
          '/api/directions',
          '/api/interpret',
          '/api/generate',
        ].includes(url.pathname)
      ) {
        res.writeHead(404, headers);
        res.end('Not found');
        return;
      }
      if (url.pathname === '/' && !readOnly) {
        res.writeHead(405, headers);
        res.end('Method not allowed');
        return;
      }
      if (url.pathname === '/') {
        const page = await worker.fetch(new Request(url));
        res.writeHead(page.status, { ...Object.fromEntries(page.headers), ...headers });
        res.end(req.method === 'HEAD' ? undefined : await page.text());
        return;
      }
      if (url.pathname === '/api/status' ? !readOnly : req.method !== 'POST') {
        res.writeHead(405, headers);
        res.end('Method not allowed');
        return;
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 33000000) {
          res.writeHead(413, { ...headers, 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: '请求过大，请缩小参考图。' }));
          return;
        }
        chunks.push(chunk);
      }
      const request = new Request(url, {
        method: readOnly ? 'GET' : 'POST',
        headers: req.headers,
        ...(readOnly ? {} : { body: Buffer.concat(chunks) }),
      });
      const config = await loadConfig();
      const response = await publicResponse(await modelService(request, config), config);
      const content = req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer());
      res.writeHead(response.status, { ...Object.fromEntries(response.headers), ...headers });
      res.end(content);
    } catch {
      if (!res.headersSent) res.writeHead(500, { ...headers, 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: '工作台服务异常，请联系管理员。' }));
    }
  });
}
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  const config = await readConfig(),
    port = Number(process.env.PORT || config.PORT || 11144),
    host = process.env.HOST || config.HOST || '127.0.0.1';
  const publicURL = new URL(process.env.PUBLIC_ORIGIN || config.PUBLIC_ORIGIN || 'http://localhost:' + port);
  if (
    !['http:', 'https:'].includes(publicURL.protocol) ||
    publicURL.username ||
    publicURL.password ||
    publicURL.pathname !== '/' ||
    publicURL.search ||
    publicURL.hash
  )
    throw new Error('PUBLIC_ORIGIN must be a plain HTTP(S) origin.');
  const server = createStudioServer({ origin: publicURL.origin });
  server.requestTimeout = 120000;
  server.on('error', () => {
    console.error('Cannot start server. Check HOST / PORT or whether the port is already used.');
    process.exitCode = 1;
  });
  server.listen(port, host, () =>
    console.log('Jewelry Studio: ' + publicURL.origin + ' (public access, server-only model settings)'),
  );
}
