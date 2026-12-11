import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { handleCrdGatewayGet, handleCrdGatewayPost } from './api/_lib/crdGateway.js';
import {
  handleGatewayDispatchPost,
  handleGatewayLoginPost,
  handleGatewayLogoutPost,
  handleGatewaySessionGet,
} from './api/_lib/gatewaySession.js';
import { handleGeminiChatPost, handleGeminiHealthGet } from './api/_lib/geminiService.js';
import { handleHealthGet } from './api/_lib/healthService.js';
import { handleProjectExportGet } from './api/_lib/projectExportService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_BODY_BYTES = 4 * 1024 * 1024;

type WebRouteHandler = (request: Request) => Promise<Response>;

async function readRawRequestBody(req: express.Request, maxBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }

  return Buffer.concat(chunks);
}

function toWebHeaders(req: express.Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(key, item);
      }
    } else {
      headers.set(key, value);
    }
  }
  return headers;
}

function mountWebHandler(
  app: express.Express,
  method: 'get' | 'post',
  routePath: string,
  handler: WebRouteHandler
) {
  app[method](routePath, async (req, res) => {
    try {
      const proto =
        String(req.headers['x-forwarded-proto'] || '').split(',')[0]?.trim() ||
        req.protocol ||
        'http';
      const host = req.get('host') || `127.0.0.1:${PORT}`;
      const requestUrl = `${proto}://${host}${req.originalUrl}`;
      const headers = toWebHeaders(req);

      const init: RequestInit = {
        method: req.method,
        headers,
      };

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const rawBody = await readRawRequestBody(req, MAX_BODY_BYTES);
        if (rawBody.length > 0) {
          init.body = new Uint8Array(rawBody);
        }
      }

      const webRes = await handler(new Request(requestUrl, init));

      const setCookies =
        typeof webRes.headers.getSetCookie === 'function' ? webRes.headers.getSetCookie() : [];
      webRes.headers.forEach((value, key) => {
        if (key.toLowerCase() === 'set-cookie') return;
        res.setHeader(key, value);
      });
      if (setCookies.length > 0) {
        res.setHeader('Set-Cookie', setCookies);
      }

      const bodyBuffer = Buffer.from(await webRes.arrayBuffer());
      res.status(webRes.status).send(bodyBuffer);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        res.status(413).json({ error: 'Request payload exceeds 4MB limit' });
        return;
      }
      console.error(`[${req.method} ${routePath}] Server adapter error:`, err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
}

export async function createApp(): Promise<express.Express> {
  const app = express();
  app.set('trust proxy', 1);

  // Unified Vercel-compatible Web API routes
  mountWebHandler(app, 'get', '/api/health', handleHealthGet);
  mountWebHandler(app, 'get', '/api/crd-gateway', () => handleCrdGatewayGet());
  mountWebHandler(app, 'post', '/api/crd-gateway', handleCrdGatewayPost);

  mountWebHandler(app, 'get', '/api/gateway/session', handleGatewaySessionGet);
  mountWebHandler(app, 'post', '/api/gateway/login', handleGatewayLoginPost);
  mountWebHandler(app, 'post', '/api/gateway/logout', handleGatewayLogoutPost);
  mountWebHandler(app, 'post', '/api/gateway/dispatch', handleGatewayDispatchPost);

  mountWebHandler(app, 'get', '/api/gemini/health', handleGeminiHealthGet);
  mountWebHandler(app, 'post', '/api/gemini/chat', handleGeminiChatPost);
  mountWebHandler(app, 'get', '/api/project-export', () => handleProjectExportGet());

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app;
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`CRD WEB Express + Vite server running on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
