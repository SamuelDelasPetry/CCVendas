const Item = require('../models/itemModel');
exports.listar = async (req, res) => res.json(await Item.listar());
exports.buscar = async (req, res) => {
    const item = await Item.buscar(req.params.id);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado.' });
    res.json(item);
};
exports.criar = async (req, res) => {
    const erro = Item.validar(req.body);
    if (erro) return res.status(400).json({ erro });
    res.status(201).json(await Item.criar(req.body));
};
exports.atualizar = async (req, res) => {
    const erro = Item.validar(req.body);
    if (erro) return res.status(400).json({ erro });
    const item = await Item.atualizar(req.params.id, req.body);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado.' });
    res.json(item);
};
exports.excluir = async (req, res) => {
    if (!await Item.excluir(req.params.id)) return res.status(404).json({ erro: 'Item não encontrado.' });
    res.status(204).end();
};
