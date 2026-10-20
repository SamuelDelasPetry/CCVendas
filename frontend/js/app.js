const $ = id => document.getElementById(id);
const formulario = $('formulario');
function mensagem(texto, erro = false) { $('mensagem').textContent = texto; $('mensagem').className = erro ? 'erro' : ''; }
function limpar() {
    formulario.reset(); $('id').value = '';
    $('titulo-form').textContent = 'Novo item'; $('salvar').textContent = 'Cadastrar item'; $('cancelar').hidden = true;
}
function botao(texto, item, acao) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = texto; button.className = 'secundario'; button.setAttribute('aria-label', `${texto} ${item.nome}`);
    button.addEventListener('click', async () => {
        button.disabled = true;
        try { await acao(); } catch (erro) { mensagem(erro.message, true); }
        finally { button.disabled = false; }
    });
    return button;
}
async function carregar() {
    const itens = await api.listar();
    $('itens').replaceChildren();
    for (const item of itens) {
        const linha = document.createElement('tr');
        for (const valor of [item.nome, item.descricao || '—', item.quantidade]) {
            const celula = document.createElement('td'); celula.textContent = valor; linha.append(celula);
        }
        const acoes = document.createElement('td');
        acoes.append(botao('Editar', item, async () => {
            const atual = await api.buscar(item.id);
            for (const campo of ['id', 'nome', 'descricao', 'quantidade', 'imagem']) $(campo).value = atual[campo] ?? '';
            $('titulo-form').textContent = 'Editar item'; $('salvar').textContent = 'Salvar alterações'; $('cancelar').hidden = false; $('nome').focus();
        }), botao('Excluir', item, async () => {
            if (!confirm(`Excluir ${item.nome}?`)) return;
            await api.excluir(item.id);
            if ($('id').value === String(item.id)) limpar();
            await carregar(); mensagem('Item excluído.');
        }));
        linha.append(acoes); $('itens').append(linha);
    }
    if (!itens.length) {
        const linha = document.createElement('tr'); const celula = document.createElement('td');
        celula.colSpan = 4; celula.textContent = 'Nenhum item cadastrado.'; linha.append(celula); $('itens').append(linha);
    }
}
if (formulario) {
    formulario.addEventListener('submit', async event => {
        event.preventDefault();
        if ($('salvar').disabled) return;
        $('salvar').disabled = true;
        try {
            const dados = { nome: $('nome').value.trim(), descricao: $('descricao').value.trim(), quantidade: Number($('quantidade').value), imagem: $('imagem').value.trim() };
            const id = $('id').value;
            if (id) await api.atualizar(id, dados); else await api.criar(dados);
            limpar(); await carregar(); mensagem(id ? 'Item atualizado.' : 'Item cadastrado.');
        } catch (erro) { mensagem(erro.message, true); }
        finally { $('salvar').disabled = false; }
    });
    $('cancelar').addEventListener('click', () => { limpar(); $('nome').focus(); });
    carregar().catch(erro => mensagem(erro.message, true));
} else {
    let itens = [];
    function exibir() {
        const busca = $('busca').value.trim().toLocaleLowerCase('pt-BR');
        const filtrados = itens.filter(item => item.nome.toLocaleLowerCase('pt-BR').includes(busca));
        $('catalogo').replaceChildren();
        $('total').textContent = `${filtrados.length} item(ns)`;
        for (const item of filtrados) {
            const card = document.createElement('article'); card.className = 'item';
            if (item.imagem) {
                const imagem = document.createElement('img');
                imagem.src = item.imagem; imagem.alt = item.nome; imagem.className = 'imagem-produto';
                imagem.loading = 'lazy'; imagem.referrerPolicy = 'no-referrer';
                imagem.addEventListener('error', () => imagem.remove(), { once: true });
                card.append(imagem);
            }
            const selo = document.createElement('span'); selo.className = 'selo'; selo.textContent = 'ITEM / ' + String(item.id).padStart(3, '0');
            const nome = document.createElement('h3'); nome.textContent = item.nome;
            const descricao = document.createElement('p'); descricao.textContent = item.descricao || 'Item de demonstração.';
            const estoque = document.createElement('span'); estoque.className = item.quantidade ? 'estoque' : 'esgotado'; estoque.textContent = item.quantidade ? `${item.quantidade} disponível(is)` : 'Indisponível';
            card.append(selo, nome, descricao, estoque); $('catalogo').append(card);
        }
        if (!filtrados.length) {
            const vazio = document.createElement('p'); vazio.className = 'vazio'; vazio.textContent = itens.length ? 'Nenhum item encontrado.' : 'O catálogo ainda está vazio.'; $('catalogo').append(vazio);
        }
    }
    $('busca').addEventListener('input', exibir);
    async function carregarCatalogo() {
        try { itens = await api.listar(); exibir(); mensagem(''); } catch (erro) { mensagem(erro.message, true); }
    }
    window.addEventListener('focus', carregarCatalogo);
    carregarCatalogo();
}
