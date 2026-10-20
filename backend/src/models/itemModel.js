const { db, ready } = require('../config/database');
function consultar(sql, params = [], unico = false) {
    return ready.then(() => new Promise((resolve, reject) => {
        db[unico ? 'get' : 'all'](sql, params, (error, result) => error ? reject(error) : resolve(result));
    }));
}
function executar(sql, params) {
    return ready.then(() => new Promise((resolve, reject) => {
        db.run(sql, params, function (error) { error ? reject(error) : resolve({ id: this.lastID, alterados: this.changes }); });
    }));
}
module.exports = {
    validar(dados) {
        if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return 'Informe os dados do item.';
        if (typeof dados.nome !== 'string' || dados.nome.trim().length < 2 || dados.nome.trim().length > 100) return 'Nome deve ter de 2 a 100 caracteres.';
        if (dados.descricao !== undefined && (typeof dados.descricao !== 'string' || dados.descricao.length > 500)) return 'Descrição deve ter até 500 caracteres.';
        if (!Number.isSafeInteger(dados.quantidade) || dados.quantidade < 0) return 'Quantidade deve ser um inteiro maior ou igual a zero.';
        if (dados.imagem !== undefined) {
            if (typeof dados.imagem !== 'string' || dados.imagem.length > 2048) return 'Link da imagem deve ter até 2048 caracteres.';
            if (dados.imagem.trim()) {
                try {
                    const url = new URL(dados.imagem.trim());
                    if (!['http:', 'https:'].includes(url.protocol)) return 'Use um link HTTP ou HTTPS para a imagem.';
                } catch { return 'Link da imagem inválido.'; }
            }
        }
        return null;
    },
    listar() { return consultar('SELECT * FROM itens ORDER BY id DESC'); },
    buscar(id) { return consultar('SELECT * FROM itens WHERE id = ?', [id], true); },
    async criar({ nome, descricao = '', quantidade, imagem = '' }) {
        const result = await executar('INSERT INTO itens (nome, descricao, quantidade, imagem) VALUES (?, ?, ?, ?)', [nome.trim(), descricao.trim(), quantidade, imagem.trim()]);
        return this.buscar(result.id);
    },
    async atualizar(id, { nome, descricao = '', quantidade, imagem = '' }) {
        const result = await executar('UPDATE itens SET nome = ?, descricao = ?, quantidade = ?, imagem = ? WHERE id = ?', [nome.trim(), descricao.trim(), quantidade, imagem.trim(), id]);
        return result.alterados ? this.buscar(id) : null;
    },
    async excluir(id) { return (await executar('DELETE FROM itens WHERE id = ?', [id])).alterados; }
};
