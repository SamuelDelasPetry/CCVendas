const app = require('./src/app');
const { ready } = require('./src/config/database');
const port = process.env.PORT || 3000;
ready.then(() => app.listen(port, () => console.log(`CCVendas: http://localhost:${port}`)))
    .catch(error => { console.error('Não foi possível abrir o banco:', error.message); process.exitCode = 1; });
