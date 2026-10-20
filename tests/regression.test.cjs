const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const context = { URL, module: { exports: {} }, require: () => ({ db: {}, ready: Promise.resolve() }) };
vm.runInNewContext(fs.readFileSync(path.join(root, 'backend/src/models/itemModel.js'), 'utf8'), context);
const validar = context.module.exports.validar;

test('regras do item: nome, descrição opcional e quantidade inteira', () => {
    assert.equal(validar({ nome: 'AB', quantidade: 0 }), null);
    assert.equal(validar({ nome: 'A'.repeat(100), descricao: 'x'.repeat(500), quantidade: 7 }), null);
    for (const dados of [null, [], {}, { nome: 'A', quantidade: 1 },
        { nome: 'A'.repeat(101), quantidade: 1 }, { nome: 'Teste', descricao: null, quantidade: 1 },
        { nome: 'Teste', descricao: 'x'.repeat(501), quantidade: 1 },
        { nome: 'Teste', quantidade: -1 }, { nome: 'Teste', quantidade: 0.5 },
        { nome: 'Teste', quantidade: '1' }]) assert.equal(typeof validar(dados), 'string');
});

test('imagem opcional aceita HTTP/HTTPS e rejeita links inválidos', () => {
    const base = { nome: 'Produto cenográfico', quantidade: 1 };
    for (const imagem of ['', 'https://example.com/produto.jpg', 'http://example.com/foto.png']) assert.equal(validar({ ...base, imagem }), null);
    for (const imagem of [null, 12, 'arquivo.png', 'javascript:alert(1)', 'data:image/png;base64,AAAA', 'x'.repeat(2049)]) assert.equal(typeof validar({ ...base, imagem }), 'string');
});

let dependencies = true;
for (const name of ['express', 'sqlite3', 'cors']) {
    try { require.resolve(name, { paths: [path.join(root, 'backend')] }); } catch { dependencies = false; }
}
let database;
function banco() {
    process.env.DB_FILE = ':memory:';
    database ||= require('../backend/src/config/database');
    return database;
}
after(async () => {
    if (database) await new Promise((resolve, reject) => database.db.close(error => error ? reject(error) : resolve()));
});
const semDependencias = !dependencies && 'Execute npm install na pasta backend.';

test('SQLite: criar, ler, editar, excluir e persistir o link da imagem', { skip: semDependencias }, async () => {
    await banco().ready;
    const Item = require('../backend/src/models/itemModel');
    const item = await Item.criar({ nome: 'Produto cenográfico', quantidade: 2, imagem: 'https://example.com/primeira.jpg' });
    assert.equal((await Item.buscar(item.id)).imagem, 'https://example.com/primeira.jpg');
    await Item.atualizar(item.id, { nome: 'Produto atualizado', quantidade: 0, imagem: 'https://example.com/nova.jpg' });
    assert.equal((await Item.buscar(item.id)).nome, 'Produto atualizado');
    assert.equal((await Item.buscar(item.id)).imagem, 'https://example.com/nova.jpg');
    await Item.atualizar(item.id, { nome: 'Sem imagem', quantidade: 0 });
    assert.equal((await Item.buscar(item.id)).imagem, '');
    assert.equal(await Item.excluir(item.id), 1);
    assert.equal(await Item.buscar(item.id), undefined);
    assert.equal(await Item.excluir(item.id), 0);
    assert.deepEqual(await Item.listar(), []);
});

test('migração preserva os produtos de um banco anterior ao campo imagem', { skip: semDependencias }, async () => {
    const sqlite3 = require('../backend/node_modules/sqlite3');
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ccvendas-'));
    const file = path.join(directory, 'antigo.sqlite');
    const old = new sqlite3.Database(file);
    try {
        await new Promise((resolve, reject) => old.exec("CREATE TABLE itens (id INTEGER PRIMARY KEY, nome TEXT, descricao TEXT, quantidade INTEGER); INSERT INTO itens VALUES (1, 'Produto', '', 3)", error => error ? reject(error) : resolve()));
    } finally { await new Promise(resolve => old.close(resolve)); }
    try {
        const migration = {
            require: name => name === 'sqlite3' ? sqlite3 : require(name),
            module: { exports: {} },
            process: { env: { DB_FILE: file } },
            __dirname: path.join(root, 'backend/src/config')
        };
        vm.runInNewContext(fs.readFileSync(path.join(root, 'backend/src/config/database.js'), 'utf8'), migration);
        const migrated = migration.module.exports;
        try {
            await migrated.ready;
            const item = await new Promise((resolve, reject) => migrated.db.get('SELECT * FROM itens WHERE id = 1', (error, item) => error ? reject(error) : resolve(item)));
            assert.equal(item.nome, 'Produto');
            assert.equal(item.imagem, '');
        } finally { await new Promise(resolve => migrated.db.close(resolve)); }
    } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('HTTP: endpoints CRUD, páginas, status e formato dos erros', { skip: semDependencias }, async t => {
    await banco().ready;
    const app = require('../backend/src/app');
    const server = app.listen(0, '127.0.0.1');
    const error = await new Promise(resolve => {
        server.once('listening', () => resolve(null));
        server.once('error', resolve);
    });
    if (error) {
        if (error.code === 'EPERM') { t.skip('O ambiente bloqueia a abertura de portas locais.'); return; }
        throw error;
    }
    const base = `http://127.0.0.1:${server.address().port}`;
    const request = (url, method = 'GET', body) => fetch(base + url, {
        method, headers: { 'Content-Type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    try {
        const principal = await request('/');
        assert.equal(principal.status, 200);
        const html = await principal.text();
        assert.ok(html.includes('CCVendas'));
        assert.ok(!html.includes('href="/admin"'));
        for (const url of ['/admin', '/admin/']) {
            const painel = await request(url);
            assert.equal(painel.status, 200);
            assert.ok((await painel.text()).includes('id="formulario"'));
        }
        let response = await request('/api/itens', 'POST', { nome: 'Caneta azul', quantidade: 10 });
        assert.equal(response.status, 201);
        const item = await response.json();
        assert.equal(item.descricao, '');
        assert.equal((await (await request(`/api/itens/${item.id}`)).json()).nome, 'Caneta azul');
        response = await request(`/api/itens/${item.id}`, 'PUT', { nome: 'Caneta preta', quantidade: 5 });
        assert.equal(response.status, 200);
        assert.equal((await response.json()).quantidade, 5);
        assert.equal((await (await request('/api/itens')).json()).length, 1);
        for (const id of ['abc', '0', '1.5']) assert.equal((await request('/api/itens/' + id)).status, 400);
        response = await request('/api/itens', 'POST', { nome: 'X', quantidade: -1 });
        assert.equal(response.status, 400);
        assert.equal(typeof (await response.json()).erro, 'string');
        const invalidJson = await fetch(base + '/api/itens', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
        assert.equal(invalidJson.status, 400);
        assert.equal(typeof (await invalidJson.json()).erro, 'string');
        response = await request(`/api/itens/${item.id}`, 'DELETE');
        assert.equal(response.status, 204);
        assert.equal(await response.text(), '');
        for (const method of ['GET', 'PUT', 'DELETE']) assert.equal((await request(`/api/itens/${item.id}`, method, method === 'PUT' ? { nome: 'Teste', quantidade: 0 } : undefined)).status, 404);
    } finally {
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
    }
});
