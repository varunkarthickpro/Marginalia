/**
 * Starts the Marginalia API.
 *   npm run server        → http://localhost:4000/api
 * After `npm run build:server` it also serves the React app from dist/ (one process, one port).
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app.js';
import { createPool } from './db.js';

const PORT = Number(process.env.PORT) || 4000;
const pool = createPool();
const app = createApp(pool);

const dist = fileURLToPath(new URL('../dist', import.meta.url));
if (existsSync(`${dist}/index.html`)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(`${dist}/index.html`));
}

const server = app.listen(PORT, () => console.log(`Marginalia API listening on http://localhost:${PORT}/api`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => server.close(() => pool.end().then(() => process.exit(0))));
}
