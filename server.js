const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const BACKEND_API_URL = (
  process.env.BACKEND_API_URL || 'http://localhost:8081'
).replace(/\/+$/, '');

app.use(express.json({ limit: '2mb' }));

// Runtime proxy /api/* -> NestJS backend
app.use('/api', async (req, res) => {
  try {
    const targetUrl = `${BACKEND_API_URL}${req.url}`;
    const headers = {
      Accept: 'application/json',
    };
    if (req.headers.authorization) {
      headers.Authorization = req.headers.authorization;
    }
    if (req.headers['content-type']) {
      headers['Content-Type'] = req.headers['content-type'];
    }

    const fetchOptions = {
      method: req.method,
      headers,
    };

    if (
      req.method !== 'GET' &&
      req.method !== 'HEAD' &&
      req.body !== undefined &&
      Object.keys(req.body).length > 0
    ) {
      fetchOptions.body = JSON.stringify(req.body);
      headers['Content-Type'] = 'application/json';
    }

    const upstream = await fetch(targetUrl, fetchOptions);
    const contentType = upstream.headers.get('content-type') || 'application/json';
    const text = await upstream.text();
    res.status(upstream.status).set('Content-Type', contentType).send(text);
  } catch (err) {
    res.status(502).json({
      message:
        err instanceof Error
          ? `No se pudo comunicar con el servidor del campeonato: ${err.message}`
          : 'Error de conexión con el servidor',
    });
  }
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

// SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Campeonato Relámpago SPA listening on http://localhost:${PORT}`);
});
