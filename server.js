const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;

const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/vercel.json',
]);

app.use((req, res, next) => {
  const normalizedPath = req.path.toLowerCase();
  if (
    BLOCKED_PATHS.has(normalizedPath) ||
    normalizedPath.startsWith('/node_modules') ||
    normalizedPath.startsWith('/.')
  ) {
    return res.status(404).send('Not Found');
  }
  next();
});

app.use(
  express.static(ROOT_DIR, {
    dotfiles: 'ignore',
    extensions: ['html'],
    etag: true,
    maxAge: 0,
  })
);

app.listen(PORT, HOST, () => {
  console.log(`Cakapin server listening on http://${HOST}:${PORT}`);
});
