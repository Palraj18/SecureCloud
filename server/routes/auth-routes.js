const express = require('express');

const {
  currentUser,
  login,
  logout,
  register
} = require('../controllers/auth-controller');
const requireAuthentication = require('../middleware/require-authentication');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuthentication, currentUser);

module.exports = router;