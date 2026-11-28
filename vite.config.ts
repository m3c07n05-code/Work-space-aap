import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import {defineConfig} from 'vite';

function projectExportPlugin() {
  return {
    name: 'project-export-plugin',
    configureServer(server: any) {
      server.middlewares.use(async (req: any, res: any, next: any) => {
        if (req.url?.startsWith('/api/project-export')) {
          try {
            const rootDir = process.cwd();
            const ignored = ['node_modules', '.git', 'dist', '.aistudio', 'bun.lock'];
            
            function collectFiles(dir: string, base: string = ''): Array<{ path: string; content: string; isBinary: boolean; size: number }> {
              let results: Array<{ path: string; content: string; isBinary: boolean; size: number }> = [];
              const list = fs.readdirSync(dir);
              for (const item of list) {
                if (ignored.includes(item)) continue;
                if (item.startsWith('test_') || item === 'natee_transparent_v1.png') continue;
                const fullPath = path.join(dir, item);
                const relPath = path.join(base, item).replace(/\\/g, '/');
                const stat = fs.statSync(fullPath);
                if (stat.isDirectory()) {
                  results = results.concat(collectFiles(fullPath, relPath));
                } else {
                  const ext = path.extname(item).toLowerCase();
                  const isBinary = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.woff', '.woff2'].includes(ext);
                  const content = isBinary 
                    ? fs.readFileSync(fullPath).toString('base64')
                    : fs.readFileSync(fullPath, 'utf8');
                  results.push({ path: relPath, content, isBinary, size: stat.size });
                }
              }
              return results;
            }

            const files = collectFiles(rootDir);
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ files, total: files.length, timestamp: new Date().toISOString() }));
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        next();
      });
    }
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), projectExportPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

