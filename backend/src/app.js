const express = require('express');
const cors = require('cors');
const path = require('node:path');
const app = express();
app.use(cors());
app.use((req, res, next) => { console.log(`${req.method} ${req.path}`); next(); });
app.use(express.json());
app.use('/api/itens', require('./routes/itemRoutes'));
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
app.get('/admin', (req, res) => res.sendFile(path.resolve(__dirname, '../../frontend/admin.html')));
app.use(express.static(path.resolve(__dirname, '../../frontend')));
app.use((req, res) => res.status(404).json({ erro: 'Página não encontrada.' }));
app.use((error, req, res, next) => {
    const status = error.status || 500;
    res.status(status).json({ erro: status === 500 ? 'Erro ao acessar os dados.' : error.type === 'entity.parse.failed' ? 'JSON inválido.' : error.message });
});
module.exports = app;
