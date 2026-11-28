// /api/auth
const router = require('express').Router();
const controller = require('./auth.controller');
const { autenticar } = require('../../middlewares/auth');

router.post('/cadastro', controller.cadastro);
router.post('/login', controller.login);
router.get('/eu', autenticar, controller.eu);

module.exports = router;
