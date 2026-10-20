const api = {
    base: ['5500', '5501'].includes(location.port) ? `http://${location.hostname}:3000/api/itens` : '/api/itens',
    async requisitar(caminho = '', metodo = 'GET', dados) {
        const resposta = await fetch(this.base + caminho, { method: metodo, headers: { 'Content-Type': 'application/json' }, ...(dados === undefined ? {} : { body: JSON.stringify(dados) }) });
        if (resposta.status === 204) return;
        const conteudo = await resposta.json();
        if (!resposta.ok) throw new Error(conteudo.erro || 'Não foi possível concluir a operação.');
        return conteudo;
    },
    listar() { return this.requisitar(); },
    buscar(id) { return this.requisitar('/' + id); },
    criar(dados) { return this.requisitar('', 'POST', dados); },
    atualizar(id, dados) { return this.requisitar('/' + id, 'PUT', dados); },
    excluir(id) { return this.requisitar('/' + id, 'DELETE'); }
};
