const routes = require('express').Router();
const logoutController = require('../controllers/logout.controller');

routes.post('/logout' , logoutController.handleLogoutUser);
module.exports = routes;