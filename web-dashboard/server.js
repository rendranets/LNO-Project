const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

const app = express();
const port = process.env.PORT || 8080;
const apiBackendUrl = process.env.API_BACKEND_URL || 'http://api-backend:3000';

// Proxy /api requests directly to api-backend service (rewrites path to include /api prefix)
app.use('/api', createProxyMiddleware({
    target: apiBackendUrl,
    changeOrigin: true,
    pathRewrite: {
        '^/': '/api/'
    }
}));

// Serve static frontend dashboard assets
app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
    console.log(`💻 Web Dashboard Frontend running on http://0.0.0.0:${port}`);
    console.log(`🔗 Proxying /api requests to -> ${apiBackendUrl}`);
});
