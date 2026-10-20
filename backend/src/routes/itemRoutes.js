const router = require('express').Router();
const controller = require('../controllers/itemController');
const tratar = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
router.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return res.status(400).json({ erro: 'ID inválido.' });
    next();
});
router.get('/', tratar(controller.listar));
router.get('/:id', tratar(controller.buscar));
router.post('/', tratar(controller.criar));
router.put('/:id', tratar(controller.atualizar));
router.delete('/:id', tratar(controller.excluir));
module.exports = router;
