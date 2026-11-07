import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { POST as chefPost, GET as chefGet } from './api/chef.js';

/**
 * Local Vite middleware adapter for Vercel Serverless Function (/api/chef)
 * Ensures local `vite` and `vite preview` execute the exact same serverless handler.
 */
function vercelApiAdapter() {
  const MAX_BODY_BYTES = 16384;

  const attachMiddleware = (middlewares) => {
    middlewares.use('/api/chef', async (req, res) => {
      try {
        if (req.method === 'GET') {
          const webRes = await chefGet();
          const text = await webRes.text();
          res.statusCode = webRes.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(text);
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed' }));
          return;
        }

        let rawBody = '';
        let byteCount = 0;
        for await (const chunk of req) {
          byteCount += chunk.length;
          if (byteCount > MAX_BODY_BYTES) {
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Payload too large (max 16 KB)' }));
            return;
          }
          rawBody += chunk;
        }

        const webReq = new Request('http://localhost/api/chef', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-real-ip': req.socket?.remoteAddress || '127.0.0.1'
          },
          body: rawBody || '{}'
        });

        const webRes = await chefPost(webReq);
        const text = await webRes.text();
        res.statusCode = webRes.status;
        res.setHeader('Content-Type', 'application/json');
        res.end(text);
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
  };

  return {
    name: 'vercel-api-local-adapter',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), vercelApiAdapter()],
  build: {
    minify: 'esbuild',
    target: 'esnext',
    cssMinify: true
  }
});
