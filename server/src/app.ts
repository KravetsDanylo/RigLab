import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(currentDir, '../../client/dist');
const isCompiledRuntime = path.basename(currentDir) === 'dist';

export function createApp(): express.Express {
  const app = express();
  const serveClientBundle =
    (env.NODE_ENV === 'production' || (isCompiledRuntime && env.NODE_ENV !== 'test')) &&
    fs.existsSync(path.join(clientDistDir, 'index.html'));

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );

  const allowedOrigins = Array.from(
    new Set([env.CLIENT_URL, `http://localhost:${env.PORT}`, `http://127.0.0.1:${env.PORT}`]),
  );

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/api', apiRouter);
  app.use('/api', notFoundHandler);

  if (serveClientBundle) {
    app.use(express.static(clientDistDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api') && !path.extname(req.path)) {
        res.sendFile(path.join(clientDistDir, 'index.html'));
        return;
      }
      next();
    });
  }

  app.use(errorHandler);

  return app;
}

export const app = createApp();
